// 現地モード（GPS＋コンパス）: 端末の現在地（WGS84）と方位・傾きを 3D ビューワーの「歩く」視点へ連動させる。
// - Geolocation API で (lon, lat) を取得し、site.toLocal(lon, lat) で現地座標 (x, y) へ変換。
// - DeviceOrientationEvent（iOS Safari の webkitCompassHeading＋許可要求 / Android の deviceorientationabsolute）で方位と仰角を取得。
// - 範囲外（遠隔地）の場合は館林城までの距離・方角を表示し、「コンパスだけ試す」で現在の視点のまま見回し体験できる。
import { norm360 } from './state.js';
import { t, compassDir } from './i18n.js';

const DEG = Math.PI / 180;

/** 2 点の緯度経度から距離 (m) と方位 (北=0°, 時計回り) を計算する。 */
export function haversineBearing(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const p1 = lat1 * DEG;
  const p2 = lat2 * DEG;
  const dp = (lat2 - lat1) * DEG;
  const dl = (lon2 - lon1) * DEG;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  const distM = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  const bearing = norm360(Math.atan2(y, x) / DEG);
  return { distM, bearing };
}

/** 角度の円周平滑化（0°/360° 跨ぎでも跳ねない）。 */
function smoothAngle(prev, next, alpha = 0.22) {
  if (prev === null || prev === undefined) return norm360(next);
  const diff = (((next - prev) + 540) % 360) - 180;
  return norm360(prev + diff * alpha);
}

/** DeviceOrientationEvent から真北基準のコンパス方位（0..360）と端末の仰角（-75..+75）を取り出す。 */
export function extractOrientation(e) {
  let heading = null;
  if (typeof e.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading) && e.webkitCompassHeading >= 0) {
    heading = e.webkitCompassHeading;
  } else if (typeof e.alpha === 'number' && Number.isFinite(e.alpha)) {
    // absolute=true または deviceorientationabsolute では 360 - alpha が北基準の近似
    heading = norm360(360 - e.alpha);
  }
  const screenAngle = (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.angle === 'number')
    ? screen.orientation.angle
    : (typeof window !== 'undefined' && typeof window.orientation === 'number' ? window.orientation : 0);
  if (heading !== null && !(typeof e.webkitCompassHeading === 'number')) {
    heading = norm360(heading + screenAngle);
  }

  let pitch = null;
  if (typeof e.beta === 'number' && Number.isFinite(e.beta)) {
    // 縦持ちで端末を垂直（beta=90°）にしたとき水平（pitch=0°）
    if (Math.abs(screenAngle) === 90 && typeof e.gamma === 'number') {
      const g = screenAngle === 90 ? -e.gamma : e.gamma;
      pitch = Math.max(-75, Math.min(75, g - 90));
    } else {
      pitch = Math.max(-75, Math.min(75, e.beta - 90));
    }
  }
  return { heading, pitch };
}

export class GpsCompass {
  /**
   * @param {object} o
   * @param {import('./geo.js').Site} o.site
   * @param {number[]} o.bounds [x0, y0, x1, y1]
   * @param {(pos: {x?: number, y?: number, heading?: number, pitch?: number, onSite: boolean}) => void} o.onPose
   * @param {(state: object) => void} o.onStatus
   */
  constructor(o) {
    this.site = o.site;
    this.bounds = o.bounds;
    this.onPose = o.onPose;
    this.onStatus = o.onStatus;
    this.active = false;
    this.compassEnabled = true;
    this.compassOnly = false;
    this._watchId = null;
    this._heading = null;
    this._pitch = 0;
    this._lastGps = null;
    this._orientHandler = (e) => this._onOrient(e);
    this._orientEvent = null;
  }

  /** クリックハンドラ内で呼び出すこと（iOS の DeviceOrientationEvent.requestPermission 要件）。 */
  async start() {
    if (this.active) return;
    if (!navigator.geolocation && typeof DeviceOrientationEvent === 'undefined') {
      this.onStatus({ active: false, error: t('gpsUnsupported') });
      return;
    }

    // iOS 13+ の方位センサー許可（ユーザー操作と同一タスク内で要求）
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== 'granted') {
          this.compassEnabled = false;
        }
      } catch {
        this.compassEnabled = false;
      }
    }

    this.active = true;
    this.compassOnly = false;
    this._heading = null;
    this._lastGps = null;
    this._bindOrientation();
    this.onStatus({ active: true, state: 'connecting', text: t('gpsConnecting') });

    if (!navigator.geolocation) {
      this.compassOnly = true;
      this.onStatus({ active: true, state: 'compass_only', text: t('gpsCompassOnly', { hdg: 0 }) });
      return;
    }

    this._watchId = navigator.geolocation.watchPosition(
      (pos) => this._onGps(pos),
      (err) => {
        const msg = err.code === 1 ? t('gpsDenied') : t('gpsUnsupported');
        this.onStatus({ active: true, state: 'outside', text: msg, canCompassOnly: true });
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
    );
  }

  enableCompassOnly() {
    if (!this.active) return;
    this.compassOnly = true;
    this.compassEnabled = true;
    const hdg = Math.round(this._heading ?? 0);
    this.onStatus({ active: true, state: 'compass_only', text: t('gpsCompassOnly', { hdg }) });
    this.onPose({ onSite: false, heading: this._heading ?? undefined, pitch: this._pitch });
  }

  toggleCompass() {
    this.compassEnabled = !this.compassEnabled;
    this._emitStatus();
  }

  stop() {
    if (!this.active) return;
    this.active = false;
    if (this._watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(this._watchId);
      this._watchId = null;
    }
    this._unbindOrientation();
    this.onStatus({ active: false });
  }

  _bindOrientation() {
    if (typeof window === 'undefined') return;
    this._orientEvent = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(this._orientEvent, this._orientHandler, true);
  }

  _unbindOrientation() {
    if (this._orientEvent && typeof window !== 'undefined') {
      window.removeEventListener(this._orientEvent, this._orientHandler, true);
      this._orientEvent = null;
    }
  }

  _onGps(pos) {
    if (!this.active) return;
    const { latitude: lat, longitude: lon, accuracy } = pos.coords;
    const [x, y] = this.site.toLocal(lon, lat);
    const [x0, y0, x1, y1] = this.bounds;
    const margin = 250;
    const inside = x >= x0 - margin && x <= x1 + margin && y >= y0 - margin && y <= y1 + margin;
    this._lastGps = { lat, lon, x, y, acc: Math.round(accuracy || 0), inside };

    if (inside) {
      this.compassOnly = false;
      this.onPose({
        x, y,
        heading: this.compassEnabled && this._heading !== null ? this._heading : undefined,
        pitch: this.compassEnabled ? this._pitch : undefined,
        onSite: true,
      });
    }
    this._emitStatus();
  }

  _onOrient(e) {
    if (!this.active || !this.compassEnabled) return;
    const { heading, pitch } = extractOrientation(e);
    if (heading === null) return;
    this._heading = smoothAngle(this._heading, heading, 0.22);
    if (pitch !== null) this._pitch = this._pitch * 0.78 + pitch * 0.22;

    if (this._lastGps?.inside) {
      this.onPose({ x: this._lastGps.x, y: this._lastGps.y, heading: this._heading, pitch: this._pitch, onSite: true });
      this._emitStatus();
    } else if (this.compassOnly) {
      this.onPose({ heading: this._heading, pitch: this._pitch, onSite: false });
      this._emitStatus();
    }
  }

  _emitStatus() {
    if (!this.active) return;
    const hdg = Math.round(this._heading ?? 0);
    if (this._lastGps?.inside) {
      this.onStatus({
        active: true, state: 'onsite', compassEnabled: this.compassEnabled,
        text: t('gpsActive', { acc: this._lastGps.acc, hdg }),
      });
      return;
    }
    if (this.compassOnly) {
      this.onStatus({
        active: true, state: 'compass_only', compassEnabled: this.compassEnabled,
        text: t('gpsCompassOnly', { hdg }),
      });
      return;
    }
    if (this._lastGps) {
      const { distM, bearing } = haversineBearing(this._lastGps.lat, this._lastGps.lon, this.site.lat0, this.site.lon0);
      const km = distM >= 1000 ? (distM / 1000).toFixed(1) : (distM / 1000).toFixed(2);
      this.onStatus({
        active: true, state: 'outside', canCompassOnly: true,
        text: t('gpsOutside', { km, dir: compassDir(bearing) }),
      });
    }
  }
}
