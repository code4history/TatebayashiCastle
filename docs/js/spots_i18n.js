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
      name: 'Nagaya Row House in Soto-bangi',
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
      text: 'A tutelary shrine of the retainers, moved in Koka 3 (1846) from Kasugai-guchi within Yamagata Castle as a pair with the Tenno Shrine of Soto-bangi (merged in Meiji 43, 1910). A provisional shrine building stands where the Akimoto map draws a torii and a small shrine.',
    },
    zh: {
      name: '加法师的天王社',
      text: '藩士们的镇守神社，弘化3年（1846年）入城时从山形城内的鍄口（Kasugai-guchi）与外伴木天王社成对迁座而来（明治43年即1910年合祀）。在秋元图所绘鸟居与小祠的位置设置了暂定的社殿。',
    },
  },
  bangi_tenno: {
    en: {
      name: 'Tenno Shrine of Soto-bangi',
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
      text: 'The crossroads where the streets of Yagoe-cho, Ashikaga-cho, Tatsu-machi and Renjaku-cho meet. It was also called "Fuda-no-tsuji" (noticeboard crossroads), and a kosatsuba (official noticeboard) stood here. A box-type fire lookout built after the fire of Bunsei 7 (1824) is also placed (its shape is provisional).',
    },
    zh: {
      name: '大辻（大十字路口）',
      text: '谷越町、足利町、竖町、连雀町的街道交汇的路口。又称“札之辻”，设有高札场（官方告示牌）。文政7年（1824年）火灾后建造的箱形火警瞭望台也一并放置（形状为暂定）。',
    },
  },
  honjin: {
    en: {
      name: 'Honjin (Official Lodging Inn)',
      text: 'The honjin on the east side of Ashikaga-cho, run by the Oshima family. The floor plan records a "total floor area of 78 tsubo 7 go 5 shaku and 102.5 tatami mats", and it is built to that plan. The board roofing follows a contract document of Meiji 32 (1899).',
    },
    zh: {
      name: '本阵（官方指定旅馆）',
      text: '位于足利町东侧、由大岛家经营的本阵。平面图记载“总建筑面积78坪7合5勺、102叠半”，即按此平面建造。木板屋顶依据明治32年（1899年）的契约书。',
    },
  },
  sakana: {
    en: {
      name: 'Fishmonger in Sakana-cho (inferred from the town)',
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
      text: 'A sake brewery on the south side of Hon-konya-cho, with a frontage of about 9.1 m. Its location is estimated from the present position of the Kezuka Memorial Hall and records of relocation. The dye shops along the street are estimates based on the town name and the record of nine dyers in the whole castle town in Koka 3 (1846).',
    },
    zh: {
      name: '丸木屋（分福酒造，位置为大致范围）',
      text: '本绀屋町南侧的酿酒坊，面阔约9.1米。其位置是根据现在毛冢纪念馆的位置和迁移记录推定的。沿街的染坊是根据町名以及弘化3年（1846年）全城下町9名染匠的记录推定的。',
    },
  },
  konya: {
    en: {
      name: 'Hon-konya-cho and Shin-konya-cho (inferred from the town names)',
      text: 'Hon-konya-cho, where dyers lived, and Shin-konya-cho, which extended westward. The number of shops is narrowed to match the nine dyers in the whole castle town in Koka 3 (1846). Cloth drying under the eaves, indigo vats, hanks of yarn and tall drying racks are depicted with reference to Edo-period illustrations and the Higeta residence. Positions and displays are estimates.',
    },
    zh: {
      name: '本绀屋町与新绀屋町（据町名推定）',
      text: '染匠居住的本绀屋町，以及向西延伸的新绀屋町。按照弘化3年（1846年）全城下町9名染匠的记录压缩了店铺数量。檐下晾晒的布、蓝靛缸、绞纱和高晾架，参考江户时期的图像和日下田邸绘制。位置与陈设均为推定。',
    },
  },
  namikimachi_kashi: {
    en: {
      name: 'Confectioner in Namiki-cho (inferred from the town)',
      text: 'A sample based on the tradition of the Mimasuya shop, which traded in Namiki-cho on the way to the Ote-mon gate. It is recorded as having devised mugi-rakugan (barley sweets) in the early Bunsei era (c. 1818). The location of the premises in Kaei 1 (1848) is unknown, so it is placed with reference to the vicinity of the present Mimasuya. The storefront is imagined.',
    },
    zh: {
      name: '并木町的点心铺（据町推定）',
      text: '依据在通往大手门的并木町经营的三枡屋的传承制作的示例。记载称其在文政初年（约1818年）创制了麦落雁（大麦点心）。嘉永元年（1848年）的宅地位置不明，参考现在三枡屋附近放置。店面为想象复原。',
    },
  },
  izumiya: {
    en: {
      name: 'Izumiya (Kaji-cho; approximate location)',
      text: 'Izumiya, which moved from Omi in the mid-Edo period and ran a sake brewery (presumed to be the predecessor of the Tonoike Shoten). A record of Tenpo 7 (1836) also lists Izumiya Kyubei (soy sauce) of Kaji-cho. The house on the Kaei map has not been identified; the location is estimated from the vicinity of the present site.',
    },
    zh: {
      name: '和泉屋（锻冶町，位置为大致范围）',
      text: '江户中期从近江迁来经营酿酒业的和泉屋（推定为外池商店的前身）。天保7年（1836年）的记录中也有锻冶町的和泉屋九兵卫（酱油）。嘉永图上对应的房屋尚未确定，位置是根据现址附近推定的。',
    },
  },
  daikumachi: {
    en: {
      name: 'Carpenter Workshops in Daiku-cho (inferred from the town)',
      text: 'A quarter of carpenters (17 of 18 households in an early Edo record; 16 carpenters across the castle town in Koka 3 / 1846). Keeping standard town houses, planing horses, wooden planes, pale wood shavings, unfinished lattice doors, and a side-yard assembly space are estimated from Edo artisan illustrations.',
    },
    zh: {
      name: '大工町的木工作坊（据町名推定）',
      text: '木匠居住的町（《先规之次第觉书》载18户中17户为木匠，弘化3年全城下町木匠16人）。保留当地町家建筑型制，参考江户时期职人图绘，在檐下和屋侧推定配置了刨木马架、刨子、白木刨花、格栅门及组装场地。',
    },
  },
  kobikicho: {
    en: {
      name: 'Sawyer Workshops in Kobiki-cho (inferred from the town)',
      text: 'A quarter of sawyers who ripped logs into planks and beams. Matching the Koka 3 (1846) record of two sawyers across the town, two workshops with inclined timbers on trestles, broad ripsaws, tan sawdust mounds, barked logs, and simple open-sided work sheds (provisional) are estimated from Hokusai and Edo artisan prints.',
    },
    zh: {
      name: '木挽町的锯木作坊（据町名推定）',
      text: '以大锯将原木剖成板材和方木的锯木匠居住之町。结合弘化3年全城下町锯木匠2人的记录，参考葛饰北斋《远江山中》等江户图绘，在两处宅地推定配置了斜架大方木、前挽大锯、淡褐色锯末堆、原木与简易作业棚（暂定）。',
    },
  },
  zaimokucho: {
    en: {
      name: 'Lumber Merchants in Zaimoku-cho (inferred from the town)',
      text: 'Traditionally a street of timber wholesalers and lumber merchants. Distinct from carpenters and sawyers, stair-stepped standing planks at the storefront and horizontally stacked lumber yards with long timbers in side or rear yards are estimated from Hiroshige and Kuniteru woodblock prints.',
    },
    zh: {
      name: '材木町的木材商铺（据町名推定）',
      text: '相传为木材批发商与木材商居住的町。为与木匠、锯木匠区分，参考歌川广重《宝船桂帆柱》与歌川国辉锦绘，推定配置了店前阶梯状斜靠的木板以及屋侧与后院垫木平堆的木材堆场和长材。',
    },
  },
  kajicho: {
    en: {
      name: 'Blacksmiths in Kaji-cho (inferred from the town)',
      text: 'A quarter where an early Edo record lists 11 blacksmiths among 29 households. Preserving the town roof style without chimneys, a dim earthen-floor forge with glowing hearth, box bellows, anvil, quenching trough, and farm-tool shelf is estimated from Edo artisan screens and the Boso-no-Mura blacksmith reconstruction.',
    },
    zh: {
      name: '锻冶町的铁匠铺（据町名推定）',
      text: '《先规之次第觉书》载29户中有11名铁匠的町。保留当地屋顶型制且不设烟囱，参考《职人尽屏风》与房总之村农具铁匠铺复原建筑，在昏暗土间内推定配置了火床、箱式风箱、铁砧、淬火水槽及农具货架。',
    },
  },
  sayacho: {
    en: {
      name: 'Sword-Fitting Artisans in Saya-cho (inferred from the town)',
      text: 'A quarter of scabbard makers, polishers, metal fittings makers, and hilt wrappers (an Enpo 9 / 1681 record lists 4 polishers, 3 scabbard makers, 3 fittings makers, and 1 hilt wrapper). Referencing the National Museum of Japanese History "Shokunin Fuzoku Emaki", scabbard racks, polishing tubs, braided cords, and tsuba displays are estimated.',
    },
    zh: {
      name: '鞘町的刀装具工坊（据町名推定）',
      text: '鞘师、研屋、金具屋、柄卷屋聚集的町（延宝9年前后载研屋4、鞘师3、金具屋3、柄卷屋1）。参考国立历史民俗博物馆藏《职人风俗绘卷》，推定配置了白鞘与漆鞘陈列架及细工台、研磨水桶与砥石、组纽与刀镡小棚。',
    },
  },
  katamachi_tonya: {
    en: {
      name: 'Post-Station Agent (Toiya) in Kata-machi',
      text: 'The tax-exempt Toiya (freight agent Taroji) near the center of Kata-machi along the moat outside Ote-mon, just north of headman Usui Izaemon. Freight bales, chests, and the hitching post under the eaves are imagined.',
    },
    zh: {
      name: '片町的问屋（太郎次）',
      text: '位于大手门外护城河畔片町中段的免役宅地问屋（太郎次），紧邻南侧的片町・大工町名主臼井伊左卫门宅。檐下的草包货驮与拴马桩为想象复原。',
    },
  },
  miyasugi: {
    en: {
      name: 'Miyasugi Family House (Namiki-cho Town Elder)',
      text: 'Pioneering family of Namiki-cho who served as town elders until the Meiji Restoration, tracing their ancestry to cooper Hachihei from Omi. Pawnbrokers since Shoho 1 (1644) and domain fiscal agents (kakeya). The indigo noren is a modest conjecture.',
    },
    zh: {
      name: '宫杉家（并木町・町年寄）',
      text: '以自近江迁来的桶屋八兵卫为祖、直至维新一直担任并木町町年寄的望族。自正保元年（1644年）起经营当铺并兼任管理藩公款的挂屋。蓝布门帘为克制的想象复原。',
    },
  },
  arai_tatemachi: {
    en: {
      name: 'Arai Family House (Tatsu-machi Town Elder)',
      text: 'Residence of Arai Seiemon, cotton wholesaler, sake brewer, and town elder granted inspector status and sword-wearing privilege, as well as a student of Motoori Ohira and Hirata Atsutane. Cedar ball, sake casks, and cotton bales are imagined.',
    },
    zh: {
      name: '荒井家（竖町・町年寄）',
      text: '经营棉布批发与酿酒并担任南年寄的荒井静右卫门宅，获许检断待遇与佩刀，亦为本居大平、平田笃胤门人。杉玉、酒桶与棉布包为想象复原。',
    },
  },
  koyanagi_chaya: {
    en: {
      name: 'Koyanagi-no-Shimizu Teahouse (conjectural)',
      text: 'A lively late-Edo dining teahouse beside the Koyanagi-no-Shimizu spring pond at the south end of Daishuku-cho; ordered out of the castle town in Bunkyu 2 (1862) after serving food and drink to a domain retainer. Placed conjecturally on the south bank.',
    },
    zh: {
      name: '小柳之清水料理茶屋（推定）',
      text: '幕末兴盛于台宿町南端小柳之清水池畔的料理茶屋，文久2年（1862年）因向藩士供应酒菜引发纠纷而被迁出城下。在池南岸推定配置了板顶茶屋与长凳。',
    },
  },
  yagoe_umayose: {
    en: {
      name: 'Yagoe-cho Horse-Trading Yard (conjectural)',
      text: 'A horse-trading paddock at the south end of Yagoe-cho just inside the outer moat (east of Gonen-ji, south of Hodo-ji), where 3 se of land was leased to Yaemon with a 32-mon fee per horse traded. Fence, hitching rail, and shelter are provisional.',
    },
    zh: {
      name: '谷越町的马寄场（推定）',
      text: '位于谷越町南端外护城河内侧（护念寺东、宝幢寺南）的马匹交易场，将3亩地租予弥右卫门，每买卖一匹马纳税32文。木栅、拴马横木与简易棚为暂定形状。',
    },
  },
  namiki_inari: {
    en: {
      name: 'Namiki Inari Shrine (Daruma Inari)',
      text: 'Shrine on the east side of Furo-koji (Daruma-yokocho) at the southeast edge of Namiki-cho (merged in Meiji 43 / 1910). Known as Daruma Inari for the Daruma figure set atop its roof, flanked by Sarutahiko and Hinode Inari sub-shrines. Shapes are provisional.',
    },
    zh: {
      name: '并木稻荷社（达摩稻荷）',
      text: '位于并木町东南端、风吕小路（达摩横町）东侧的稻荷社（明治43年合祀）。因社殿屋顶安置达摩像而称达摩稻荷，并有猿田彦社与日出稻荷社两座末社。形状为暂定。',
    },
  },
  shoda: {
    en: {
      name: 'Shoda Family House (Meguruma-cho)',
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
      text: 'One of the five entrances to the castle town (south end of Yagoe-cho). The turret gate and stone ramparts of the Enpo era had become a roofed gate and wooden palisade by the Kaei era, with a guardhouse and a row house for five gatekeepers to the east. The road turns in a dog-leg.',
    },
    zh: {
      name: '江户口',
      text: '城下町五个出入口之一（谷越町南端）。延宝年间的橹门和石垒，到嘉永年间已变为带屋顶的门和木栅，东侧设有岗哨和供5名门卫居住的长屋。道路呈曲尺形转折。',
    },
  },
  sanoguchi: {
    en: {
      name: 'Sano-guchi (Sano Entrance)',
      text: 'One of the five entrances to the castle town (north end of Daishuku-cho). The stone ramparts and great gate of the Enpo era had become a wooden palisade and a tile-roofed gate by the Kaei era, with a guardhouse and a row house for five gatekeepers to the east. The road turns at the gate.',
    },
    zh: {
      name: '佐野口',
      text: '城下町五个出入口之一（台宿町北端）。延宝年间的石垒和大门，到嘉永年间已变为木栅和瓦顶门，东侧曾有岗哨和供5名门卫居住的长屋。道路在门处转折。',
    },
  },
  otaguchi: {
    en: {
      name: 'Ota-guchi (Ota Entrance)',
      text: 'One of the five entrances to the castle town (west end of Tsukaba-cho). In the Kaei era it had a two-leaf kabukimon gate, with a north-facing guardhouse to the south and a row house for five gatekeepers nearby. Turning left outside led to the highway toward Ota.',
    },
    zh: {
      name: '太田口',
      text: '城下町五个出入口之一（塚场町西端）。嘉永年间为双扇门的冠木门，南侧有朝北的岗哨，附近有供5名门卫居住的长屋。出门左转便是通往太田方向的街道。',
    },
  },
  koizumiguchi: {
    en: {
      name: 'Koizumi-guchi (Koizumi Entrance)',
      text: 'One of the five entrances to the castle town (south end of Meguruma-cho). In the Kaei era it was a kabukimon gate flanked by wooden palisades, with a post station and a row house for five gatekeepers to the south. Just outside the gate, the road sloped down to the south.',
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
      name: 'Nagara Shrine (Daikan-cho)',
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
      text: 'A single-bay irimoya honden of the mid-18th century (frontage 1.05 m) standing on a round burial mound at the west end of Kobiki-cho. The small subsidiary shrine halfway up and the old cedars around it are estimates based on the present state and gazetteers.',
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
      name: 'Ju-Inari (Daimyo-koji)',
      text: 'A combined hall of three shrines invited from Yamagata by Akimoto Yukitomo in Koka 3 (1846) (from the east: Hachiman, Ju-Inari, Akiba; no longer extant). The worship hall, three-sided corridor, old cedars and cherry trees are modeled from the drawings in "Obiki no Ato".',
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
      text: 'The temple holding the memorial tablets of the successive Akimoto lords (Tendai sect, stipend of 100 koku; abolished after the domain was dissolved). The Akimoto map draws a cross-shaped outline. Its arm proportions are taken from the map and its orientation is matched to the neighbouring samurai lots. The position and the halls are estimates.',
    },
    zh: {
      name: '泰安寺（鹰匠町）',
      text: '秋元家历代藩主的牌位所（天台宗，寺禄100石，废藩后废寺）。秋元图画有十字形轮廓。十字各臂的比例取自绘图，方向与周围武家宅地一致。位置与堂宇形状为推定。',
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
      name: 'Tenno Shrine of Yagoe-cho (Enzo-in)',
      text: 'One of the three Tenno shrines of the towns, divided from the market deity of Renjaku-cho. It was enshrined in the precincts of Enzo-in, its betto temple, and a portable shrine went out at the Tenno Festival on the 7th day of the 6th lunar month. The position follows the Akimoto map; the shape of the building is provisional.',
    },
    zh: {
      name: '谷越町的天王社（圆藏院）',
      text: '从连雀町市神分祀出来的三座町天王社之一。镇座于别当寺圆藏院境内，农历六月初七的天王祭时会抬出神舆。位置依据秋元图，社殿形状为暂定。',
    },
  },
  tenno_ashikaga: {
    en: {
      name: 'Tenno Shrine of Ashikaga-cho (Mitsuzo-in)',
      text: 'One of the three Tenno shrines of the towns, divided from the market deity of Renjaku-cho. It was enshrined in the precincts of Mitsuzo-in, its betto temple, and its subsidiary Kotohira shrine still remains on the old site. The position follows the Akimoto map; the shape of the building is provisional.',
    },
    zh: {
      name: '足利町的天王社（密藏院）',
      text: '从连雀町市神分祀出来的三座町天王社之一。镇座于别当寺密藏院境内，其末社琴平社至今仍留在旧地。位置依据秋元图，社殿形状为暂定。',
    },
  },
  tenno_tate: {
    en: {
      name: 'Tenno Shrine of Tatsu-machi (Zaimoku-cho, Hossho-in)',
      text: 'One of the three Tenno shrines of the towns, divided from the market deity of Renjaku-cho. Although it was the Tenno of Tatsu-machi, it stood in the precincts of its betto temple, Hossho-in in Zaimoku-cho. The position and shape of the building are estimates.',
    },
    zh: {
      name: '竖町的天王社（材木町·法性院）',
      text: '从连雀町市神分祀出来的三座町天王社之一。虽是竖町的天王社，却位于别当寺即材木町法性院的境内。位置和社殿形状为推定。',
    },
  },
  aoume: {
    en: {
      name: 'Aoume Tenmangu Shrine (Hodo-ji)',
      text: 'A Tenjin shrine that styled itself one of the "four shrines of Japan". Its betto temple was Hodo-ji, and in Kan\'ei 18 (1641) the precinct was enlarged and a main approach gate opened onto Yagoe-cho. The worship hall, offering hall, main sanctuary and a marker post of Kansei 6 (1794) are assembled.',
    },
    zh: {
      name: '青梅天满宫（宝幢寺）',
      text: '自称“日本四社”之一的天神社。别当寺为宝幢寺，宽永18年（1641年）扩大社地，向谷越町开设了大门。组装了拜殿、币殿、本殿以及宽政6年（1794年）的标柱。',
    },
  },
  kanayama: {
    en: {
      name: 'Kanayama Shrine (behind Kaji-cho, south side)',
      text: 'The Kaei and Akimoto maps show a pocket-shaped plot entering from the east behind the south side of Kaji-cho, with a shrine and torii; the map in the city history labels it Kanayama Gongen. It was the tutelary shrine of the smiths and was merged into Nagara Shrine in Meiji 43 (1910).',
    },
    zh: {
      name: '金山神社（锻冶町南侧后方）',
      text: '嘉永图和秋元图在锻冶町南侧后方描绘了从东面深入的袋状地块以及神社与鸟居，市史地图标为金山权现。它是锻冶匠的镇守神社，明治43年（1910年）合祀于长良神社。',
    },
  },
  royashiki: {
    en: {
      name: 'Prison Compound (Saya-cho)',
      text: 'A prison compound of 4,128 tsubo at the back of Saya-cho on the west side. The jail on the Kaei map, a single building divided into three (East Cell, West Cell and Agariya), is enclosed with a bamboo stockade, with jailers\' buildings on both sides outside the gate. Its shape is provisional.',
    },
    zh: {
      name: '牢房宅地（鞘町）',
      text: '位于鞘町西侧后方、面积4,128坪的牢狱用地。嘉永图上分为三间的一栋牢房（东牢、西牢、扬屋）用竹篱围起，门外左右配置看守的建筑。形状为暂定。',
    },
  },
  daijingu: {
    en: {
      name: 'Daijingu Shrine (Shin-konya-cho)',
      text: 'Tutelary Shinmei-gu of Shin-konya-cho. Rebuilt in Bunsei 11 (1828) with separate thatched main and worship halls and a tiled offering hall; reconstructed as a three-building complex with torii as an estimate.',
    },
    zh: {
      name: '太神宫（新绀屋町）',
      text: '新绀屋町的镇守神明宫。依据文政11年（1828年）重建时茅草顶本殿、拜殿与瓦顶币殿分建的记录，推定配置了三栋社殿与鸟居。',
    },
  },
  jishoin_yakushi: {
    en: {
      name: 'Jisho-in Yakushi-do & Niomon Gate (Saya-cho)',
      text: 'The 1848 site of the Yakushi Hall and Niomon Gate that later moved to Kansho-ji. The gate follows the one surviving at Kansho-ji (a vermilion gate flanked by two guardian rooms); the votive plaques show the letter "me" (eye) and painted eyes. Layout and details are estimates.',
    },
    zh: {
      name: '自性院 药师堂与仁王门（鞘町）',
      text: '后来迁至观性寺的药师堂与仁王门在嘉永元年的所在。门按观性寺现存的样子复原（朱漆门两侧设仁王间），绘马画有假名“め”（眼）和眼睛。布局与细部为推定。',
    },
  },
  akimoto_shusse: {
    en: {
      name: 'Akimoto-sha / Shusse Inari (Sannomaru West Rampart)',
      text: 'Shusse Inari enshrined atop the western earthen rampart of Sannomaru in Kaei 1 (1848). Relocated after 1871 to the former Taian-ji site as Tonai Inari; placed conjecturally on the rampart crest.',
    },
    zh: {
      name: '秋元社（出世稻荷・三之丸西端土垒上）',
      text: '嘉永元年坐落于三之丸西端土垒上的秋元社（出世稻荷）。明治4年后迁至鹰匠町泰安寺旧址并称瓜内稻荷，故按嘉永元年推定配置于土垒顶。',
    },
  },
  seiryu: {
    en: {
      name: 'Seiryu Shrine & Seiryu Well (Sakana-cho)',
      text: 'Seiryu Gongen facing east within Fukuju-in in Sakana-cho, shown with its sheltered nagare-zukuri sanctuary, torii, and the legendary Seiryu Well said to connect to Jonuma Marsh (provisional placement).',
    },
    zh: {
      name: '清龙神社与青龙之井（肴町）',
      text: '位于肴町福寿院境内、朝东而建的清龙权现，推定配置了覆屋与一间社流造本殿、鸟居以及相传通往城沼并曾喷涌泉水的青龙之井。',
    },
  },
  yoake_inari: {
    en: {
      name: 'Yoake Inari Shrine (Kaboshi)',
      text: 'An Inari shrine said to stand where the tail of the fox that traced the castle layout faded away at daybreak. It is in the lot marked "Inari" on the Akimoto map. It is placed facing east like the present shrine; the form of the shrine and the torii are provisional.',
    },
    zh: {
      name: '夜明稻荷（加法师）',
      text: '相传狐狸拖尾指点筑城布局，天亮时尾迹消失之处所祀的稻荷。位于秋元图标有“イナリ”的地块内。按现存神社的样子朝东布置，社殿形状与鸟居为暂定。',
    },
  },
  meguruma_inari: {
    en: {
      name: 'Inari Shrine of Meguruma-cho',
      text: 'The Inari shrine of Meguruma-cho. The Kaei map draws a tiny shrine on the lane north of the gatekeepers\' lot at Koizumi-guchi. It was merged into Nagara Shrine in Meiji 43 (1910). The form and orientation of the small shrine are provisional.',
    },
    zh: {
      name: '目车町的稻荷社',
      text: '目车町的稻荷社。嘉永图在小泉口木户守地块北侧的小巷上画有一座小社。明治43年（1910年）合祀于长良神社。小祠的形状与朝向为暂定。',
    },
  },
  sanjin: {
    en: {
      name: 'Sanjin Shrine (Kobiki-cho)',
      text: 'A shrine in the narrow lot behind the east side of Kobiki-cho that the Kaei map labels "Yama-no-kami"; the Tatebayashi shrine register calls it Sanjin-sha. The position and form of the shrine and its torii are provisional.',
    },
    zh: {
      name: '山神社（木挽町）',
      text: '嘉永图在木挽町东侧背后的狭长地块上写有“山神”的神社，《馆林的社寺》称为山神社。社殿与鸟居的位置、形状为暂定。',
    },
  },
  yokomachi_inari: {
    en: {
      name: 'Inari Shrine of Yoko-machi (Ichigyo-in)',
      text: 'An Inari shrine that the Kaei map draws on the east edge of the Ichigyo-in lot; it still stands on the same spot (now Honcho). A one-bay nagare-zukuri shrine of the late 18th to early 19th century under a shelter, facing west. Its dimensions are estimates.',
    },
    zh: {
      name: '横町的稻荷社（一行院）',
      text: '嘉永图在一行院地块的东缘画有社殿的稻荷社，至今仍在原处（今属本町）。18世纪末至19世纪初的一间社流造，带覆屋，朝西。尺寸为推定。',
    },
  },
  nagara_daishuku: {
    en: {
      name: 'Nagara Shrine (Daishuku-cho, Fudo-in)',
      text: 'The tutelary shrine of Daishuku-cho. It is said to have been built inside Fudo-in in Genroku 1 (1688) with the old building handed down from the Nagara Shrine of Daikan-cho (facing south). Its position and form are estimates.',
    },
    zh: {
      name: '长良神社（台宿町・不动院）',
      text: '台宿町的镇守。相传元禄元年（1688年）承接代官町长良神社的旧社殿，建于不动院境内（朝南）。位置与形状为推定。',
    },
  },
  kumano: {
    en: {
      name: 'Kumano Shrine (Enmei-in, Daishuku-cho)',
      text: 'Kumano Shrine facing west inside Enmei-in just west of Horin-ji\'s cemetery, associated with the Genroku 8 (1695) legend of three earthenware jars unearthed in its southeast corner (provisional shapes).',
    },
    zh: {
      name: '熊野神社（延命院・台宿町）',
      text: '位于法轮寺墓地西邻延命院境内、朝西而建的熊野神社，传有元禄8年在境内东南掘出三口素陶瓮的由绪（覆屋与本殿形状暂定）。',
    },
  },
  hosenji_kannon: {
    en: {
      name: 'Hosen-ji Kannon-do (Tsukaba-cho)',
      text: 'Only the Kannon Hall survived the 1811 fire, and the temple had no resident priest in the Kaei era (it is active again today). A golden turtle crawling in front of the hall recalls the legend that the temple\'s treasured golden turtle slipped away in a year of floods.',
    },
    zh: {
      name: '法泉寺 观音堂（塚场町）',
      text: '文化8年大火后仅存观音堂，嘉永年间无住持（现有住持）。堂前爬行的金龟表现了寺宝金龟在洪水之年溜出寺院的传说。',
    },
  },
  nogi: {
    en: {
      name: 'Nogi Shrine (Hon-konya-cho)',
      text: 'The tutelary shrine of Hon-konya-cho. Being small, it is not marked on the Kaei map, but after the merger of Meiji 43 (1910) it was re-enshrined on the old site (Nakacho 5-46, a plot held in common by the town on the Kaei map). Its shape is an estimate.',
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
      text: 'An Inari shrine said to mark the spot where a fox began laying out the lines of Tatebayashi Castle with its trailing tail. The map of Kaei 1 (1848) draws a small shrine on the earthen rampart east of the Edo-guchi. The shape of the shrine, the stone steps and the torii are provisional. It is placed facing east like the present shrine.',
    },
    zh: {
      name: '宵稻荷',
      text: '相传是狐狸拖着尾巴开始为馆林城划定城址之处的稻荷社。嘉永元年（1848年）的地图在江户口东侧的土垒上画有一座小神社。神社形状、石阶和鸟居均为暂定。按现存神社的样子朝东布置。',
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
  '壽稲荷': n('Ju-Inari Shrine', '寿稻荷'),
  '宵稲荷': n('Yoi Inari Shrine', '宵稻荷'),
  '天王': n('Tenno Shrine', '天王社'),
  '連雀子育て観音': n('Renjaku Child-Rearing Kannon', '连雀育儿观音'),
  'お茶のおばあさん': n('The Tea Grandmother', '茶婆婆'),
  '榊原康政の墓': n('Grave of Sakakibara Yasumasa', '榊原康政墓'),
};

// spots.js の placeNote() が返す説明。キーは placeNote に渡す名（町は HOUSES、郭は KURUWA のキー）。
const town = (count, en, zh) => n(
  `In Kaei 1 (1848) there were ${count} houses. ${en}`,
  `嘉永元年（1848年）的户数为${count}户。${zh}`,
);

export const PLACE_NOTE_I18N = {
  谷越町: town(60, 'Merchant street north of Edo-guchi and one of the six-day market venues, with a horse-trading yard inside the south moat.', '江户口门北侧的商街，为六斋市会场之一，南端外堀内侧曾设马寄场。'),
  足利町: town(73, 'Along the Nikko-waki-okan north of Otsuji; home to the Honjin and one of the six-day market venues.', '大辻以北日光胁往还沿线，设有本阵，也是六斋市会场之一。'),
  台宿町: town(90, 'Sano-guchi stood at its north end, and a lively late-Edo dining teahouse stood beside Koyanagi-no-Shimizu to the south.', '北端有佐野口门，南端小柳之清水池畔幕末曾有兴盛的料理茶屋。'),
  連雀町: town(45, 'Birthplace of Tatebayashi\'s six-day market (revived in 1585), where peddlers carried goods on renjaku frames and enshrined the market deity.', '天正13年六斋市复兴的发祥地，商贩以连尺背负货物沿路摆摊并祀有市神。'),
  竪町: town(54, 'Main east-west avenue west of Otsuji and a six-day market venue; home to the Arai family (cotton wholesalers, brewers, town elders).', '大辻西侧主干道及六斋市会场之一，棉布批发兼酿酒的町年寄荒井家居住于此。'),
  材木町: town(49, 'Traditionally home to lumber wholesalers and timber merchants; an Enpo 9 record also notes four sawyers.', '相传为木材批发商与木材商居住之町，延宝9年亦载有4名锯木匠。'),
  鍛冶町: town(28, 'An early Edo record lists 11 blacksmiths among 29 households; Kanayama Shrine stood to the south and Izumiya near the center.', '《先规之次第觉书》载29户中有11名铁匠，南侧有金山神社，中段有和泉屋。'),
  本紺屋町: town(55, 'Quarter of dyers, with Marukiya sake brewery on the south side and tutelary Nogi Shrine.', '染匠聚居之町，南侧有丸木屋酿酒坊，并有镇守野木神社。'),
  新紺屋町: town(50, 'Western extension of the dyers\' quarter, with its tutelary Shinmei-gu (today\'s Daijingu Shrine).', '自本绀屋町向西延伸的染坊之町，祀有镇守神明宫（今太神宫）。'),
  片町: town(21, 'One-sided street along the moat outside Ote-mon, with the freight agent (Toiya) and headman Usui family near its center.', '大手门外护城河西岸的单侧街，中段有免役问屋与名主臼井家。'),
  並木町: town(30, 'Approach to Ote-mon; home to town elder Miyasugi family, Mimasuya confectionery tradition, and Namiki (Daruma) Inari Shrine.', '通往大手门之街，有町年寄宫杉家、三枡屋点心铺传承及东南端的并木稻荷（达摩稻荷）。'),
  塚場町: town(109, 'Largest town in the castle town (109 houses) leading to Ota-guchi, lined with Sotoku-in, Hosen-ji, Joko-ji, and Jisho-in.', '通往太田口门的城下最大之町（109户），沿线分布惣德院、法泉寺、常光寺、自性院。'),
  大工町: town(18, 'An early Edo record lists 17 carpenters among 18 households; 16 carpenters were recorded across the castle town in 1846.', '《先规之次第觉书》载18户中17户为木匠，弘化3年全城下町木匠共16人。'),
  肴町: town(24, 'Back street of fishmongers east of Yagoe-cho; a Tenpo 7 record notes fish deliveries by Minatoya Kichizo.', '谷越町东侧的鱼商后街，天保7年载有凑屋吉藏进纳鱼货。'),
  横町: town(24, 'Back street west of the main avenue (Tsukaba-yokocho and Shin-yokocho); renamed Kokucho in 1874 (Edo rice shops unconfirmed).', '本町通西侧后街（塚场横町、新横町），明治7年改称石町（江户期米铺未确认）。'),
  鞘町: town(34, 'Quarter of scabbard makers, polishers, metal-fittings makers, and hilt wrappers, with the prison compound to its west.', '鞘师、研屋、金具屋、柄卷屋等刀装具职人聚居之町，西侧设有牢屋敷。'),
  木挽町: town(22, 'Quarter of sawyers (2 sawyers across the castle town in 1846), with Atago Shrine at its western end.', '锯木匠居住之町（弘化3年全城下町锯木匠2人），西端为爱宕神社。'),
  目車町: town(58, 'Koizumi-guchi stood at its south end, with the Shoda family residence on the street and Kakuo-ji at the northeast.', '南端有小泉口门，街上有米谷当铺正田家，东北端有觉应寺。'),
  加法師: town(40, 'Kaboshi-guchi stood at its east end, along with the retainers\' tutelary Kaboshi Tenno Shrine.', '东端有加法师口门，并有藩士镇守加法师天王社。'),
  給田地: town(39, 'Suburb (Shitamachi) along the highway outside Edo-guchi, granted to town inspectors Aoyama and Kodera.', '江户口门外日光胁往还沿线的下町，为町检断青山、小寺两家的给田地。'),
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
