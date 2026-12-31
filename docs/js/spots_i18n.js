// 見どころ・地名の英語（en）と簡体字中国語（zh）の対訳。three.js に頼らない。
//
// 決まり:
// - 日本語の正本は spots.js。そちらの文を変えたら、ここも合わせる。
// - 根拠資料の名（source）は訳さない。
// - 本文の「推定」「仮」などの区別は、訳でも落とさない。史実を足さない。

import { SCENE_I18N } from './scenes_i18n.js';

export const SPOT_I18N = {
  ...SCENE_I18N,
  castle: {
    en: {
      name: 'The Whole Castle and Jonuma Marsh',
      text: 'Tatebayashi Castle was built on a plateau that juts into the marsh like a peninsula. The broad water in the foreground is Jonuma, and the marsh and moats surround the Honmaru (Main Bailey), the South Bailey and the Hachiman Bailey.',
    },
    zh: {
      name: '城郭全景与城沼',
      text: '馆林城建在伸入沼地、形似半岛的台地上。眼前开阔的水面就是城沼。沼地与护城河环绕着本丸、南郭和八幡郭。',
    },
  },
  ote: {
    en: {
      name: 'Ote-mon (Main Front Gate)',
      text: 'Entering through the outer munemon gate, one came into a square masugata enclosure surrounded by walls. Beyond it stood a yaguramon (turret gate) on a stone base. This yaguramon (the Ote-watari-mon) was completed in Kansei 11 (1799).',
    },
    zh: {
      name: '大手门（正门）',
      text: '穿过外侧的栋门，是一处四面以围墙环抱的方形瓮城。再向前，曾有一座建在石垣台座上的橹门。这座橹门称大手渡门，建成于宽政11年（1799年）。',
    },
  },
  sengan: {
    en: {
      name: 'Sengan-mon Gate',
      text: 'The main gate of the Sannomaru (Third Bailey): a gate with a turret set on a stone base, completed in Meiwa 7 (1770). The bridge over the moat in front of it is the Sengan Bridge. The size of the turret follows the figure of "25 tsubo" in a report on the fire of Meiji 7 (1874).',
    },
    zh: {
      name: '千贯门',
      text: '三之丸的正门，建成于明和7年（1770年），门楼架在石垣台座上。门前横跨护城河的是千贯桥。门楼面积依据明治7年（1874年）火灾报告中所载的25坪（约83平方米）。',
    },
  },
  sannomaru: {
    en: {
      name: 'Sannomaru Palace (Third Bailey)',
      text: 'The residence of the domain lord after he moved here from the second bailey (the Sannomaru Residence). It is built following the surviving floor plan. A map drawn up for repairs in Kaei 1 (1848) still marks this bailey "samurai residences". The roof shape follows a votive tablet (ema) of Meiji 6 (1873) and the assessment in the city history; the eave height is provisional.',
    },
    zh: {
      name: '三之丸御殿',
      text: '藩主从二之丸迁来后的住所（三之丸御住居），按照现存的平面图建造。嘉永元年（1848年）的修缮申请图中，三郭仍写作“侍屋敷”（武士宅邸）。屋顶形状依据明治6年（1873年）的绘马和市史的推断，檐高则为暂定值。',
    },
  },
  ninomaru: {
    en: {
      name: 'Ninomaru Palace (Second Bailey)',
      text: 'The palace that held the domain offices and the lord\'s residence. A map drawn up for repairs in Kaei 1 (1848) marks the second bailey "residence". The floor plan shows a west-facing entrance leading on to the great hall, the Jodan-no-ma (raised audience room), the chief retainers\' room and more. Its position is an estimate, obtained by matching the storehouse on the plan with the "money storehouse" on the castle map.',
    },
    zh: {
      name: '二之丸御殿',
      text: '这座御殿设有藩的办公机构，也是藩主的居所。嘉永元年（1848年）的修缮申请图在二郭处写有“居所”。平面图上，从朝西的入口依次可见大厅、上段之间（设有高台的房间）和家老的房间等。复原位置是将平面图上的土仓与古地图上的“金藏”（金库）对照后推定的。',
    },
  },
  yagura: {
    en: {
      name: 'Two-Story Turret of the Honmaru',
      text: 'A two-story turret with a tiled roof standing at the northeast corner of the Honmaru (Main Bailey). It was completed in Kansei 11 (1799). Its plan measures five by six ken. The karahafu (undulating gable) on the north face follows a votive tablet of Meiji 6 (1873) and a picture drawn by a member of a former domain retainer\'s family.',
    },
    zh: {
      name: '本丸二重橹',
      text: '本丸东北角的两层瓦顶橹楼，建成于宽政11年（1799年）。平面为5间×6间（日本旧制长度单位）。北侧的唐破风依据明治6年（1873年）的绘马和原藩士家中一人所绘的图复原。',
    },
  },
  daimyo: {
    en: {
      name: 'Daimyo-koji Street',
      text: 'A street of samurai residences running east from the Ote-mon gate. The "Okunigae Emaki" scroll (domain transfer scroll) of around Koka 3 (1846) shows walls continuing along both sides, with a gate for each residence. Houses whose floor plans survive are built to those plans.',
    },
    zh: {
      name: '大名小路',
      text: '从大手门向东延伸的武家宅邸街道。弘化3年（1846年）前后的《转封绘卷》（原名《お国替絵巻》）描绘了两侧围墙相连、各家宅邸都有门的景象。留有平面图的宅邸按图复原。',
    },
  },
  gakumonjo: {
    en: {
      name: 'Domain School (Zoshi Shoin)',
      text: 'The domain school that opened in Ansei 4 (1857). The floor plan shows practice halls for spearmanship, archery, swordsmanship and other arts arranged around the lecture hall. The building at the back of the plan is not placed, because it would overlap the neighboring residence.',
    },
    zh: {
      name: '学问所（造士书院）',
      text: '安政4年（1857年）开办的藩校。平面图上，课堂周围设有练习长枪、射箭和剑术等的场地。图中深处的建筑会与相邻宅邸重叠，模型中未予布置。',
    },
  },
  takajo: {
    en: {
      name: 'Takajo-machi (Falconers\' Quarter)',
      text: 'A street lined with retainers\' residences south of Daimyo-koji. The residence walls, black boards below and white plaster above, follow photographs of walls in the former Takajo-machi that survived until around Showa 30–40 (1955–1965).',
    },
    zh: {
      name: '鹰匠町',
      text: '大名小路南侧、藩士宅邸成排的街道。围墙下部为黑色木板、上部为白墙，依据旧鹰匠町围墙的照片复原。这些围墙约在昭和30至40年（1955至1965年）间仍留存。',
    },
  },
  nagaya: {
    en: {
      name: 'Nagaya Row House in Soto-bangi',
      text: 'A row house for domain retainers. Each unit is a single room 2 ken wide and 3 ken deep, with a veranda and an earthen-floored entrance. This block of eight units follows the floor plan in the "Retainers\' Housing Drawings."',
    },
    zh: {
      name: '外伴木的长屋（连排住宅）',
      text: '藩士居住的长屋（连排住宅）。每户有一间房，面宽2间、进深3间（“间”为日本旧制长度单位），另有檐廊和入口处的泥土地面。一栋共8户，按《藩士住宅图》所示的格局复原。',
    },
  },
  tenno: {
    en: {
      name: 'Tenno Shrine of Soto-kaboshi',
      text: 'A tutelary shrine of the retainers, moved from Kasugai-guchi within Yamagata Castle in Koka 3 (1846) and merged into another shrine in Meiji 43 (1910). It forms a pair with the Tenno Shrine of Soto-bangi. The worship hall measured 2 by 2.5 ken (about 3.6 × 4.5 m). The place follows the Akimoto map; the size follows a survey of 1875.',
    },
    zh: {
      name: '外加法师的天王社',
      text: '藩士的守护神社，弘化3年（1846年）由山形城内的鍄口（Kasugai-guchi）迁来，明治43年（1910年）并祀，与外伴木的天王社为一对。拜殿面阔2间、进深2间半（约3.6×4.5米）。位置依据秋元图，尺寸依据明治8年（1875年）的调查。',
    },
  },
  bangi_tenno: {
    en: {
      name: 'Tenno Shrine of Soto-bangi',
      text: 'A tutelary shrine of the retainers, moved in Koka 3 (1846) from Tokamachi-guchi within Yamagata Castle as a pair with the Tenno Shrine of Soto-kaboshi (Kensho Inari was enshrined in the same hall; merged in Meiji 43, 1910). The shrine building put up the next year measured 9 shaku (2.7 m) on each side. The place follows the small shrine and torii drawn on the Akimoto map.',
    },
    zh: {
      name: '外伴木的天王社',
      text: '藩士的守护神社。弘化3年（1846年）从山形城内的十日町口随外加法师天王社一同迁来，两社为一对。同殿还供奉显照稻荷，明治43年（1910年）并祀。次年供奉时的社殿为9尺见方（约2.7米）。位置依据秋元图所绘的小祠和鸟居。',
    },
  },
  otsuji: {
    en: {
      name: 'Otsuji (Rokusai-ichi Market)',
      text: 'The Fuda-no-tsuji (noticeboard crossroads) where four streets meet: Yagoe-cho, Ashikaga-cho, Tatsu-machi and Renjaku-cho. A kosatsuba (official noticeboard) and a box-type fire lookout (provisional) stood here. The Rokusai-ichi (a market held six times a month), which began in Renjaku-cho, was later held by three towns in turn, and stalls (samples) for greens, somen noodles, used clothes and sedge hats stood nearby.',
    },
    zh: {
      name: '大辻（六斋市）',
      text: '谷越町、足利町、竖町、连雀町四条街交会的路口，称“札之辻”。设有高札场（张贴官方告示处）和箱形火警瞭望台（形制暂定）。每月开六次的六斋市始于连雀町，后来由三个町轮流举办。周围摆有蔬菜、细面条、旧衣和斗笠的摊位（示例）。',
    },
  },
  honjin: {
    en: {
      name: 'Honjin (Official Lodging Inn)',
      text: 'The honjin on the east side of Ashikaga-cho, run by the Oshima family. The floor plan records a "total floor area of 78 tsubo 7 go 5 shaku and 102.5 tatami mats," and it is built to that plan. The board roofing follows a contract of Meiji 32 (1899).',
    },
    zh: {
      name: '本阵（公用驿宿）',
      text: '足利町东侧由大岛家承办的本阵。平面图记载总建筑占地78.75坪（原记78坪7合5勺，约260平方米），另记有102块半榻榻米。模型按平面图复原，木板屋顶依据明治32年（1899年）的契约。',
    },
  },
  sakana: {
    en: {
      name: 'Fishmonger in Sakana-cho (inferred from the town)',
      text: 'A town where fish merchants lived. A handover document of Tenpo 7 (1836) records that Minatoya Kichizo delivered fish. The position and number of fish shops are estimates. The kinds of fish and the way of selling are unknown; the storefront was drawn with reference to Kyoto book illustrations and records from the neighboring Oshi castle town.',
    },
    zh: {
      name: '肴町的鱼铺（据町名推定）',
      text: '鱼商居住的街区。天保7年（1836年）的交接文书记载，凑屋吉藏曾供应鱼货。鱼铺的位置和数量为推定。鱼的种类和售卖方式不明，店面参考京都的插图和附近忍城城下町的记录绘制。',
    },
  },
  marukiya: {
    en: {
      name: 'Marukiya (Bunbuku Sake Brewery; approximate location)',
      text: 'A sake brewery on the south side of Hon-konya-cho, with a frontage of about 9.1 m. Its location is estimated from the present position of the Kezuka Memorial Hall and records of relocation. The dye shops along the street are estimates based on the town name and the record of nine dyers in the whole castle town in Koka 3 (1846).',
    },
    zh: {
      name: '丸木屋（分福酒造，位置为大致估计）',
      text: '本绀屋町南侧的酿酒坊，面宽约9.1米。位置依据现今毛塚纪念馆的位置和建筑迁建记录推定。沿街染坊依据町名及弘化3年（1846年）整个城下町共有9名染匠的记录推定。',
    },
  },
  konya: {
    en: {
      name: 'Hon-konya-cho and Shin-konya-cho (inferred from the town names)',
      text: 'Hon-konya-cho, where dyers lived, and Shin-konya-cho, which extended westward. The number of shops is narrowed to match the nine dyers in the whole castle town in Koka 3 (1846). Cloth drying under the eaves, indigo vats, hanks of yarn and tall drying racks are depicted with reference to Edo-period illustrations and the Higeta residence. Positions and displays are estimates.',
    },
    zh: {
      name: '本绀屋町与新绀屋町（据町名推定）',
      text: '本绀屋町住着染匠，新绀屋町向西延伸。依据弘化3年（1846年）整个城下町共有9名染匠的记录，限制了模型中的染坊数量。檐前晾布、靛蓝染色区、成绞纱线和高架晒台，参考江户时期的图像及日下田宅邸复原。位置和陈设为推定。',
    },
  },
  namikimachi_kashi: {
    en: {
      name: 'Confectioner in Namiki-cho (inferred from the town)',
      text: 'A sample based on the tradition of the Mimasuya shop, which traded in Namiki-cho on the way to the Ote-mon gate. It is recorded as having devised mugi-rakugan (barley sweets) in the early Bunsei era (c. 1818). The location of the premises in Kaei 1 (1848) is unknown, so it is placed with reference to the vicinity of the present Mimasuya. The storefront is imagined.',
    },
    zh: {
      name: '并木町的点心铺（据所在街区推定）',
      text: '以通往大手门的并木町商家三桝屋的传承为依据制作的示例。据记载，三桝屋于文政初年（约1818年）研制出麦落雁（大麦点心）。嘉永元年（1848年）的宅地位置不明，模型参考现今三桝屋附近布置。店面为想象复原。',
    },
  },
  izumiya: {
    en: {
      name: 'Izumiya (Kaji-cho; approximate location)',
      text: 'Izumiya, which moved from Omi in the mid-Edo period and ran a sake brewery (presumed to be the predecessor of the Tonoike Shoten). A record of Tenpo 7 (1836) also lists Izumiya Kyubei (soy sauce) of Kaji-cho. The house on the Kaei map has not been identified; the location is estimated from the vicinity of the present site.',
    },
    zh: {
      name: '和泉屋（锻冶町，位置为大致估计）',
      text: '江户中期从近江迁来经营酿酒业的和泉屋（推定为外池商店的前身）。天保7年（1836年）的记录中也有锻冶町的和泉屋九兵卫（酱油）。嘉永图上对应的房屋尚未确定，位置是根据现址附近推定的。',
    },
  },
  daikumachi: {
    en: {
      name: 'Carpenter Workshops in Daiku-cho (inferred from the town)',
      text: 'A town where carpenters lived (17 of its 18 houses were carpenters\'; 16 carpenters in the whole castle town in Koka 3, 1846). The buildings keep the standard form of the town; the planing benches, planes, pale wood shavings and kumiko lattice doors under the eaves and the assembly yard at the side are estimated from Edo-period pictures of artisans.',
    },
    zh: {
      name: '大工町的木工作坊（据町名推定）',
      text: '木匠居住的街区，18户中有17户做木工，弘化3年（1846年）整个城下町有16名木匠。建筑保留当地式样。参考江户时期描绘各类工匠的画作，推定布置了檐前的刨木台、刨子、白木刨花、细木格栅门和屋旁的组装场地。',
    },
  },
  kobikicho: {
    en: {
      name: 'Sawyer Workshops in Kobiki-cho (inferred from the town)',
      text: 'A town of sawyers, who sawed logs into boards and square timbers. To match the Koka 3 (1846) record of two sawyers in the whole castle town, two houses are given sawing trestles with slanted timbers, maebiki-oga ripsaws, light-brown sawdust, logs and simple work sheds (assumed), placed by estimation from Hokusai\'s "In the Mountains of Totomi" and other pictures.',
    },
    zh: {
      name: '木挽町的锯木作坊（据町名推定）',
      text: '锯木匠把原木锯成板材和方木，聚居于此。弘化3年（1846年）的记录显示，整个城下町有两名锯木匠。模型参考北斋的《远江山中》等，在两户推定布置了以方木斜撑的锯木架、纵剖木材用的大锯、浅褐色锯末、原木及简易工棚（暂定）。',
    },
  },
  zaimokucho: {
    en: {
      name: 'Lumber Merchants in Zaimoku-cho (inferred from the town)',
      text: 'A town said to have been home to timber wholesalers and lumber merchants. To set it apart from the carpenters and sawyers, boards are leaned in steps against the shopfronts, and lumber yards with sticker-stacked boards and long timbers are placed beside the main houses and in the back yards, by estimation with reference to Hiroshige\'s "Takarabune Katsura no Hobashira" and color prints by Kuniteru.',
    },
    zh: {
      name: '材木町的木材商铺（据町名推定）',
      text: '相传这里曾住有木材批发商和零售商。为与木匠、锯木匠的店面区分，板材在店前错落斜靠，主屋旁和后院布置了用垫木分层堆料的场地及长木料。模型参考广重的《宝船桂帆柱》和国辉的锦绘推定布置。',
    },
  },
  kajicho: {
    en: {
      name: 'Blacksmiths in Kaji-cho (inferred from the town)',
      text: 'A town where the "Senki no Shidai Oboegaki" record lists 11 blacksmiths among 29 houses. The roofs are kept as in the rest of the town, with no chimneys; at the back of a dim earthen-floored room, a forge hearth, box bellows, anvil, water trough and farm-tool shelf are placed by estimation, with reference to the Isumiya smithy at Boso-no-Mura and the "Shokunin-zukushi" screens.',
    },
    zh: {
      name: '锻冶町的铁匠铺（据町名推定）',
      text: '《先规之次第觉书》记载，锻冶町29户中有11名铁匠。模型保留这一带的屋顶式样，不设烟囱。参考房总之村的“夷隅屋”及《职人尽屏风》，在昏暗的泥地房间深处推定布置了炉床、箱式风箱、铁砧、水槽和农具架。',
    },
  },
  sayacho: {
    en: {
      name: 'Sword-Fitting Artisans in Saya-cho (inferred from the town)',
      text: 'A town of scabbard makers, polishers, metal-fitting makers and hilt wrappers (around Enpo 9, 1681: 4 polishers, 3 scabbard makers, 3 fitting makers, 1 hilt wrapper). Drawing on the "Shokunin Fuzoku Emaki" scroll of the National Museum of Japanese History and others, shopfronts with racks of plain and lacquered scabbards, workbenches, polishing tubs, braided cords and tsuba (sword guards) are placed by estimation.',
    },
    zh: {
      name: '鞘町的刀装具工坊（据町名推定）',
      text: '这里住着制作刀鞘、磨刀、制作刀上金属配件和缠裹刀柄的工匠。延宝9年（1681年）前后分别有3、4、3、1人。店面参考国立历史民俗博物馆的《职人风俗绘卷》等，推定布置了白木刀鞘和漆鞘的陈列架、细工台、磨刀用水桶、编绳和刀镡。',
    },
  },
  katamachi_tonya: {
    en: {
      name: 'Kata-machi Toiya (Post-Station Agent Taroji)',
      text: 'The toiya (post-station agent) on a duty-exempt lot midway along Kata-machi, beside the moat outside the Ote-mon gate (Taroji; salary 5 ryo, stipend field 4 tan). Just to the south stood the house of Usui Izaemon, headman of Kata-machi and Daiku-cho. The pack loads and hitching posts under the eaves are imagined.',
    },
    zh: {
      name: '片町的批发商铺（太郎次）',
      text: '大手门外沿护城河的片町中段，有太郎次的批发商铺，其宅地免役，领俸5两（日本旧币），另获旱田4反（约4000平方米）。紧邻南侧是兼任片町、大工町名主（街区基层负责人）的臼井伊左卫门家。檐前的货驮和拴马桩为想象复原。',
    },
  },
  miyasugi: {
    en: {
      name: 'Miyasugi Family House (Namiki-cho Town Elder)',
      text: 'A founding family of Namiki-cho, descended from the cooper Hachibei, who moved from Omi; they served as town elders until the Meiji Restoration. They were pawnbrokers from Shoho 1 (1644) and also kakeya, agents who handled the domain\'s public funds. The indigo noren (shop curtain) is modestly imagined.',
    },
    zh: {
      name: '宫杉家（并木町，町年寄）',
      text: '并木町早期的开拓之家，始祖是从近江迁来的桶匠八兵卫，一直担任町年寄（街区管理职）至明治维新。自正保元年（1644年）起经营当铺，也任挂屋（经管藩公款的商家）。蓝布门帘为简略的想象复原。',
    },
  },
  arai_tatemachi: {
    en: {
      name: 'Arai Family House (Tatsu-machi Town Elder)',
      text: 'The house of the Arai Seiemon family, cotton wholesalers and sake brewers who served as the south town elder. They were granted the standing of a town inspector (kendan) and the right to wear swords, and were also pupils of Motoori Ohira and Hirata Atsutane. The cedar ball, sake casks and bundles of cotton cloth are imagined.',
    },
    zh: {
      name: '荒井家（竖町，町年寄）',
      text: '荒井静右卫门家经营棉布批发和酿酒，并担任南年寄（负责町政的职务）。当家获准享受检断的待遇并可佩刀，也是本居大平、平田笃胤的门人。杉玉（杉叶球）、酒桶和成卷棉布包为想象复原。',
    },
  },
  koyanagi_chaya: {
    en: {
      name: 'Dining Teahouse at Koyanagi-no-Shimizu (conjectural)',
      text: 'A dining teahouse (ryori-jaya) that flourished at the end of the Edo period beside the Koyanagi-no-Shimizu spring at the south end of Daishuku-cho. In Bunkyu 2 (1862) it served sake and food to domain retainers, a quarrel followed, and it was made to move out. A board-roofed teahouse and benches are placed on the south bank of the pond by estimation.',
    },
    zh: {
      name: '小柳之清水的餐饮茶馆（推定）',
      text: '幕末时在台宿町南端的小柳之清水池畔生意兴旺的一家茶馆，也供应饭菜。文久2年（1862年），因给藩士供应酒菜而起争执，被勒令搬离。板顶茶馆和长凳在池南岸的位置为推定。',
    },
  },
  yagoe_umayose: {
    en: {
      name: 'Yagoe-cho Horse-Trading Yard (conjectural)',
      text: 'A horse-trading yard at the south end of Yagoe-cho, inside the outer moat (east of Gonen-ji, south of Hodo-ji). Three se of field was leased to Yaemon, who paid a levy of 32 mon for each horse traded. The wooden fence, hitching rail and lean-to shed are provisional in form.',
    },
    zh: {
      name: '谷越町的马匹交易场（推定）',
      text: '马匹交易场位于谷越町南端、外护城河内侧（护念寺东、宝幢寺南）。有约300平方米的旱田（日本旧制3畝）租给弥右卫门，每成交一匹马须缴32文税款。木栅、拴马设施和简易棚的形制为暂定。',
    },
  },
  namiki_inari: {
    en: {
      name: 'Namiki Inari Shrine (Daruma Inari)',
      text: 'An Inari shrine that stood on the east side of Furo-koji (Daruma-yoko-machi) at the southeast end of Namiki-cho (merged in Meiji 43, 1910). It was called Daruma Inari because a Daruma figure was raised on its roof, and it had subsidiary shrines of Sarutahiko and Hinode Inari. Its form is provisional.',
    },
    zh: {
      name: '并木稻荷社（达摩稻荷）',
      text: '稻荷社曾位于并木町东南角、风吕小路（达磨横町）东侧，于明治43年（1910年）并祀。因屋顶上安放着达摩像，又称达磨稻荷。另有猿田彦社和日出稻荷两座附属小社。形制为暂定。',
    },
  },
  shoda: {
    en: {
      name: 'Shoda Family House (Meguruma-cho)',
      text: 'Rice merchants and pawnbrokers. The residence, with a ridge plaque (munafuda) dated Kaei 6 (1853), still survives as the Shoda Memorial Hall. The arrangement of the storehouses and garden at the back follows a kaso-zu (house-divination plan) drawn the year before construction.',
    },
    zh: {
      name: '正田家（目车町）',
      text: '经营粮食买卖兼开当铺的商家。住宅留有嘉永6年（1853年）的上梁题记木牌，作为正田纪念馆留存至今。后方仓房和庭院的布局依据建造前一年的家相图。',
    },
  },
  edoguchi: {
    en: {
      name: 'Edo-guchi (Edo Entrance)',
      text: 'One of the five entrances to the castle town (south end of Yagoe-cho). The turret gate and stone ramparts of the Enpo era had become a roofed gate and wooden palisade by the Kaei era, with a guardhouse and a row house for five gatekeepers to the east. The road turns in a dog-leg.',
    },
    zh: {
      name: '江户口',
      text: '城下町五座城门之一，位于谷越町南端。延宝年间有橹门和石垒，到了嘉永年间改为有顶的门和木栅，东侧设有岗亭和供5名守门人居住的长屋。道路呈直角转折。',
    },
  },
  sanoguchi: {
    en: {
      name: 'Sano-guchi (Sano Entrance)',
      text: 'One of the five entrances to the castle town (north end of Daishuku-cho). The stone ramparts and great gate of the Enpo era had become a wooden palisade and a tile-roofed gate by the Kaei era, with a guardhouse and a row house for five gatekeepers to the east. The road turns at the gate.',
    },
    zh: {
      name: '佐野口',
      text: '城下町五座城门之一，位于台宿町北端。延宝年间有石垒和大门，到了嘉永年间改为木栅和瓦顶门。东侧有岗亭和供5名守门人居住的长屋。道路在门口转弯。',
    },
  },
  otaguchi: {
    en: {
      name: 'Ota-guchi (Ota Entrance)',
      text: 'One of the five entrances to the castle town (west end of Tsukaba-cho). In the Kaei era it had a two-leaf kabukimon (crossbeam gate), with a north-facing guardhouse to the south and a row house for five gatekeepers nearby. Turning left outside led to the road toward Ota.',
    },
    zh: {
      name: '太田口',
      text: '城下町五座城门之一，位于塚场町西端。嘉永年间设双扇冠木门，门柱上横架一根木梁。南侧有朝北的岗亭，附近有供5名守门人居住的长屋。出门左转即是通往太田的道路。',
    },
  },
  koizumiguchi: {
    en: {
      name: 'Koizumi-guchi (Koizumi Entrance)',
      text: 'One of the five entrances to the castle town (south end of Meguruma-cho). In the Kaei era it was a kabukimon gate flanked by wooden palisades, with a guard post and a row house for five gatekeepers to the south. Just outside the gate, the road sloped down to the south.',
    },
    zh: {
      name: '小泉口',
      text: '城下町五座城门之一，位于目车町南端。嘉永年间为冠木门，两侧设木栅。南侧有值勤所和供5名守门人居住的长屋。出了门便是向南的下坡。',
    },
  },
  kaboshiguchi: {
    en: {
      name: 'Kaboshi-guchi (Fujioka-guchi)',
      text: 'One of the five entrances to the castle town (east end of Kaboshi). In the Kaei era it had a kabukimon gate, with only short wooden palisades on both sides and otherwise a bamboo stockade. It is recorded that, unlike the other four, it had no open space before the gate and stood directly on the road.',
    },
    zh: {
      name: '加法师口（藤冈口）',
      text: '城下町五座城门之一，位于加法师东端。嘉永年间为冠木门，门两侧只有一小段木栅，其余为竹栅。据记载，这五座门中，只有它门前没有广场，直接建在路上。',
    },
  },
  kyudenchi: {
    en: {
      name: 'Kyudenchi (Lower Town)',
      text: 'The lower town outside the Edo-guchi gate, along the Nikko Waki-okan road. It was kyudenchi (land granted as a stipend) of the Aoyama and Kodera families, the town inspectors (kendan); the Kaei 1 (1848) map records 39 houses, and the handover register of Koka 3 (1846) records 43.',
    },
    zh: {
      name: '给田地（下町）',
      text: '江户口门外、沿日光辅道的下町。这里是拨给町检断（管理街区政务与治安的官员）青山、小寺两家的地。嘉永元年（1848年）的地图记有39户，弘化3年（1846年）的交接账册记有43户。',
    },
  },
  zendoji: {
    en: {
      name: 'Zendo-ji Temple',
      text: 'A danrin (seminary) temple of the Pure Land (Jodo) sect that stood in front of what is now the east exit of Tatebayashi Station. The sanmon is a vermilion two-story gate rebuilt in Bunsei 9 (1826). The Fudo, Benten and Yakushi halls are supplied from records of the Bunka–Bunsei era and a precinct map of Meiji 28 (1895).',
    },
    zh: {
      name: '善导寺',
      text: '曾位于今馆林站东口前的净土宗寺院，设有僧侣研修机构“檀林”。山门为文政9年（1826年）重建的朱红色楼门。不动堂、弁天堂、药师堂依据文化至文政年间的记录及明治28年（1895年）的寺院平面图补绘。',
    },
  },
  horinji: {
    en: {
      name: 'Horin-ji Temple Main Hall',
      text: 'A Soto Zen temple. The main hall, with a surviving ridge plaque dated Kansei 5 (1793), still stands on this spot. Its size comes from measured drawings, and the roof is returned to its original thatch. The three stone Jizo on the approach and King Enma in the precinct are also still where you see them.',
    },
    zh: {
      name: '法轮寺 本堂',
      text: '曹洞宗寺院。留有宽政5年（1793年）上梁题记木牌的本堂，至今仍矗立在此处。规模依据实测图复原，屋顶恢复为原来的茅草顶。门前的3尊地藏和境内的阎魔大王，如今也仍在原处。',
    },
  },
  obiki: {
    en: {
      name: 'Obiki Inari Shrine',
      text: 'The shrine that guarded the unlucky northeast quarter of Tatebayashi Castle. From just inside the bailey gate you walk to the shrine through a row of red torii and between stone lanterns given by a lord, by retainers and by a stonemason. The vermilion main sanctuary at the back, a three-bay nagare-zukuri of the late 18th century, still stands today.',
    },
    zh: {
      name: '尾曳稻荷社',
      text: '守护馆林城鬼门（东北方）的神社。从郭门内侧起，穿过一列红色鸟居，走过大名、家臣和石匠奉纳的石灯笼之间，便到社殿。后方朱漆的正殿是18世纪后期的三开间流造，至今仍在。',
    },
  },
  nagara: {
    en: {
      name: 'Nagara Shrine of Daikan-cho',
      text: 'A one-bay nagare-zukuri honden of Genroku 9 (1696). The main body is about 1.2 × 1.1 m, with a double cut-stone podium, a tamagaki fence, a chidori gable and a curved eave gable; it faces east.',
    },
    zh: {
      name: '代官町的长良神社',
      text: '元禄9年（1696年）的一开间流造正殿，主体约1.2米×1.1米，设有两层切石基坛和围栏，带千鸟破风与檐部唐破风，朝东而立。',
    },
  },
  atago: {
    en: {
      name: 'Atago Shrine',
      text: 'The guardian shrine of all Tatebayashi. The sanctuary on the round burial mound dates from the mid-18th century and still stands. The neighboring temple, Kozo-ji, administered the shrine, and more than ten cedars several hundred years old are said to have towered here. The layout follows a precinct drawing of Meiji 28 (1895).',
    },
    zh: {
      name: '爱宕神社',
      text: '馆林全城的总镇守。圆坟上的正殿建于18世纪中期，至今尚存。相邻的兴藏寺负责管理本社，相传这里曾耸立着十几棵树龄数百年的古杉。布局依据明治28年（1895年）的境内图。',
    },
  },
  inari_hachiman: {
    en: {
      name: 'Inari and Hachiman Shrines (Sotoku-in)',
      text: 'Shrines enshrining the deities of Obiki Inari and the Hachiman Shrine inside the castle. It was hard for the priests of Sotoku-in, who served both, to go into the castle every morning and evening, so in Kanbun 7 (1667) they set up these shrines in their own precincts. They were merged into Atago Shrine in Meiji 41 (1908).',
    },
    zh: {
      name: '稻荷、八幡两社（惣德院）',
      text: '分祀城内尾曳稻荷和八幡宫的神社。负责管理两社的惣德院，因早晚入城奉事不便，遂于宽文7年（1667年）在自己境内设社。明治41年（1908年）并入爱宕神社。',
    },
  },
  daimyo_inari: {
    en: {
      name: 'Kotobuki Inari (Daimyo-koji)',
      text: 'A combined hall of three shrines invited from Yamagata by Akimoto Yukitomo in Koka 3 (1846) (from the east: Hachiman, Kotobuki Inari, Akiba; no longer extant). The worship hall, three-sided corridor, old cedars and cherry trees are modeled from the drawings in "Obiki no Ato."',
    },
    zh: {
      name: '寿稻荷（大名小路）',
      text: '弘化3年（1846年），秋元志朝从山形分请神灵来此合祀。一座殿内从东向西依次供奉八幡、寿稻荷和秋叶，原殿已不存。拜殿、三面回廊、古杉和樱树依《尾曳之迹》中的图复原。',
    },
  },
  oshoji_bell: {
    en: {
      name: 'Osho-ji Bell Tower (Tatebayashi Castle Bell)',
      text: 'A two-story open bell tower that hangs the Tatebayashi Castle bell (mouth diameter 75 cm, weight 540 kg), cast on the order of Tokugawa Tsunayoshi in Kanbun 13 (1673). This is the surviving form, rebuilt at domain expense after the fire of Kaei 1 (1848).',
    },
    zh: {
      name: '应声寺 钟楼（馆林城钟）',
      text: '这座上下两层贯通的钟楼悬挂着馆林城钟（口径75厘米，重540公斤）。城钟是德川纲吉于宽文13年（1673年）命人铸造的。现存钟楼在嘉永元年（1848年）的火灾后由藩出资重建。',
    },
  },
  taianji: {
    en: {
      name: 'Taian-ji Temple (Takajo-machi)',
      text: 'A Tendai temple opened in Koka 3 (1846), when the Akimoto moved here from Yamagata, to enshrine the memorial tablets of their successive lords. Retainers of samurai rank always came to worship on the lords\' memorial days. The Akimoto map encloses the temple in a cross-shaped line, so the model takes it as a hall with a wing on either side.',
    },
    zh: {
      name: '泰安寺（鹰匠町）',
      text: '弘化3年（1846年）秋元家从山形移封至此时开设、供奉其历代牌位的天台宗寺院。相传每逢藩主忌日，士分以上的家臣必来参拜。秋元图用十字形的线围住此寺，因此模型把它复原为左右带翼的堂宇。',
    },
  },
  renjaku_kannon: {
    en: {
      name: 'Renjaku Child-Rearing Kannon (former market deity site)',
      text: 'A Kannon hall said to stand on the former precinct where the market deity (Gozu Tenno) of the Rokusai-ichi market was enshrined in the Tensho era. It remained after the market deity was divided among three towns and also appears in a handover document of the Koka era. Its shape is an estimate.',
    },
    zh: {
      name: '连雀育儿观音（原市神遗址）',
      text: '相传这座观音堂所在的院落于天正年间祭祀过六斋市的守护神牛头天王。守护神分祀到三个町之后，观音堂依然留存，弘化年间的交接文书也有记载。堂宇形制为推定。',
    },
  },
  tenno_yagoe: {
    en: {
      name: 'Tenno Shrine of Yagoe-cho (Enzo-in)',
      text: 'One of the three Tenno shrines of the towns, divided from the market deity of Renjaku-cho. The priest of Enzo-in administered it, and a portable shrine went out from here at the Tenno Festival on the 7th day of the 6th lunar month. The place and the direction it faces follow the vermilion shrine drawn on the Kaei map.',
    },
    zh: {
      name: '谷越町的天王社（圆藏院）',
      text: '当地三座天王社之一，所祀神灵从连雀町的市集守护神分请而来。由圆藏院住持负责管理，农历六月初七的天王祭从这里抬出神轿。位置和朝向依据嘉永图所绘的朱红色神社。',
    },
  },
  tenno_ashikaga: {
    en: {
      name: 'Tenno Shrine of Ashikaga-cho (Mitsuzo-in)',
      text: 'One of the town\'s three Tenno shrines, dedicated to Gozu Tenno and branched from the market deity of Renjaku-cho. The temple Mitsuzo-in administered it. It was merged into Nagara Shrine around 1910, and today\'s Kotohira Shrine was built on the site. The hall is modeled on the present one.',
    },
    zh: {
      name: '足利町的天王社（密藏院）',
      text: '城下町三天王之一，祭祀从连雀町市神分出的牛头天王，由密藏院负责管理。明治末年并入长良神社，今天的琴平神社就建在其旧址上。社殿的形制参照现在的社殿。',
    },
  },
  tenno_tate: {
    en: {
      name: 'Tenno Shrine of Tatsu-machi (Zaimoku-cho, Hossho-in)',
      text: 'One of the town\'s three Tenno shrines, dedicated to Gozu Tenno and branched from the market deity of Renjaku-cho. It belonged to Tatsu-machi, but its temple, Hossho-in, was in Zaimoku-cho, so the shrine stood in that precinct. The layout follows a road map of Kansei 12 (1800).',
    },
    zh: {
      name: '竖町的天王社（材木町法性院）',
      text: '城下町三天王之一，祭祀从连雀町市神分出的牛头天王。虽属竖町，但负责管理的法性院在材木町，因此神社也在该寺境内。布局依据宽政12年（1800年）的《馆林道见取绘图》。',
    },
  },
  aoume: {
    en: {
      name: 'Aoume Tenmangu Shrine (Hodo-ji)',
      text: 'A Tenjin shrine that styled itself one of the "four shrines of Japan." It was run by the temple Hodo-ji, which enlarged the grounds in Kan\'ei 18 (1641) and opened a main approach onto Yagoe-cho. The approach passes a marker post of Kansei 6 (1794) and a stone torii, crosses a bridge, and runs straight through the votive tablet hall of the same year to the worship hall.',
    },
    zh: {
      name: '青梅天满宫（宝幢寺）',
      text: '这座天神社号称“日本四社”之一，由宝幢寺管理。宽永18年（1641年）扩大神社用地，向谷越町开了大门。参道经过宽政6年（1794年）的标柱和石鸟居，跨过桥，穿过同年建成的绘马殿，通向拜殿。',
    },
  },
  kanayama: {
    en: {
      name: 'Kanayama Shrine (behind Kaji-cho, south side)',
      text: 'The Kaei and Akimoto maps show a pocket-shaped plot entering from the east behind the south side of Kaji-cho, with a shrine and torii; the map in the city history labels it Kanayama Gongen. It was the tutelary shrine of the smiths and was merged into Nagara Shrine in Meiji 43 (1910).',
    },
    zh: {
      name: '金山神社（锻冶町南侧后方）',
      text: '嘉永图和秋元图都在锻冶町南侧后方画出一块从东面进入的袋形空地，并绘有神社和鸟居。市史地图标为金山权现。这是铁匠的守护神社，明治43年（1910年）并入长良神社。',
    },
  },
  royashiki: {
    en: {
      name: 'Prison Compound (Saya-cho)',
      text: 'A prison compound of 4,128 tsubo behind the west side of Saya-cho. The jail on the Kaei map, one building divided into three (east jail, west jail and agariya, a cell for prisoners of rank), is enclosed with a bamboo stockade, and the jailers\' buildings are placed to the left and right outside the gate. The forms are provisional.',
    },
    zh: {
      name: '监牢（鞘町）',
      text: '鞘町西侧后方的监牢，占地4128坪（约1.36万平方米）。模型按嘉永年间的地图，将分为东牢、西牢、扬屋三处的一栋牢房围以竹栅，门外两侧布置看守用房。建筑形制为暂定。',
    },
  },
  daijingu: {
    en: {
      name: 'Daijingu Shrine (Shin-konya-cho)',
      text: 'The guardian shrine of Shin-konya-cho, dedicated to the deities of Ise. The thatched sanctuary and worship hall and the tiled offering hall between them were rebuilt in Bunsei 11 (1828). It is placed on the lot the Kaei map marks as owned by the neighborhood; the present shrine is just to the east.',
    },
    zh: {
      name: '太神宫（新绀屋町）',
      text: '新绀屋町的守护神社，祭祀伊势的神明。文政11年（1828年）重建的茅草顶正殿、拜殿与瓦顶币殿前后排列。位置推定为嘉永图上标注“町内持”的地块，现在的神社就在东侧不远处。',
    },
  },
  jishoin_yakushi: {
    en: {
      name: 'Jisho-in Yakushi-do & Niomon Gate (Saya-cho)',
      text: 'The Kaei 1 (1848) site of the Yakushi Hall and Niomon Gate, which later moved to Kansho-ji. The gate follows the one surviving at Kansho-ji (a vermilion gate with a bay for a Nio guardian on each side); the votive tablets (ema) show the hiragana "me" (eye) and pictures of eyes. The layout and details are estimates.',
    },
    zh: {
      name: '自性院 药师堂与仁王门（鞘町）',
      text: '这里是药师堂和仁王门在嘉永元年（1848年）的位置，两者后来迁至观性寺。门按观性寺现存的样貌复原，朱红色门的两侧各设一间安放仁王像。绘马绘有日语假名“め”和眼睛图案。布局和细节为推定。',
    },
  },
  akimoto_shusse: {
    en: {
      name: 'Akimoto Shrine (Shusse Inari; on the Sannomaru Rampart)',
      text: 'Akimoto Shrine (Shusse Inari), which stood on the earthen rampart at the west end of the Sannomaru. Because it was moved in or after Meiji 4 (1871) to the former site of Taian-ji in Takajo-machi and became Tonai Inari, it is placed on the rampart for Kaei 1 (1848) by estimation.',
    },
    zh: {
      name: '秋元社（出世稻荷，三之丸土垒上）',
      text: '秋元社（出世稻荷）曾位于三之丸西端的土垒上。明治4年（1871年）或其后，神社迁至鹰匠町泰安寺旧址，改称瓜内稻荷。因此模型将嘉永元年（1848年）的神社推定布置在土垒上。',
    },
  },
  seiryu: {
    en: {
      name: 'Seiryu Gongen Shrine and Well (Sakana-cho)',
      text: 'A shrine and well in the precincts of Fukuju-in. In Enpo 4 (1676) water is said to have shot more than three meters out of the well, and Seiryu Gongen was enshrined here. Keishoin, mother of the shogun Tsunayoshi, was a devotee, and the shrine received land worth 10 koku. The well is where it still stands today.',
    },
    zh: {
      name: '清龙权现与青龙之井（肴町）',
      text: '福寿院境内的神社和水井。相传延宝4年（1676年）井水喷涌一丈多高，于是在此祭祀清龙权现。将军纲吉的生母桂昌院笃信此神，神社获赐10石朱印地。水井位于现存水井的位置。',
    },
  },
  yoake_inari: {
    en: {
      name: 'Yoake Inari Shrine (Kaboshi)',
      text: 'An Inari shrine said to stand where the tail of the fox that traced the castle layout faded away at daybreak. It is in the lot marked "Inari" on the Akimoto map. It is placed facing east like the present shrine; the form of the shrine and the torii are provisional.',
    },
    zh: {
      name: '夜明稻荷（加法师）',
      text: '相传狐狸拖尾指点筑城布局，天亮时尾巴消失，人们便在它消失的地方供奉稻荷神。模型置于秋元图标有“イナリ”的地块，与现存神社一样朝东，社殿形制和鸟居为暂定。',
    },
  },
  meguruma_inari: {
    en: {
      name: 'Inari Shrine of Meguruma-cho',
      text: 'The Inari shrine of Meguruma-cho. The Kaei map draws a tiny shrine on the lane north of the gatekeepers\' lot at Koizumi-guchi. It was merged into Nagara Shrine in Meiji 43 (1910). The form and orientation of the small shrine are provisional.',
    },
    zh: {
      name: '目车町的稻荷社',
      text: '目车町的稻荷社。嘉永图在小泉口守门人住地北侧的小巷里画有一座小社。明治43年（1910年）并入长良神社。小祠的形制和朝向为暂定。',
    },
  },
  sanjin: {
    en: {
      name: 'Sanjin Shrine (Kobiki-cho)',
      text: 'A shrine in the narrow lot behind the east side of Kobiki-cho, which the Kaei map marks with the characters for "mountain deity." The book "Tatebayashi no Shaji" (Shrines and Temples of Tatebayashi) reads its name as Sanjin-sha. The position and form of the shrine building and torii are provisional.',
    },
    zh: {
      name: '山神社（木挽町）',
      text: '嘉永图在木挽町东侧后方的狭长地块内标有“山神”。《馆林的社寺》称其为山神社（日语读作“Sanjin”）。社殿和鸟居的位置与形制为暂定。',
    },
  },
  yokomachi_inari: {
    en: {
      name: 'Inari Shrine of Yoko-machi (Ichigyo-in)',
      text: 'The Inari shrine of Yoko-machi (now Hon-cho). Its sanctuary, from around 1800, still stands on this spot, facing west, and the Kaei map draws a shrine here too. It was administered by Ichigyo-in, the temple just to the north.',
    },
    zh: {
      name: '横町的稻荷社（一行院）',
      text: '横町（今本町）的稻荷神社。18世纪末至19世纪初的正殿至今仍朝西矗立在原处，嘉永图上也在这里画有神社。由北邻的一行院负责管理。',
    },
  },
  nagara_daishuku: {
    en: {
      name: 'Nagara Shrine of Daishuku-cho (Fudo-in)',
      text: 'The guardian shrine of Daishuku-cho. In Genroku 9 (1696) the old sanctuary of the Nagara Shrine in Daikan-cho was handed down and moved into the precincts of Fudo-in. That mid-17th-century sanctuary still stands on this spot.',
    },
    zh: {
      name: '台宿町的长良神社（不动院）',
      text: '台宿町的守护神社。元禄9年（1696年），将代官町长良神社的旧社殿让与此地，移入不动院境内。17世纪中期的正殿至今仍在原处。',
    },
  },
  kumano: {
    en: {
      name: 'Kumano Shrine (Enmei-in, Daishuku-cho)',
      text: 'A shrine in the precincts of Enmei-in. In Genroku 8 (1695) a priest was told in a dream to dig in the southeast corner; three unglazed jars came out, and the shrine was founded to honor them. The sanctuary, from the end of the 17th century, still stands on this spot, facing west.',
    },
    zh: {
      name: '熊野神社（延命院，台宿町）',
      text: '延命院境内的神社。相传元禄8年（1695年），住僧受梦中启示在境内东南角挖掘，挖出3只素烧陶瓮，遂在此祭祀。17世纪末的正殿至今仍朝西矗立在原处。',
    },
  },
  hosenji_kannon: {
    en: {
      name: 'Hosen-ji Kannon-do (Tsukaba-cho)',
      text: 'The only hall of the temple to survive the fire of Bunka 8 (1811). It is thought to date from around the end of the 18th century, and it still stands on the same spot. In the cemetery are the graves of descendants of the elder brother of Sakakibara Yasumasa. The tale of the temple\'s golden turtle is under "Legends" in the Highlights.',
    },
    zh: {
      name: '法泉寺 观音堂（塚场町）',
      text: '文化8年（1811年）的火灾中，寺内唯一幸存的堂宇。据推测建于18世纪末前后，至今仍在原处。墓地里有榊原康政之兄的后代的墓。寺宝金龟的故事见“看点”中的“传说”。',
    },
  },
  nogi: {
    en: {
      name: 'Nogi Shrine (Hon-konya-cho)',
      text: 'The guardian shrine of Hon-konya-cho, said to have been founded in the Kanbun era (1661-73) and cared for by the neighboring temple Toko-ji. It was merged into Nagara Shrine around 1910 and later returned to its original place. It is modeled on the three small shrines that stand there today.',
    },
    zh: {
      name: '野木神社（本绀屋町）',
      text: '本绀屋町的守护神社。相传创建于宽文年间（1661～73年），由相邻的东光寺看护。明治末年并入长良神社，后来又回到原址。形制参照现存的三座小祠。',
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
      text: 'A small shrine where people gave up tea and offered tea bowls to be cured of colds. It is said to have stood by the moat outside the Ote-mon gate; it moved to the west side of the Kata-machi street in the Meiji era and was relocated to the Municipal Second Museum in 2026. Its position is an estimate.',
    },
    zh: {
      name: '茶婆婆',
      text: '人们为了祈求感冒痊愈而戒茶，并在这座小祠供奉茶碗。相传小祠原在大手门外的护城河边，明治时期移到片町街道西侧，2026年迁建至市立第二资料馆。模型中的位置为推定。',
    },
  },
  yoi: {
    en: {
      name: 'Yoi Inari Shrine',
      text: 'An Inari shrine said to mark the spot where a fox began laying out the lines of Tatebayashi Castle with its trailing tail. The map of Kaei 1 (1848) draws a small shrine on the earthen rampart east of the Edo-guchi. The shape of the shrine, the stone steps and the torii are provisional. It is placed facing east like the present shrine.',
    },
    zh: {
      name: '宵稻荷',
      text: '相传狐狸在这里开始拖着尾巴，指点馆林城的布局。嘉永元年（1848年）的地图在江户口东侧的土垒上画有一座小神社。模型与现存神社同样朝东，社殿形制、石阶和鸟居均为暂定。',
    },
  },
  // ---- 伝説（組「伝説」。英語・中国語は、題・筋・「演出」の注記。伝説は伝説として訳し、史実のようには書かない）----
  legend_kame: {
    en: {
      name: 'The Golden Turtle of Hosen-ji',
      text: 'The golden turtle, a treasure of Hosen-ji, gave signs of good events to come and was the origin of the temple\'s mountain name, "Zuikizan." In a year of great floods it slipped out of the temple while people were out guarding against the water, and was never seen again. About 200 years later a shining turtle was found in a distant marsh, but when it was pulled up, it is said, it had turned into a stone turtle that did not shine.',
    },
    zh: {
      name: '法泉寺的黄金龟',
      text: '法泉寺的寺宝金龟能预示喜事，寺院的山号“瑞龟山”便由此而来。相传有一年发大水，大家外出防汛，金龟趁机离开寺院，下落不明。约200年后，人们在远处的一处沼地发现了一只发光的龟，捞起来却发现它变成了不再发光的石龟。',
    },
  },
  legend_ryunoi: {
    en: {
      name: 'The Dragon Well of Zendo-ji',
      text: 'A noble woman came every day to the sermons held for the dedication of Zendo-ji. On the last day she revealed herself as the wife of the dragon god of Jonuma and showed her dragon form; when the abbot stroked its brow with prayer beads she became a woman again, and was allowed to enter the well before the main hall to guard the temple. The well has been kept shut ever since and is called the "Dragon Well."',
    },
    zh: {
      name: '善导寺的龙井',
      text: '善导寺举行落成说法会时，每天都有一位气度高贵的女子前来。法会最后一天，她坦言自己是城沼龙神之妻，随即现出龙形。高僧用念珠抚过龙的额头，她便恢复女子模样，获准进入本堂前的水井守护寺院。从此，水井被牢牢封住，称为“龙井”。',
    },
  },
  legend_seiryu: {
    en: {
      name: 'The Well of Seiryu-sama',
      text: 'In the spring of Enpo 4 (1676), water spouted more than 3 m high from a well at Fukuju-in (Sakana-cho) and flooded the nearby townhouses. When it was led off to the castle moat through a channel it subsided, and the deity Seiryu Gongen is said to have been shining at the bottom of the well in the form of a court lady in twelve-layered robes. Word reached Tsunayoshi and others, and a shrine was rebuilt beside the well.',
    },
    zh: {
      name: '清龙神的水井',
      text: '延宝4年（1676年）春，福寿院（肴町）的井里喷出三米多高的水，淹了附近的民居。水经水道引入城壕后，喷涌平息。据说井底有清龙权现发光，显作身穿十二单礼服（层叠长袍）的宫廷女官。消息传到纲吉等人耳中，井旁重建了神社。',
    },
  },
  legend_obiki: {
    en: {
      name: 'The Fox that Trailed Its Tail: Yoake Inari',
      text: 'Akai Terumitsu saved a young fox, and in thanks an old fox appeared, lighting the way with a torch and trailing a big white tail to show how the castle should be laid out. As dawn broke the fox ran in here (Yoake Inari) and vanished, and this shrine is said to have been enshrined where the tail faded. Where the tail began is Hatsubiki Inari (Yoi Inari).',
    },
    zh: {
      name: '狐狸拖尾·夜明稻荷',
      text: '为答谢赤井照光救了小狐狸，一只老狐狸举起火把照路，拖着白色的大尾巴指点筑城布局。天色将明时，狐狸跑进这里（夜明稻荷）后消失。相传人们就在尾巴消失的地方供奉稻荷神。它开始拖尾的地方是初曳稻荷（宵稻荷）。',
    },
  },
  legend_yoi: {
    en: {
      name: 'The Fox that Trailed Its Tail: Yoi Inari',
      text: 'Akai Terumitsu saved a young fox, and in thanks an old fox appeared, lighting the way with a torch and trailing a big white tail to show how the castle should be laid out. The place where it began to trail its tail is said to be this Yoi Inari (Hatsubiki Inari), and the fox dashes out from here into the night. Where the tail faded is Yoake Inari.',
    },
    zh: {
      name: '狐狸拖尾·宵稻荷',
      text: '为答谢赤井照光救了小狐狸，一只老狐狸现身，举起火把照路，拖着白色的大尾巴指点筑城布局。相传它开始拖尾的地方就是宵稻荷（初曳稻荷），狐狸从这里奔入夜色。尾巴消失的地方是夜明稻荷。',
    },
  },
  legend_kumano: {
    en: {
      name: 'The Jars of Kumano Shrine',
      text: 'In late spring of Genroku 8 (1695), the resident priest of Enmei-in (Daishuku-cho) dreamed that "something blessed lies buried in the southeast of the precincts." The next morning he dug with the temple\'s lay stewards and three old unglazed jars came out, so, it is said, a shrine was built and they were enshrined together with Kumano Shrine. The temple fell into decline, and Kumano Shrine remained.',
    },
    zh: {
      name: '熊野神社的陶瓮',
      text: '元禄8年（1695年）暮春，延命院（台宿町）的住僧梦见院内东南埋着一件吉祥之物。据说次日清晨，他和寺里的管事一起挖掘，挖出三只旧素陶瓮，便建了一座神社，与熊野神一同祭祀。后来寺院废弃，熊野神社留存下来。',
    },
  },
  legend_aoume: {
    en: {
      name: 'The Thrown Plum of Aoume Tenjin',
      text: 'Leaving Kyoto for exile, Sugawara no Michizane is said to have composed a poem on the plum tree in his garden and thrown plums spiked on toothpicks in the four directions. The one that flew east is said to have taken root at Tatebayashi in Kozuke Province and become Aoume Tenjin. The shrine moved to its present site in Bunroku 4 (1595), when the castle was enlarged, and a marker post inscribed "Nihon Shisha" (Four Shrines of Japan) stands in its precincts.',
    },
    zh: {
      name: '青梅天神的投梅',
      text: '相传菅原道真遭贬离开京都时，写诗咏叹庭院里的梅树，把刺在牙签上的梅子抛向四方。据说飞往东方的那颗梅子在上野国馆林扎根，成为青梅天神的由来。文禄4年（1595年），神社因城郭扩建迁至现址，境内立着刻有“日本四社”的标柱。',
    },
  },
  legend_atago: {
    en: {
      name: 'The Fire-Breathing Sacred Tree of Atago',
      text: 'In the first month of Meiji 4 (1871), merchants talked the priest of Atago Shrine, run down after the abolition of the Shugendo order, into selling its old cedar. When a sawyer set his saw to it, a strong wind rose and the treetop spat fire, burning the priest\'s house to the ground. The fire in the treetop was put out by joining ladders together, and it is said that well-wishers later put up the money to buy the tree back.',
    },
    zh: {
      name: '爱宕会喷火的神木',
      text: '明治4年（1871年）农历正月，修验宗被废后，爱宕神社荒废。商人哄得神主答应卖掉神社的古杉。锯木匠刚把锯子抵上树，便刮起大风，树梢喷出火焰，神主的住宅被烧得一干二净。相传人们把梯子接起来，扑灭了树梢上的火。后来有人凑钱买回了古杉。',
    },
  },
  legend_mujina: {
    en: {
      name: 'The Name Written by the Mujina',
      text: 'At the end of the Tensho era, a strange monk came every night to the ten-day nenbutsu held by Abbot Kakua of Osho-ji and prayed to the main image. He gave his name as Shukaku of Morin-ji, and on the morning of the 26th day of the 2nd lunar month of the next year he revealed that he was a mujina (badger) thousands of years old and, it is said, wrote the six-character name "Namu Amida Butsu" at the bidding of the main image. That writing is said to remain at the temple.',
    },
    zh: {
      name: '貉写下的佛号',
      text: '天正末年，应声寺觉阿上人举行十日念佛法会。每晚都有一位模样奇异的僧人来向本尊祈祷。此人自称是茂林寺的守鹤。据说次年农历二月二十六日清晨，他坦言自己是活了数千年的貉，并奉本尊启示写下六字佛号“南无阿弥陀佛”。相传这幅佛号仍留存在寺里。',
    },
  },
  legend_katahaashi: {
    en: {
      name: 'The One-Sided Reeds',
      text: 'In Tensho 18 (1590), on the day the forces of Ishida Mitsunari and others attacked Tatebayashi Castle, a band of swordsmen came out of the castle with drawn blades, fought at the moat and was wiped out by evening. The next morning not a single body was to be found, and every reed in the moat had leaves on one side only; the attackers are said to have asked one another, "Was it the reeds we fought yesterday?" The reeds of that moat are said to have been one-sided every year.',
    },
    zh: {
      name: '只在一侧长叶的芦苇',
      text: '天正18年（1590年），石田三成等人攻打馆林城。城里一队拔刀的士兵出城，在护城河迎战，傍晚全军覆没。次日清晨，不见一具尸体，河里的芦苇却全都只在一侧长叶。据说攻城的人议论道：“昨天同我们交战的莫非是芦苇？”相传那条护城河里的芦苇年年如此。',
    },
  },
  legend_tsutsuji: {
    en: {
      name: 'The Origin of Tsutsujigaoka',
      text: 'Lady Otsuji, a concubine of the castle lord, went boating on Jonuma with her ladies-in-waiting, and the boat stopped dead in the middle of the marsh. Thinking that someone aboard had caught the dragon god\'s eye, each threw a belonging into the water to learn his will; only Lady Otsuji\'s was drawn to the bottom, and she threw herself in. The lord is said to have planted the azaleas she loved on the south shore of the marsh. Another legend says that, unable to bear the jealousy of the lord\'s wife, she drowned herself together with her maid.',
    },
    zh: {
      name: '杜鹃冈的由来',
      text: '城主的侧室阿辻带侍女在城沼泛舟，船到了水面中央就不动了。众人以为龙神看中了船上某个人，便各自把随身物品投入水中，求问神意。只有阿辻的物品被拖到水底，阿辻便投水。据说城主在城沼南岸种下了她喜爱的杜鹃花。另有一说，她因不堪正室的嫉妒，与侍女一同投水。',
    },
  },
  legend_tobu: {
    en: {
      name: 'The Doctor Who Tried to Fly',
      text: 'Nagasawa Rigen, a physician of the domain, held that there was no reason a person could not fly. He took a sparrow, worked out its weight and its feathers, made wings in the same proportion and leapt from the top of a board fence some six feet high. He fell and was hurt, and everyone laughed that he was too fond of strange things. When airplanes appeared, Okanoya Shigezane wrote, people at last admired his foresight.',
    },
    zh: {
      name: '想要飞上天的医生',
      text: '藩医长泽理玄认为，人没有理由不能飞上天。他量了麻雀的体重和羽毛，按同样的比例做成翅膀，从约六尺高的木板墙上纵身跃出。结果他摔下来受了伤，大家笑他太爱猎奇。冈谷繁实写道，后来飞机问世，人们才佩服他的卓见。',
    },
  },
  legend_shuto: {
    en: {
      name: 'Nagasawa Rigen’s Vaccinations',
      text: 'Around Kaei 4 (1851) the domain physician Nagasawa Rigen began vaccinating against smallpox in Tatebayashi. People were afraid and none would come, so he waylaid children on the road to vaccinate them, and angry parents chased him. The senior official Okanoya Samanosuke set an example with his own children, and in time people brought theirs willingly. Later Rigen built a vaccination house at Kanayama. When a visitor lamented that it turned its back on the splendid view, he laughed that a view has nothing to do with vaccination. The red pinwheels are a toy also seen in prints made to ward off smallpox.',
    },
    zh: {
      name: '长泽理玄的种痘',
      text: '嘉永4年（1851年）前后，藩医长泽理玄开始在馆林推行预防天花的种痘。人们心存恐惧，无人响应，他便在路上拦住孩子接种，结果被愤怒的父母追赶。中老冈谷瑳磨介让自己的孩子率先接种作为示范，后来人们都主动带孩子前来。理玄日后在金山建了种痘所，有人惋惜房屋背对绝景，他笑着说，景色与种痘毫不相干。孩子们手里的红色风车，是当时防痘版画中也画过的玩具。',
    },
  },
  legend_ocha: {
    en: {
      name: 'The Tea Grandmother: Prayers for a Cough',
      text: 'A small shrine to the deity Atago, revered as a god of colds (coughs). A person with a cold gives up tea and prays to recover, and on recovering offers a tea bowl. It originally stood beside the moat near the Ote-mon gate; it moved to the west side of the Kata-machi street in the Meiji era and to the Municipal Second Museum in 2026. People are said to have once come to pray even from the Saitama side, across the Tone River.',
    },
    zh: {
      name: '茶婆婆：祈求止咳',
      text: '这座小祠祭祀爱宕神，人们把它奉为掌管感冒和咳嗽的神。患感冒的人戒茶祈求痊愈，病好后献上茶碗。小祠原在大手门附近的护城河边，明治时期移到片町街道西侧，2026年迁建至市立第二资料馆。据说从前还有人从埼玉方向渡过利根川前来参拜。',
    },
  },
  legend_kane: {
    en: {
      name: 'The Bell of Osho-ji',
      text: 'A bell that the castle lord Tokugawa Tsunayoshi had cast in Kanbun 13 (1673) to tell the time to the castle and the castle town (75 cm across the mouth, about 540 kg). Later its inscription was effaced and it was granted to Osho-ji; the temple also looked after the castle\'s time drum. It is still preserved today as a cultural property.',
    },
    zh: {
      name: '应声寺之钟',
      text: '宽文13年（1673年），城主德川纲吉命人铸造了这口钟，用来向城内和城下町报时（口径75厘米，重约540公斤）。后来，钟上的铭文被磨去，钟赐给了应声寺。寺院当时也负责照管城中报时的大鼓。这口钟作为文化遗产保存至今。',
    },
  },
  legend_tenno: {
    en: {
      name: 'The Tenno Festival of the Three Towns of the Castle Town',
      text: 'At the Tenno Festival on the 7th day of the 6th lunar month, the portable shrines of the three Tenno shrines of Tatsu-machi, Yagoe-cho and Ashikaga-cho went round the town and met at Kata-machi, formed a procession, passed through the Ote-mon and Sengan-mon gates and paid their respects to the castle lord or the castle keeper inside the castle. Each town made decorations and pulled around floats (yatai) on which plays were staged; the yatai of Meguruma-cho has a box inscription of Koka 2 (1845) and that of Tsukaba-cho one of Tenpo 11 (1840). The makeup of the procession is from a record of Meiji 2 (1869).',
    },
    zh: {
      name: '城下町三町的天王祭',
      text: '农历六月初七的天王祭上，竖町、谷越町、足利町三座天王社的神轿巡游街市，在片町会合列队，经大手门和千贯门入城，向城主或城代（代管城务者）行礼。各町制作饰物，还拉着可演戏的节庆花车（当地称“屋台”）巡游。目车町和塚场町的花车留有收纳箱上的题记，分别署弘化2年（1845年）和天保11年（1840年）。队列构成依据明治2年（1869年）的记录。',
    },
  },
  legend_shishi: {
    en: {
      name: 'The Lion-Head Procession: Soto-kaboshi',
      text: 'Of the retainers\' Tenno shrines moved from Yamagata in Koka 3 (1846), the Tenno Shrine of Soto-kaboshi held its festival jointly with Soto-bangi on the 15th day of the 6th lunar month. A long cloth was attached behind a carved wooden lion head, many young men got under it, and it wound like a centipede from the retainers\' quarters to the town. The lion head is now preserved at Obiki Inari Shrine.',
    },
    zh: {
      name: '狮子头巡游·外加法师',
      text: '弘化3年（1846年），藩士的天王社从山形迁来。外加法师天王社于农历六月十五与外伴木合办祭礼。木雕狮子头后连着长长的布幕，众多年轻人罩在幕下，从武家居住区一路巡游到街市，形似蜈蚣。狮子头如今保存在尾曳稻荷神社。',
    },
  },
  legend_shishi2: {
    en: {
      name: 'The Lion-Head Procession: Soto-bangi',
      text: 'The lion head of the Tenno Shrine of Soto-bangi is said to be a work of Hidari Jingoro dedicated by Akimoto Yukitomo from Yamagata; it was ferocious and was said not to be calmed unless it sucked human blood. At the festival on the 15th day of the 6th lunar month it went round from the retainers\' quarters to the town with young men under its cloth, and is said to have at times forced its way into houses and run wild. The lion head is now preserved at Obiki Inari Shrine.',
    },
    zh: {
      name: '狮子头巡游·外伴木',
      text: '相传外伴木天王社的狮子头出自左甚五郎之手，由秋元志朝从山形带来奉献。据说这狮子凶猛，非吸人血不能平息。农历六月十五的祭礼上，狮子头和罩着长布幕的年轻人一道，从武家居住区巡游到街市。据说有时还会闯进人家撒野。狮子头如今保存在尾曳稻荷神社。',
    },
  },
  legend_ichigami: {
    en: {
      name: 'The Market Deity and the Child-Rearing Kannon of Renjaku-cho',
      text: 'Records say that Yogobei of Renjaku-cho pawned the market deity in Genbun 2 (1737; by another account Horeki 7, 1757), borrowing 12 ryo from 12 townsmen, and, unable to repay, was driven to the point of leaving the town. He then put it to them that "the market deity will end up outside the town," had the debt written off and got the deity back. The Kannon hall remained as the Renjaku Child-Rearing Kannon.',
    },
    zh: {
      name: '连雀町的市神与育儿观音',
      text: '据记载，连雀町的与五兵卫在元文2年（1737年）以市集守护神作抵押，向街坊12人借了12两（日本旧币），一说此事发生于宝历7年（1757年）。他还不起钱，几乎被逼得离开连雀町。他提出“市集守护神也会离开这个街区”，于是让债主免了债，取回守护神。观音堂以连雀育儿观音之名留存下来。',
    },
  },
};

const n = (en, zh) => ({ en, zh });

export const PLACE_NAMES_I18N = {
  // 城と曲輪
  '館林城': n('Tatebayashi Castle', '馆林城'),
  '館林城下町': n('Tatebayashi Castle Town', '馆林城下町'),
  '城沼': n('Jonuma Marsh', '城沼'),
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
  '追手門': n('Ote-mon (Main Front Gate)', '追手门'),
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
  '下戸張口門': n('Shimotobari-guchi-mon Gate', '下户张口门'),
  '加法師門': n('Kaboshi-mon Gate', '加法师门'),
  '伴木門': n('Bangi-mon Gate', '伴木门'),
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
  '会所': n('Kaisho (Domain Office)', '会所（集会处）'),
  '学問所': n('Domain School', '学问所'),
  '洋学所': n('School of Western Learning', '洋学所'),
  '稽古所': n('Training Hall', '练习所'),
  '大番所': n('Great Guardhouse', '大番所（大型岗亭）'),
  '番所': n('Guardhouse', '番所（岗亭）'),
  '足軽番所': n('Foot-Soldiers\' Guardhouse', '足轻番所（步卒岗亭）'),
  '御蔵役所': n('Storehouse Office', '御藏役所（库房管理处）'),
  '御厩': n('Domain Stables', '御马厩'),
  '馬場': n('Riding Ground', '马场'),
  '馬見所': n('Horse-Viewing Stand', '马见所'),
  '長屋': n('Nagaya Row House', '长屋（连排住宅）'),
  '家中屋敷': n('Retainers\' Residences', '家臣宅邸'),
  // 武家の町の通り
  '大名小路': n('Daimyo-koji Street', '大名小路'),
  '廣小路': n('Hirokoji (Broad Street)', '广小路'),
  '鷹匠町': n('Takajo-machi', '鹰匠町'),
  '内伴木': n('Uchi-bangi', '内伴木'),
  '外伴木': n('Soto-bangi', '外伴木'),
  '裏宿': n('Urajuku', '里宿'),
  '代官町': n('Daikan-cho', '代官町'),
  // 町
  '谷越町': n('Yagoe-cho', '谷越町'),
  '足利町': n('Ashikaga-cho', '足利町'),
  '台宿町': n('Daishuku-cho', '台宿町'),
  '連雀町': n('Renjaku-cho', '连雀町'),
  '竪町': n('Tatsu-machi', '竖町'),
  '材木町': n('Zaimoku-cho', '材木町'),
  '鍛冶町': n('Kaji-cho', '锻冶町'),
  '本紺屋町': n('Hon-konya-cho', '本绀屋町'),
  '新紺屋町': n('Shin-konya-cho', '新绀屋町'),
  '紺屋町': n('Konya-cho', '绀屋町'),
  '片町': n('Kata-machi', '片町'),
  '並木町': n('Namiki-cho', '并木町'),
  '塚場町': n('Tsukaba-cho', '塚场町'),
  '大工町': n('Daiku-cho', '大工町'),
  '肴町': n('Sakana-cho', '肴町'),
  '横町': n('Yoko-machi', '横町'),
  '鞘町': n('Saya-cho', '鞘町'),
  '木挽町': n('Kobiki-cho', '木挽町'),
  '目車町': n('Meguruma-cho', '目车町'),
  '加法師': n('Kaboshi', '加法师'),
  '内加法師': n('Uchi-kaboshi', '内加法师'),
  '外加法師': n('Soto-kaboshi', '外加法师'),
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
  '問屋の家': n('Toiya (Post-Station Agent\'s House)', '批发商家'),
  '町検断の家': n('Town Inspector\'s House', '町检断宅（街区政务与治安）'),
  '町年寄の家': n('Town Elder\'s House', '町年寄宅（街区管理职）'),
  '町名主の家': n('Town Headman\'s House', '町名主宅（街区基层负责人）'),
  '木戸守': n('Gatekeeper', '守门人'),
  '木戸守長屋': n('Gatekeepers\' Row House', '守门人长屋'),
  '牢屋敷': n('Prison Compound', '监牢'),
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
const town = (count, en, zh) => n(
  `In Kaei 1 (1848) there were ${count} houses. ${en}`,
  `嘉永元年（1848年）有${count}户。${zh}`,
);

export const PLACE_NOTE_I18N = {
  谷越町: town(60, 'A merchant town north of the Edo-guchi gate and one of the venues of the Rokusai-ichi market. A horse-trading yard stood at its south end, inside the outer moat.', '这里是江户口门北面的商人街区，也是六斋市的会场之一。南端外护城河内侧曾有马匹交易场。'),
  足利町: town(73, 'Along the Nikko Waki-okan road north of Otsuji. It had the honjin and one of the venues of the Rokusai-ichi market.', '这里位于大辻以北，沿日光辅道而建，既有本阵（公用驿宿），也是六斋市的会场之一。'),
  台宿町: town(90, 'The Sano-guchi gate stood at its north end, and a late-Edo dining teahouse stood beside the Koyanagi-no-Shimizu spring at its south end.', '北端有佐野口门。幕末时，南端的小柳之清水池畔有一家供应饭菜的茶馆。'),
  連雀町: town(45, 'The place where the Rokusai-ichi market was revived in Tensho 13 (1585). Peddlers carried goods on renjaku back-frames and set up stalls by the roadside, and the market deity (now the Renjaku Child-Rearing Kannon) was enshrined here.', '天正13年（1585年），六斋市在这里恢复。商贩以连尺（背负货物的木架）背货，沿路摆摊，并供奉市集守护神（今为连雀育儿观音）。'),
  竪町: town(54, 'The main street west of Otsuji and one of the venues of the Rokusai-ichi market. The Arai family, cotton wholesalers, sake brewers and town elders, lived here.', '这里是大辻以西的主街，也是六斋市的会场之一。经营棉布批发和酿酒、担任町年寄（街区管理职）的荒井家住在这里。'),
  材木町: town(49, 'A town said to have been home to timber wholesalers and lumber merchants. A record of around Enpo 9 (1681) lists four sawyers.', '相传这里住有木材批发商和零售商。延宝9年（1681年）前后的记录载有4名锯木匠。'),
  鍛冶町: town(28, 'The "Senki no Shidai Oboegaki" lists 11 blacksmiths among 29 houses. Kanayama Shrine stood behind its south side and Izumiya midway along it.', '《先规之次第觉书》记载，29户中有11名铁匠。街区南侧后方有金山神社，中段有和泉屋。'),
  本紺屋町: town(55, 'Quarter of dyers, with Marukiya sake brewery on the south side and tutelary Nogi Shrine.', '染匠聚居之町，南侧有丸木屋酿酒坊，并有镇守野木神社。'),
  新紺屋町: town(50, 'Western extension of the dyers\' quarter, with its tutelary Shinmei-gu (today\'s Daijingu Shrine).', '自本绀屋町向西延伸的染坊之町，祀有镇守神明宫（今太神宫）。'),
  片町: town(21, 'A one-sided town along the moat outside the Ote-mon gate. Midway along it stood the toiya (post-station agent Taroji) on a duty-exempt lot and the house of the headman, the Usui family.', '这里沿大手门外的护城河而建，只在街道一侧有房屋。街道中段有太郎次的免役批发商铺和担任名主（街区基层负责人）的臼井家。'),
  並木町: town(30, 'The street leading to the Ote-mon gate. It had the Miyasugi family (town elders), the tradition of the confectioner Mimasuya and, at its southeast end, Namiki Inari (Daruma Inari).', '这条街通往大手门，住有担任町年寄（街区管理职）的宫杉家，并流传着三桝屋点心铺的故事。东南角有并木稻荷（达摩稻荷）。'),
  塚場町: town(109, 'The largest town in the castle town. It leads to the Ota-guchi gate and is lined with Sotoku-in, Hosen-ji, Joko-ji and Jisho-in.', '这里是城下町最大的街区，通往太田口门，沿街有惣德院、法泉寺、常光寺和自性院。'),
  大工町: town(18, 'The "Senki no Shidai Oboegaki" records 17 of 18 houses as carpenters\'. In Koka 3 (1846) there were 16 carpenters in the whole castle town.', '《先规之次第觉书》记载，18户中有17户做木工。弘化3年（1846年），整个城下町共有16名木匠。'),
  肴町: town(24, 'A back street of Yagoe-cho where fish merchants lived. A record of Tenpo 7 (1836) notes that Minatoya Kichizo delivered fish.', '这里是谷越町的后街，住着鱼商。据天保7年（1836年）的记录，凑屋吉藏曾供应鱼货。'),
  横町: town(24, 'A back street west of Honcho-dori (Tsukaba-yoko-machi and Shin-yoko-machi). Renamed Koku-cho in Meiji 7 (1874) (rice dealers in the Edo period are unconfirmed).', '这里是本町街道西侧的后街，又称塚场横町或新横町。明治7年（1874年）改称石町。江户时期是否有米铺尚未确认。'),
  鞘町: town(34, 'Quarter of scabbard makers, polishers, metal-fittings makers, and hilt wrappers, with the prison compound to its west.', '这里住着制作刀鞘、磨刀、制作刀上金属配件和缠裹刀柄等的工匠。街区西侧后方曾有监牢。'),
  木挽町: town(22, 'A town of sawyers, who sawed logs into boards and square timbers. There were two sawyers in the whole castle town in Koka 3 (1846), and Atago Shrine stands at its west end.', '这里住着把原木锯成板材和方木的锯木匠。弘化3年（1846年），整个城下町共有两名锯木匠。街区西端是爱宕神社。'),
  目車町: town(58, 'The Koizumi-guchi gate stood at its south end, the Shoda family (rice merchants and pawnbrokers) on the street, and Kakuo-ji at its northeast end.', '南端是小泉口门，沿街有经营粮食买卖兼开当铺的正田家，东北端有觉应寺。'),
  加法師: town(40, 'Kaboshi-guchi stood at its east end, along with the retainers\' tutelary Soto-kaboshi Tenno Shrine.', '东端有加法师口门，并有藩士镇守外加法师天王社。'),
  給田地: town(39, 'The lower town along the Nikko Waki-okan road outside the Edo-guchi gate. It was land granted as a stipend to the Aoyama and Kodera families, the town inspectors.', '这里是江户口门外、沿日光辅道的下町，是拨给町检断（管理街区政务与治安的官员）青山、小寺两家的地。'),
  本城: n(
    'This is the Honmaru (Main Bailey). It had the Main Bailey Gate to the south, a two-story turret at the northeast corner and an unhulled-rice storehouse inside. Its recorded area is about 2,000 tsubo.',
    '本城就是本丸。南面有本城门，东北角有两层橹楼，里面有稻谷仓。按古图数字，占地约2000坪（约6600平方米）。',
  ),
  南郭: n(
    'It had a two-story turret at the southwest corner, and the South Bailey Gate and a foot-soldiers\' guardhouse to the west. Its recorded area is 2,515 tsubo.',
    '西南角有两层橹楼，西面有南郭门和足轻番所（步卒岗亭）。按古图数字，占地2515坪（约8300平方米）。',
  ),
  八幡郭: n(
    'It had a Hachiman shrine and a well. Its recorded area is 1,738 tsubo.',
    '这里曾有八幡宫和水井。按古图数字，占地1738坪（约5700平方米）。',
  ),
  稲荷郭: n(
    'It had an Inari shrine and a well. There are gates on the north and west. Its recorded area is a little over 5,000 tsubo.',
    '这里曾有稻荷社和水井，北面和西面有门。按古图数字，占地5000多坪（超过1.65万平方米）。',
  ),
};
