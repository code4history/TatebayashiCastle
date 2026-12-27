// 見どころ・地名の英語（en）と簡体字中国語（zh）の対訳。three.js に頼らない。
//
// 決まり:
// - 日本語の正本は spots.js。そちらの文を変えたら、ここも合わせる。
// - 根拠資料の名（source）は訳さない。
// - 本文の「推定」「仮」などの区別は、訳でも落とさない。史実を足さない。

export const SPOT_I18N = {
  castle: {
    en: {
      name: 'The Whole Castle and the Jonuma Moat-Lake',
      text: 'Tatebayashi Castle was built on a plateau that juts into the marsh like a peninsula. The broad water in the foreground is Jonuma, and the marsh and moats surround the Honmaru (Main Bailey), the South Bailey and the Hachiman Bailey.',
    },
    zh: {
      name: '城郭全景与城沼',
      text: '馆林城建在一块像半岛一样伸入沼泽的台地上。眼前宽阔的水面就是城沼，沼泽与护城河环绕着本丸、南郭和八幡郭。',
    },
  },
  ote: {
    en: {
      name: 'Ote-mon (Main Front Gate)',
      text: 'Entering through the outer munamon gate, one came into a square masugata enclosure surrounded by walls. Beyond it stood a yaguramon (turret gate) on a stone base. This yaguramon (Ote-watari Gate) was completed in Kansei 11 (1799).',
    },
    zh: {
      name: '大手门（正门）',
      text: '穿过外侧的栋门，便是围墙环绕的方形枡形（瓮城）。其前方曾有一座建在石垣台座上的橹门。这座橹门（大手渡门）建成于宽政11年（1799年）。',
    },
  },
  sengan: {
    en: {
      name: 'Sengan-mon Gate',
      text: 'The main gate of the Sannomaru (Third Bailey): a gate with a turret set on a stone base, completed in Meiwa 7 (1770). The bridge over the moat in front of it is the Sengan Bridge. The size of the turret follows the figure of "25 tsubo" in a report on the fire of Meiji 7 (1874).',
    },
    zh: {
      name: '千贯门',
      text: '三之丸的正门，是在石垣台座上架设橹楼的门，建成于明和7年（1770年）。门前护城河上架设的是千贯桥。橹楼的面积依据明治7年（1874年）火灾呈报中记载的“25坪”。',
    },
  },
  sannomaru: {
    en: {
      name: 'Sannomaru Palace (Third Bailey)',
      text: 'The residence of the domain lord at the end of the Edo period (the Sannomaru Residence). It is built following the surviving floor plan. The roof shape follows a votive tablet (ema) of Meiji 6 (1873) and the assessment in the city history; the eave height is provisional.',
    },
    zh: {
      name: '三之丸御殿',
      text: '幕末时期藩主的住所（三之丸御住居）。按照现存的平面图建造。屋顶形状依据明治6年（1873年）的绘马和市史的推断，檐高则为暂定值。',
    },
  },
  ninomaru: {
    en: {
      name: 'Ninomaru Palace (Second Bailey)',
      text: 'A palace used as the domain government office. The floor plan shows a west-facing entrance leading on to the great hall, the Jodan-no-ma (raised audience room), the chief retainers\' room and more. Its position is an estimate, obtained by matching the storehouse on the plan with the "money storehouse" on the castle map.',
    },
    zh: {
      name: '二之丸御殿',
      text: '曾用作藩政厅（藩的办公机构）的御殿。平面图显示，从朝西的玄关起，依次连着大广间、上段之间、家老房间等。其位置是将图上的土仓与古地图上的“金藏”（金库）相叠合后推定的。',
    },
  },
  yagura: {
    en: {
      name: 'Two-Story Turret of the Honmaru',
      text: 'A two-story turret with a tiled roof standing at the northeast corner of the Honmaru (Main Bailey). It was completed in Kansei 11 (1799). Its plan measures five by six ken. The karahafu (undulating gable) on the north face follows a votive tablet of Meiji 6 (1873) and a picture drawn by a member of a former domain retainer\'s family.',
    },
    zh: {
      name: '本丸二重橹',
      text: '矗立在本丸东北角的瓦顶两层橹楼，建成于宽政11年（1799年）。平面为五间×六间。北面的唐破风依据明治6年（1873年）的绘马以及原藩士家人所绘的图画。',
    },
  },
  daimyo: {
    en: {
      name: 'Daimyo-koji Street',
      text: 'A street of samurai residences running east from the Ote-mon gate. The "Okunigae Emaki" scroll (domain transfer scroll) of around Koka 3 (1846) shows walls continuing along both sides, with a gate for each residence. Houses whose floor plans survive are built to those plans.',
    },
    zh: {
      name: '大名小路',
      text: '从大手门向东延伸的武家宅邸街道。弘化3年（1846年）前后的《转封绘卷》（お国替絵巻）描绘了两侧围墙连绵、每户宅邸各有大门的景象。留有平面图的宅邸按其平面建造。',
    },
  },
  gakumonjo: {
    en: {
      name: 'Domain School (Zoshi Shoin)',
      text: 'The domain school that opened in Ansei 4 (1857). The floor plan shows practice halls for spearmanship, archery, swordsmanship and other arts arranged around the lecture hall. The building at the back of the plan is not placed, because it would overlap the neighboring residence.',
    },
    zh: {
      name: '学问所（造士书院）',
      text: '安政4年（1857年）开办的藩校。平面图显示，教场周围排列着枪术、弓术、剑术等练习场。图中靠里的建筑会与邻家宅邸重叠，因此没有放置。',
    },
  },
  takajo: {
    en: {
      name: 'Takajo-machi (Falconers\' Quarter)',
      text: 'A street lined with retainers\' residences south of Daimyo-koji. The residence walls, black boards below and white plaster above, follow photographs of walls in the former Takajo-machi that survived until around Showa 30–40 (1955–1965).',
    },
    zh: {
      name: '鹰匠町',
      text: '大名小路南侧、藩士宅邸林立的街道。下部黑色板壁、上部白墙的宅院围墙，依据直到昭和30～40年（1955～1965年）前后仍存在的旧鹰匠町围墙照片复原。',
    },
  },
  nagaya: {
    en: {
      name: 'Nagaya Row House in Soto-tomogi',
      text: 'A row house for domain retainers. Each unit is a single room 2 ken wide and 3 ken deep, with a veranda and an earthen-floored entrance. This block of eight units follows the floor plan in the "Retainers\' Housing Drawings".',
    },
    zh: {
      name: '外伴木的长屋',
      text: '藩士居住的长屋。每户是一间面阔2间、进深3间的房间，带有缘廊和入口处的土间。这栋8户相连的长屋依照《藩士住宅图面》中的平面布局。',
    },
  },
  tenno: {
    en: {
      name: 'Tenno Shrine of Kaboshi',
      text: 'A tutelary shrine of the retainers, moved from within Yamagata Castle together with the Soto-tomogi Tenno Shrine when the domain entered Tatebayashi in Koka 3 (1846) (merged into another shrine in Meiji 43, 1910). A provisional shrine building is placed at the position of the torii and small shrine on the Akimoto map.',
    },
    zh: {
      name: '加法师的天王社',
      text: '藩士们的镇守神社，弘化3年（1846年）入城时与外伴木天王社成对地从山形城内迁座而来（明治43年即1910年合祀）。在秋元图中鸟居和祠的位置放置了暂定的社殿。',
    },
  },
  tomogi_tenno: {
    en: {
      name: 'Tenno Shrine of Soto-tomogi',
      text: 'A tutelary shrine of the retainers, moved in Koka 3 (1846) from Tokamachi-guchi within Yamagata Castle together with the Kaboshi Tenno Shrine (Kensho Inari was enshrined in the same hall; merged in Meiji 43, 1910). A provisional shrine building has been added at the position shown on the Akimoto map.',
    },
    zh: {
      name: '外伴木的天王社',
      text: '藩士们的镇守神社，弘化3年（1846年）从山形城内十日町口与加法师天王社成对迁座而来（合殿内祀有显照稻荷，明治43年即1910年合祀）。按秋元图的位置补建了暂定的社殿。',
    },
  },
  otsuji: {
    en: {
      name: 'Otsuji (Great Crossroads)',
      text: 'The crossroads where the streets of Yagoe-machi, Ashikaga-machi, Tate-machi and Renjaku-machi meet. It was also called "Fuda-no-tsuji" (noticeboard crossroads), and a kosatsuba (official noticeboard) stood here. A box-type fire lookout built after the fire of Bunsei 7 (1824) is also placed (its shape is provisional).',
    },
    zh: {
      name: '大辻（大十字路口）',
      text: '谷越町、足利町、竖町、连雀町的街道交汇的路口。又称“札之辻”，设有高札场（官方告示牌）。文政7年（1824年）火灾后建造的箱形火警瞭望台也一并放置（形状为暂定）。',
    },
  },
  honjin: {
    en: {
      name: 'Honjin (Official Lodging Inn)',
      text: 'The honjin on the east side of Ashikaga-machi, run by the Oshima family. The floor plan records a "total floor area of 78 tsubo 7 go 5 shaku and 102.5 tatami mats", and it is built to that plan. The board roofing follows a contract document of Meiji 32 (1899).',
    },
    zh: {
      name: '本阵（官方指定旅馆）',
      text: '位于足利町东侧、由大岛家经营的本阵。平面图记载“总建筑面积78坪7合5勺、102叠半”，即按此平面建造。木板屋顶依据明治32年（1899年）的契约书。',
    },
  },
  sakana: {
    en: {
      name: 'Fishmonger in Sakana-machi (inferred from the town)',
      text: 'A town where fish merchants lived. A handover document of Tenpo 7 (1836) records that Minatoya Kichizo delivered fish. The position and number of fish shops are estimates. The kinds of fish and the way of selling are unknown; the storefront was drawn with reference to Kyoto book illustrations and records from the neighboring Oshi castle town.',
    },
    zh: {
      name: '肴町的鱼铺（据町名推定）',
      text: '鱼商居住的町。天保7年（1836年）的交接文书记载了凑屋吉藏进纳鱼货。鱼铺的位置和数量为推定。鱼的种类和贩卖方式不明，店面是参考京都的插图和邻近忍城下町的记录绘制的。',
    },
  },
  marukiya: {
    en: {
      name: 'Marukiya (Bunbuku Sake Brewery; approximate location)',
      text: 'A sake brewery on the south side of Hon-konya-machi, with a frontage of about 9.1 m. Its location is estimated from the present position of the Kezuka Memorial Hall and records of relocation. The dye shops along the street are estimates based on the town name and the record of nine dyers in the whole castle town in Koka 3 (1846).',
    },
    zh: {
      name: '丸木屋（分福酒造，位置为大致范围）',
      text: '本绀屋町南侧的酿酒坊，面阔约9.1米。其位置是根据现在毛冢纪念馆的位置和迁移记录推定的。沿街的染坊是根据町名以及弘化3年（1846年）全城下町9名染匠的记录推定的。',
    },
  },
  konya: {
    en: {
      name: 'Hon-konya-machi and Shin-konya-machi (inferred from the town names)',
      text: 'Hon-konya-machi, where dyers lived, and Shin-konya-machi, which extended westward. The number of shops is narrowed to match the nine dyers in the whole castle town in Koka 3 (1846). Cloth drying under the eaves, indigo vats, hanks of yarn and tall drying racks are depicted with reference to Edo-period illustrations and the Higeta residence. Positions and displays are estimates.',
    },
    zh: {
      name: '本绀屋町与新绀屋町（据町名推定）',
      text: '染匠居住的本绀屋町，以及向西延伸的新绀屋町。按照弘化3年（1846年）全城下町9名染匠的记录压缩了店铺数量。檐下晾晒的布、蓝靛缸、绞纱和高晾架，参考江户时期的图像和日下田邸绘制。位置与陈设均为推定。',
    },
  },
  namikimachi_kashi: {
    en: {
      name: 'Confectioner in Namiki-machi (inferred from the town)',
      text: 'A sample based on the tradition of the Mimasuya shop, which traded in Namiki-machi on the way to the Ote-mon gate. It is recorded as having devised mugi-rakugan (barley sweets) in the early Bunsei era (c. 1818). The location of the premises in Kaei 1 (1848) is unknown, so it is placed with reference to the vicinity of the present Mimasuya. The storefront is imagined.',
    },
    zh: {
      name: '并木町的点心铺（据町推定）',
      text: '依据在通往大手门的并木町经营的三枡屋的传承制作的示例。记载称其在文政初年（约1818年）创制了麦落雁（大麦点心）。嘉永元年（1848年）的宅地位置不明，参考现在三枡屋附近放置。店面为想象复原。',
    },
  },
  izumiya: {
    en: {
      name: 'Izumiya (Kaji-machi; approximate location)',
      text: 'Izumiya, which moved from Omi in the mid-Edo period and ran a sake brewery (presumed to be the predecessor of the Tonoike Shoten). A record of Tenpo 7 (1836) also lists Izumiya Kyubei (soy sauce) of Kaji-machi. The house on the Kaei map has not been identified; the location is estimated from the vicinity of the present site.',
    },
    zh: {
      name: '和泉屋（锻冶町，位置为大致范围）',
      text: '江户中期从近江迁来经营酿酒业的和泉屋（推定为外池商店的前身）。天保7年（1836年）的记录中也有锻冶町的和泉屋九兵卫（酱油）。嘉永图上对应的房屋尚未确定，位置是根据现址附近推定的。',
    },
  },
  shoda: {
    en: {
      name: 'Shoda Family House (Meguruma-machi)',
      text: 'Rice merchants and pawnbrokers. The residence, with a ridge-raising plaque dated Kaei 6 (1853), still survives as the Shoda Memorial Hall. The arrangement of the storehouses and garden at the back follows a kaso-zu (house-fortune plan) drawn the year before construction.',
    },
    zh: {
      name: '正田家（目车町）',
      text: '经营米谷和当铺的商家。带有嘉永6年（1853年）上梁记录牌的住宅，作为正田纪念馆至今尚存。后部仓房与庭院的布局依据建造前一年绘制的家相图。',
    },
  },
  edoguchi: {
    en: {
      name: 'Edo-guchi (Edo Entrance)',
      text: 'One of the five entrances to the castle town (south end of Yagoe-machi). The turret gate and stone ramparts of the Enpo era had become a roofed gate and wooden palisade by the Kaei era, with a guardhouse and a row house for five gatekeepers to the east. The road turns in a dog-leg.',
    },
    zh: {
      name: '江户口',
      text: '城下町五个出入口之一（谷越町南端）。延宝年间的橹门和石垒，到嘉永年间已变为带屋顶的门和木栅，东侧设有岗哨和供5名门卫居住的长屋。道路呈曲尺形转折。',
    },
  },
  sanoguchi: {
    en: {
      name: 'Sano-guchi (Sano Entrance)',
      text: 'One of the five entrances to the castle town (north end of Daijuku-machi). The stone ramparts and great gate of the Enpo era had become a wooden palisade and a tile-roofed gate by the Kaei era, with a guardhouse and a row house for five gatekeepers to the east. The road turns at the gate.',
    },
    zh: {
      name: '佐野口',
      text: '城下町五个出入口之一（台宿町北端）。延宝年间的石垒和大门，到嘉永年间已变为木栅和瓦顶门，东侧曾有岗哨和供5名门卫居住的长屋。道路在门处转折。',
    },
  },
  otaguchi: {
    en: {
      name: 'Ota-guchi (Ota Entrance)',
      text: 'One of the five entrances to the castle town (west end of Tsukaba-machi). In the Kaei era it had a two-leaf kabukimon gate, with a north-facing guardhouse to the south and a row house for five gatekeepers nearby. Turning left outside led to the highway toward Ota.',
    },
    zh: {
      name: '太田口',
      text: '城下町五个出入口之一（塚场町西端）。嘉永年间为双扇门的冠木门，南侧有朝北的岗哨，附近有供5名门卫居住的长屋。出门左转便是通往太田方向的街道。',
    },
  },
  koizumiguchi: {
    en: {
      name: 'Koizumi-guchi (Koizumi Entrance)',
      text: 'One of the five entrances to the castle town (south end of Meguruma-machi). In the Kaei era it was a kabukimon gate flanked by wooden palisades, with a post station and a row house for five gatekeepers to the south. Just outside the gate, the road sloped down to the south.',
    },
    zh: {
      name: '小泉口',
      text: '城下町五个出入口之一（目车町南端）。嘉永年间为两侧带木栅翼墙的冠木门，南侧有值勤所和供5名门卫居住的长屋，出门即是向南的下坡。',
    },
  },
  kaboshiguchi: {
    en: {
      name: 'Kaboshi-guchi (Fujioka Entrance)',
      text: 'One of the five entrances to the castle town (east end of Kaboshi). In the Kaei era it had a kabukimon gate, with only short wooden palisades on both sides and otherwise a bamboo stockade. It is recorded that, unlike the other four, it had no open space before the gate and stood directly on the road.',
    },
    zh: {
      name: '加法师口（藤冈口）',
      text: '城下町五个出入口之一（加法师东端）。嘉永年间为冠木门，除两侧少量木栅外其余为竹篱。记载称五个出入口中只有它门前没有广场，直接建在道路上。',
    },
  },
  kyudenchi: {
    en: {
      name: 'Kyudenchi (Lower Town)',
      text: 'A lower town outside the Edo-guchi gate, along the Nikko side highway (Nikko Waki-okan). It was land granted to the Aoyama and Kodera families, the town inspectors; the map of Kaei 1 (1848) records 39 houses, and the handover register of Koka 3 (1846) records 43.',
    },
    zh: {
      name: '给田地（下町）',
      text: '位于江户口门外、日光胁往还（日光辅路）沿线的下町。是町检断（町政监察官）青山、小寺两家的给田地，嘉永元年（1848年）地图记为39户，弘化3年（1846年）交接账册记为43户。',
    },
  },
  zendoji: {
    en: {
      name: 'Zendo-ji Temple',
      text: 'A danrin (seminary) temple of the Pure Land (Jodo) sect that stood in front of what is now the east exit of Tatebayashi Station. The sanmon is a vermilion two-story gate rebuilt in Bunsei 9 (1826). The Fudo, Benten and Yakushi halls are supplied from records of the Bunka–Bunsei era and a precinct map of Meiji 28 (1895).',
    },
    zh: {
      name: '善导寺',
      text: '曾位于今馆林站东口前方的净土宗檀林（僧侣学问所）寺院。山门是文政9年（1826年）重建的朱漆楼门，不动堂、弁天堂、药师堂依据文化、文政年间的记录和明治28年（1895年）的寺域图补充。',
    },
  },
  horinji: {
    en: {
      name: 'Horin-ji Temple Main Hall',
      text: 'The main hall of a Soto Zen temple, with a surviving ridge plaque dated Kansei 5 (1793). An irimoya (hip-and-gable) building 8.5 ken square (about 15.5 m); the wide veranda, one-bay entrance canopy and ridge height of about 12 m are modeled from measured drawings.',
    },
    zh: {
      name: '法轮寺 本堂',
      text: '曹洞宗寺院的本堂，留有宽政5年（1793年）的上梁记录牌。为8间半见方（约15.5米）的歇山顶建筑，广缘、一间向拜（门廊）以及约12米的脊高依据实测图复原。',
    },
  },
  obiki: {
    en: {
      name: 'Obiki Inari Shrine',
      text: 'The tutelary shrine of the Inari Bailey. The honden (main sanctuary) at the back, a three-bay nagare-zukuri of the late 18th century (with chidori gable, curved eave gable and one-bay canopy), is modeled from measured specifications; the haiden (worship hall) in front is placed provisionally from the Akimoto map and a votive tablet.',
    },
    zh: {
      name: '尾曳稻荷社',
      text: '稻荷郭的镇守神社。后方的本殿为18世纪后期的三间社流造（带千鸟破风、轩唐破风、一间向拜），按实测规格复原；前方的拜殿依据秋元图和绘马暂定放置。',
    },
  },
  nagara: {
    en: {
      name: 'Nagara Shrine (Daikan-machi)',
      text: 'A single-bay nagare-zukuri honden of Genroku 9 (1696). The main body is about 1.2 × 1.1 m, with a double cut-stone podium, a tamagaki fence, a chidori gable and a curved eave gable; it faces east.',
    },
    zh: {
      name: '长良神社（代官町）',
      text: '元禄9年（1696年）的一间社流造本殿。身舍约1.2×1.1米，设有两层方石基坛和玉垣，带千鸟破风与轩唐破风，朝东而立。',
    },
  },
  atago: {
    en: {
      name: 'Atago Shrine',
      text: 'A single-bay irimoya honden of the mid-18th century (frontage 1.05 m) standing on a round burial mound at the west end of Kobiki-machi. The small subsidiary shrine halfway up and the old cedars around it are estimates based on the present state and gazetteers.',
    },
    zh: {
      name: '爱宕神社',
      text: '矗立在木挽町西端圆坟之上的18世纪中期一间社歇山顶本殿（正面1.05米）。半腰的摄社小祠和周围的古杉，是根据现状和地名志推定的。',
    },
  },
  inari_hachiman: {
    en: {
      name: 'Inari and Hachiman Shrines (Sotoku-in)',
      text: 'Shrines east of Sotoku-in, drawn on the Kaei and Akimoto maps (merged into Atago Shrine in Meiji 41, 1908; no longer extant). They are said to have been established with divided spirits from the two shrines within the castle. Shape and dimensions are provisional.',
    },
    zh: {
      name: '稻荷·八幡两社（惣德院）',
      text: '嘉永图和秋元图上描绘的惣德院东邻神社（明治41年即1908年合祀于爱宕神社，现已不存）。相传是分请城内两社的神灵而建。形状和尺寸为暂定。',
    },
  },
  daimyo_inari: {
    en: {
      name: 'Kotobuki Inari (Daimyo-koji)',
      text: 'A combined hall of three shrines invited from Yamagata by Akimoto Yukitomo in Koka 3 (1846) (from the east: Hachiman, Kotobuki Inari, Akiba; no longer extant). The worship hall, three-sided corridor, old cedars and cherry trees are modeled from the drawings in "Obiki no Ato".',
    },
    zh: {
      name: '寿稻荷（大名小路）',
      text: '弘化3年（1846年）秋元志朝从山形劝请而来的三社合殿（自东起为八幡、寿稻荷、秋叶，现已不存）。拜殿、三面回廊、古杉和樱树依据《尾曳之迹》中的图复原。',
    },
  },
  oshoji_bell: {
    en: {
      name: 'Osho-ji Bell Tower (Tatebayashi Castle Bell)',
      text: 'A two-story open bell tower that hangs the Tatebayashi Castle bell (mouth diameter 75 cm, weight 540 kg), cast on the order of Tokugawa Tsunayoshi in Kanbun 13 (1673). This is the surviving form, rebuilt at domain expense after the fire of Kaei 1 (1848).',
    },
    zh: {
      name: '应声寺 钟楼（馆林城钟）',
      text: '悬挂馆林城钟（口径75厘米、重540公斤）的两层通透式钟楼，该钟由德川纲吉于宽文13年（1673年）下令铸造。现存样貌是嘉永元年（1848年）火灾后以藩费重建的。',
    },
  },
  taianji: {
    en: {
      name: 'Taian-ji Temple (Takajo-machi)',
      text: 'The temple holding the memorial tablets of the successive Akimoto lords (Tendai sect, temple stipend of 100 koku; abolished after the domain was dissolved). The main hall and priests\' quarters are placed by estimation behind the two gates shown on the Akimoto map. The Urinai Inari now on the site is excluded because it dates from the Meiji era or later.',
    },
    zh: {
      name: '泰安寺（鹰匠町）',
      text: '供奉秋元家历代牌位的寺院（天台宗，寺禄100石，废藩后废寺）。在秋元图上两座门的里侧推定放置了本堂和库里（僧房）。旧址上的瓜内稻荷为明治以后所建，故未纳入。',
    },
  },
  renjaku_kannon: {
    en: {
      name: 'Renjaku Child-Rearing Kannon (former market deity site)',
      text: 'A Kannon hall said to stand on the former precinct where the market deity (Gozu Tenno) of the six-times-a-month market was enshrined in the Tensho era. It remained after the market deity was divided among three towns and also appears in a handover document of the Koka era. Its shape is an estimate.',
    },
    zh: {
      name: '连雀育儿观音（原市神遗址）',
      text: '相传是天正年间祭祀六斋市市神（牛头天王）的境内旧址上的观音堂。市神分祀至三町后它仍然留存，弘化年间的交接文书中也可见到。形状为推定。',
    },
  },
  tenno_yagoe: {
    en: {
      name: 'Tenno Shrine of Yagoe-machi (Enzo-in)',
      text: 'One of the three Tenno shrines of the towns, divided from the market deity of Renjaku-machi. It was enshrined in the precincts of Enzo-in, its betto temple, and a portable shrine went out at the Tenno Festival on the 7th day of the 6th lunar month. The position follows the Akimoto map; the shape of the building is provisional.',
    },
    zh: {
      name: '谷越町的天王社（圆藏院）',
      text: '从连雀町市神分祀出来的三座町天王社之一。镇座于别当寺圆藏院境内，农历六月初七的天王祭时会抬出神舆。位置依据秋元图，社殿形状为暂定。',
    },
  },
  tenno_ashikaga: {
    en: {
      name: 'Tenno Shrine of Ashikaga-machi (Mitsuzo-in)',
      text: 'One of the three Tenno shrines of the towns, divided from the market deity of Renjaku-machi. It was enshrined in the precincts of Mitsuzo-in, its betto temple, and its subsidiary Kotohira shrine still remains on the old site. The position follows the Akimoto map; the shape of the building is provisional.',
    },
    zh: {
      name: '足利町的天王社（密藏院）',
      text: '从连雀町市神分祀出来的三座町天王社之一。镇座于别当寺密藏院境内，其末社琴平社至今仍留在旧地。位置依据秋元图，社殿形状为暂定。',
    },
  },
  tenno_tate: {
    en: {
      name: 'Tenno Shrine of Tate-machi (Zaimoku-machi, Hossho-in)',
      text: 'One of the three Tenno shrines of the towns, divided from the market deity of Renjaku-machi. Although it was the Tenno of Tate-machi, it stood in the precincts of its betto temple, Hossho-in in Zaimoku-machi. The position and shape of the building are estimates.',
    },
    zh: {
      name: '竖町的天王社（材木町·法性院）',
      text: '从连雀町市神分祀出来的三座町天王社之一。虽是竖町的天王社，却位于别当寺即材木町法性院的境内。位置和社殿形状为推定。',
    },
  },
  aoume: {
    en: {
      name: 'Aoume Tenmangu Shrine (Hodo-ji)',
      text: 'A Tenjin shrine that styled itself one of the "four shrines of Japan". Its betto temple was Hodo-ji, and in Kan\'ei 18 (1641) the precinct was enlarged and a main approach gate opened onto Yagoe-machi. The worship hall, offering hall, main sanctuary and a marker post of Kansei 6 (1794) are assembled.',
    },
    zh: {
      name: '青梅天满宫（宝幢寺）',
      text: '自称“日本四社”之一的天神社。别当寺为宝幢寺，宽永18年（1641年）扩大社地，向谷越町开设了大门。组装了拜殿、币殿、本殿以及宽政6年（1794年）的标柱。',
    },
  },
  kanayama: {
    en: {
      name: 'Kanayama Shrine (behind Kaji-machi, south side)',
      text: 'The Kaei and Akimoto maps show a pocket-shaped plot entering from the east behind the south side of Kaji-machi, with a shrine and torii; the map in the city history labels it Kanayama Gongen. It was the tutelary shrine of the smiths and was merged into Nagara Shrine in Meiji 43 (1910).',
    },
    zh: {
      name: '金山神社（锻冶町南侧后方）',
      text: '嘉永图和秋元图在锻冶町南侧后方描绘了从东面深入的袋状地块以及神社与鸟居，市史地图标为金山权现。它是锻冶匠的镇守神社，明治43年（1910年）合祀于长良神社。',
    },
  },
  royashiki: {
    en: {
      name: 'Prison Compound (Saya-machi)',
      text: 'A prison compound of 4,128 tsubo at the back of Saya-machi on the west side. The jail on the Kaei map, a single building divided into three (East Cell, West Cell and Agariya), is enclosed with a bamboo stockade, with jailers\' buildings on both sides outside the gate. Its shape is provisional.',
    },
    zh: {
      name: '牢房宅地（鞘町）',
      text: '位于鞘町西侧后方、面积4,128坪的牢狱用地。嘉永图上分为三间的一栋牢房（东牢、西牢、扬屋）用竹篱围起，门外左右配置看守的建筑。形状为暂定。',
    },
  },
  daijingu: {
    en: {
      name: 'Daijingu Shrine (Shin-konya-machi)',
      text: 'The tutelary Shinmei shrine of Shin-konya-machi. Being small, it is not marked on the Kaei map, but after the merger of Meiji 43 (1910) it was re-enshrined on the old site (Nakamachi 7-3). The position and the shape of the small shrine are estimates.',
    },
    zh: {
      name: '太神宫（新绀屋町）',
      text: '新绀屋町的镇守神明宫。因规模小，嘉永图上未记载，但在明治43年（1910年）合祀之后又于旧地（仲町7-3）重新奉祀。位置和小祠形状为推定。',
    },
  },
  nogi: {
    en: {
      name: 'Nogi Shrine (Hon-konya-machi)',
      text: 'The tutelary shrine of Hon-konya-machi. Being small, it is not marked on the Kaei map, but after the merger of Meiji 43 (1910) it was re-enshrined on the old site (Nakamachi 5-46, a plot held in common by the town on the Kaei map). Its shape is an estimate.',
    },
    zh: {
      name: '野木神社（本绀屋町）',
      text: '本绀屋町的镇守神社。因规模小，嘉永图上未记载，但在明治43年（1910年）合祀之后又于旧地（仲町5-46，嘉永图上为町内共有地块）重新奉祀。形状为推定。',
    },
  },
  sakakibara: {
    en: {
      name: 'Grave of Sakakibara Yasumasa and the Zendo-ji Cemetery',
      text: 'The graveyard behind the Zendo-ji main hall. The five graves inside the stone fence, including those of Sakakibara Yasumasa, Osuga Tadamasa and Sakakibara Yasukatsu, are modeled from the measured drawings in the city history; the surrounding gravestones and rows of egg-shaped stupas are placed by estimation based on the grave area in Figure 3-2.',
    },
    zh: {
      name: '榊原康政墓与善导寺墓地',
      text: '善导寺本堂后方的墓地。石栅内的榊原康政、大须贺忠政、榊原康胜等5座墓依据市史实测图复原；周围的墓石群和无缝塔（卵形塔）行列是根据图3-2的墓域推定配置的。',
    },
  },
  ocha: {
    en: {
      name: 'The Tea Grandmother (Ocha no Obaasan)',
      text: 'A small shrine where people gave up tea and offered tea bowls to be cured of colds. It is said to have stood by the moat outside the Ote-mon gate, moved to the west side of Katamachi Street in the Meiji era, and was relocated to the Municipal Second Museum in 2026. Its position is an estimate.',
    },
    zh: {
      name: '茶婆婆（お茶のおばあさん）',
      text: '人们为求感冒痊愈而戒茶、供奉茶碗的小祠。相传原在大手门外的护城河边，明治时期移至片町通西侧，2026年迁建至市立第二资料馆。位置为推定。',
    },
  },
  yoi: {
    en: {
      name: 'Yoi Inari Shrine',
      text: 'An Inari shrine said to mark the spot where a fox began laying out the lines of Tatebayashi Castle with its trailing tail. The map of Kaei 1 (1848) draws a small shrine on the earthen rampart east of the Edo-guchi. The shape of the shrine, the stone steps and the torii are provisional.',
    },
    zh: {
      name: '宵稻荷',
      text: '相传是狐狸拖着尾巴开始为馆林城划定城址之处的稻荷社。嘉永元年（1848年）的地图在江户口东侧的土垒上画有一座小神社。神社形状、石阶和鸟居均为暂定。',
    },
  },
};

const n = (en, zh) => ({ en, zh });

export const PLACE_NAMES_I18N = {
  // 城と曲輪
  '館林城': n('Tatebayashi Castle', '馆林城'),
  '館林城下町': n('Tatebayashi Castle Town', '馆林城下町'),
  '城沼': n('Jonuma Moat-Lake', '城沼'),
  '本丸': n('Honmaru (Main Bailey)', '本丸'),
  '本城': n('Honjo (Main Bailey)', '本城（本丸）'),
  '二の丸': n('Ninomaru (Second Bailey)', '二之丸'),
  '三の丸': n('Sannomaru (Third Bailey)', '三之丸'),
  '南郭': n('South Bailey', '南郭'),
  '八幡郭': n('Hachiman Bailey', '八幡郭'),
  '稲荷郭': n('Inari Bailey', '稻荷郭'),
  '内下馬': n('Uchi-geba (Inner Dismounting Area)', '内下马'),
  // 門・橋
  '大手門': n('Ote-mon (Main Front Gate)', '大手门'),
  '追手門': n('Oute-mon (Main Front Gate)', '追手门'),
  '追手の内の門': n('Inner Main Front Gate', '追手内门'),
  '追手の外の門': n('Outer Main Front Gate', '追手外门'),
  '千貫門': n('Sengan-mon Gate', '千贯门'),
  '本城門': n('Main Bailey Gate', '本城门'),
  '南郭門': n('South Bailey Gate', '南郭门'),
  '二郭門': n('Second Bailey Gate', '二郭门'),
  '土橋門': n('Dobashi-mon (Earthen Causeway Gate)', '土桥门'),
  '内下馬門': n('Uchi-geba-mon Gate', '内下马门'),
  '不明門': n('Akazu-no-mon (Closed Gate)', '不明门'),
  '丸戸張門': n('Marutobari-mon Gate', '丸户张门'),
  '加法師門': n('Kaboshi-mon Gate', '加法师门'),
  '伴木門': n('Tomogi-mon Gate', '伴木门'),
  '大門': n('Daimon (Great Gate)', '大门'),
  '千貫橋': n('Sengan Bridge', '千贯桥'),
  // 城の建物
  '二重櫓': n('Two-Story Turret', '二重橹'),
  '太鼓櫓': n('Drum Turret', '太鼓橹'),
  '物見': n('Lookout', '瞭望台'),
  '籾蔵': n('Unhulled-Rice Storehouse', '稻谷仓'),
  '米蔵': n('Rice Storehouse', '米仓'),
  '焔硝蔵': n('Gunpowder Magazine', '火药库'),
  '武具蔵': n('Armory', '武具库'),
  '金蔵': n('Money Storehouse', '金库'),
  '二の丸の御殿': n('Ninomaru Palace', '二之丸御殿'),
  '三の丸の御殿': n('Sannomaru Palace', '三之丸御殿'),
  '新御殿': n('New Palace', '新御殿'),
  '役所': n('Government Office', '役所（官署）'),
  '会所': n('Kaisho (Domain Office)', '会所'),
  '学問所': n('Domain School', '学问所'),
  '洋学所': n('School of Western Learning', '洋学所'),
  '稽古所': n('Training Hall', '练习所'),
  '大番所': n('Great Guardhouse', '大番所（大岗哨）'),
  '番所': n('Guardhouse', '番所（岗哨）'),
  '足軽番所': n('Foot-Soldiers\' Guardhouse', '足轻番所'),
  '御蔵役所': n('Storehouse Office', '御藏役所'),
  '御厩': n('Domain Stables', '御厩（马厩）'),
  '馬場': n('Riding Ground', '马场'),
  '馬見所': n('Horse-Viewing Stand', '马见所'),
  '長屋': n('Nagaya Row House', '长屋'),
  '家中屋敷': n('Retainers\' Residences', '家臣宅邸'),
  // 武家の町の通り
  '大名小路': n('Daimyo-koji Street', '大名小路'),
  '廣小路': n('Hirokoji (Broad Street)', '广小路'),
  '鷹匠町': n('Takajo-machi', '鹰匠町'),
  '内伴木': n('Uchi-tomogi', '内伴木'),
  '外伴木': n('Soto-tomogi', '外伴木'),
  '裏宿': n('Urajuku', '里宿'),
  '代官町': n('Daikan-machi', '代官町'),
  // 町
  '谷越町': n('Yagoe-machi', '谷越町'),
  '足利町': n('Ashikaga-machi', '足利町'),
  '台宿町': n('Daijuku-machi', '台宿町'),
  '連雀町': n('Renjaku-machi', '连雀町'),
  '竪町': n('Tate-machi', '竖町'),
  '材木町': n('Zaimoku-machi', '材木町'),
  '鍛冶町': n('Kaji-machi', '锻冶町'),
  '本紺屋町': n('Hon-konya-machi', '本绀屋町'),
  '新紺屋町': n('Shin-konya-machi', '新绀屋町'),
  '紺屋町': n('Konya-machi', '绀屋町'),
  '片町': n('Kata-machi', '片町'),
  '並木町': n('Namiki-machi', '并木町'),
  '塚場町': n('Tsukaba-machi', '塚场町'),
  '大工町': n('Daiku-machi', '大工町'),
  '肴町': n('Sakana-machi', '肴町'),
  '横町': n('Yoko-machi', '横町'),
  '鞘町': n('Saya-machi', '鞘町'),
  '木挽町': n('Kobiki-machi', '木挽町'),
  '目車町': n('Meguruma-machi', '目车町'),
  '加法師': n('Kaboshi', '加法师'),
  '内加法師': n('Uchi-kaboshi', '内加法师'),
  '給田地': n('Kyudenchi', '给田地'),
  // 城下の口と目印
  '江戸口': n('Edo-guchi (Edo Entrance)', '江户口'),
  '佐野口': n('Sano-guchi (Sano Entrance)', '佐野口'),
  '太田口': n('Ota-guchi (Ota Entrance)', '太田口'),
  '小泉口': n('Koizumi-guchi (Koizumi Entrance)', '小泉口'),
  '加法師口': n('Kaboshi-guchi (Kaboshi Entrance)', '加法师口'),
  '大辻': n('Otsuji (Great Crossroads)', '大辻'),
  '札の辻': n('Fuda-no-tsuji (Noticeboard Crossroads)', '札之辻'),
  '高札場': n('Kosatsuba (Official Noticeboard)', '高札场'),
  '箱火の見': n('Box-Type Fire Lookout', '箱形火警瞭望台'),
  '本陣': n('Honjin (Official Lodging Inn)', '本阵'),
  '問屋の家': n('Toiya (Post-Station Agent\'s House)', '问屋（驿站批发商）宅'),
  '町検断の家': n('Town Inspector\'s House', '町检断宅'),
  '町年寄の家': n('Town Elder\'s House', '町年寄宅'),
  '町名主の家': n('Town Headman\'s House', '町名主宅'),
  '木戸守': n('Gatekeeper', '门卫'),
  '木戸守長屋': n('Gatekeepers\' Row House', '门卫长屋'),
  '牢屋敷': n('Prison Compound', '牢房宅地'),
  // 寺社
  '善導寺': n('Zendo-ji Temple', '善导寺'),
  '法輪寺': n('Horin-ji Temple', '法轮寺'),
  '応声寺': n('Osho-ji Temple', '应声寺'),
  '泰安寺': n('Taian-ji Temple', '泰安寺'),
  '宝幢寺': n('Hodo-ji Temple', '宝幢寺'),
  '青梅天満宮': n('Aoume Tenmangu Shrine', '青梅天满宫'),
  '円蔵院': n('Enzo-in Temple', '圆藏院'),
  '密蔵院': n('Mitsuzo-in Temple', '密藏院'),
  '法性院': n('Hossho-in Temple', '法性院'),
  '惣徳院': n('Sotoku-in Temple', '惣德院'),
  '尾曳稲荷社': n('Obiki Inari Shrine', '尾曳稻荷社'),
  '稲荷社': n('Inari Shrine', '稻荷社'),
  '八幡宮': n('Hachiman Shrine', '八幡宫'),
  '長良神社': n('Nagara Shrine', '长良神社'),
  '愛宕神社': n('Atago Shrine', '爱宕神社'),
  '金山神社': n('Kanayama Shrine', '金山神社'),
  '野木神社': n('Nogi Shrine', '野木神社'),
  '太神宮': n('Daijingu Shrine', '太神宫'),
  '壽稲荷': n('Kotobuki Inari Shrine', '寿稻荷'),
  '宵稲荷': n('Yoi Inari Shrine', '宵稻荷'),
  '天王': n('Tenno Shrine', '天王社'),
  '連雀子育て観音': n('Renjaku Child-Rearing Kannon', '连雀育儿观音'),
  'お茶のおばあさん': n('The Tea Grandmother', '茶婆婆'),
  '榊原康政の墓': n('Grave of Sakakibara Yasumasa', '榊原康政墓'),
};

// spots.js の placeNote() が返す説明。キーは placeNote に渡す名（町は HOUSES、郭は KURUWA のキー）。
const houses = (count) => n(
  `In Kaei 1 (1848) there were ${count} houses.`,
  `嘉永元年（1848年）的户数为${count}户。`,
);

export const PLACE_NOTE_I18N = {
  谷越町: houses(60),
  足利町: houses(73),
  台宿町: houses(90),
  連雀町: houses(45),
  竪町: houses(54),
  材木町: houses(49),
  鍛冶町: houses(28),
  本紺屋町: houses(55),
  新紺屋町: houses(50),
  片町: houses(21),
  並木町: houses(30),
  塚場町: houses(109),
  大工町: houses(18),
  肴町: houses(24),
  横町: houses(24),
  鞘町: houses(34),
  木挽町: houses(22),
  目車町: houses(58),
  加法師: houses(40),
  給田地: houses(39),
  本城: n(
    'This is the Honmaru (Main Bailey). It had the Main Bailey Gate to the south, a two-story turret at the northeast corner and an unhulled-rice storehouse inside. Its recorded area is about 2,000 tsubo.',
    '即本丸。南面有本城门，东北角有二重橹，内部有稻谷仓。记载的面积约为2,000坪。',
  ),
  南郭: n(
    'It had a two-story turret at the southwest corner, and the South Bailey Gate and a foot-soldiers\' guardhouse to the west. Its recorded area is 2,515 tsubo.',
    '西南角有二重橹，西面有南郭门和足轻番所。记载的面积为2,515坪。',
  ),
  八幡郭: n(
    'It had a Hachiman shrine and a well. Its recorded area is 1,738 tsubo.',
    '设有八幡宫和水井。记载的面积为1,738坪。',
  ),
  稲荷郭: n(
    'It had an Inari shrine and a well. There are gates on the north and west. Its recorded area is a little over 5,000 tsubo.',
    '设有稻荷社和水井。北面和西面有门。记载的面积为五千余坪。',
  ),
};
