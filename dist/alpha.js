import { $, num, money, compactMoney, pct, panel, pair, table, cards, totals, esc, syncSlidingPill, chartNote } from './ui.js'
import { explainGroup, showExplanation } from './workspace.js'

// Alpha-only reason snapshot from solid_llc_master_scope.csv and solid_llc_master_opportunity.csv.
// Lost values use authoritative quote scopes; won values use whole-project quoted amounts.
// Keys match the locked dashboard row order; each entry maps a raw CRM reason index to dollars.
// Raw CRM labels, in reason index order: ["Customer using in house crew", "Customer's Regular subcontractor is selected", "Material Supplied by others", "Missing / No Reason Logged", "No decision after 60 days", "Other GC Selected", "Project is placed on hold - no reason", "Project lost its financing", "Project over owner's budget", "Selected based on Solid Experience", "Selected based on Solid Schedule", "Selected based on Solid quality", "Solid best fit the customer schedule", "Solid had issues on previous project", "Solid is Low Bidder", "Solid is the Only Bidder", "Solid price is 10% too high compared to competitor quotes", "Solid price is 15% too high compared to competitor quotes", "Solid price is 5% too high compared to competitor quotes", "Solid price is >15% high compared to competitor quotes", "Unable to reach customer to review quote."]
const projectReasons = {
  4: {"15":52650.0},
  9: {"3":68650.0,"8":27200.0},
  14: {"9":97877.5,"10":97877.5,"11":97877.5,"12":97877.5,"14":97877.5,"15":97877.5},
  18: {"15":103100.0},
  23: {"12":79775.0},
  48: {"10":72655.0,"12":72655.0},
  56: {"3":29675.0,"17":83775.0},
  59: {"8":52225.0},
  61: {"15":66600.0},
  67: {"1":92150.0,"15":92150.0},
  75: {"15":78985.0},
  76: {"3":44750.0,"8":8175.0},
  78: {"3":106975.0},
  79: {"3":74225.0},
  80: {"15":50140.0},
  85: {"9":408399.0,"11":408399.0,"15":408399.0},
  92: {"1":111100.0,"12":111100.0,"19":111100.0},
  93: {"16":123500.0},
  99: {"19":98225.0},
  104: {"8":91650.0},
  112: {"6":83950.0},
  114: {"1":94735.0,"15":94735.0},
  117: {"3":20575.0,"6":51675.0},
  127: {"3":4775.0,"6":48225.0,"8":48225.0},
  138: {"3":9825.0,"6":80200.0},
  140: {"6":133125.0},
  157: {"3":115550.0},
  160: {"6":98800.0},
  161: {"8":109275.0},
  163: {"9":51071.66,"10":51071.66,"12":51071.66,"15":51071.66},
  164: {"3":128350.0,"8":97725.0},
  168: {"12":81315.0,"15":81315.0},
  176: {"3":15525.0,"6":85100.0},
  178: {"3":204975.0},
  179: {"3":81025.0},
  186: {"3":12275.0,"6":113175.0,"7":113175.0,"8":113175.0},
  192: {"9":149310.0,"10":149310.0,"11":149310.0,"12":149310.0,"14":149310.0,"15":149310.0},
  198: {"11":186645.0,"15":186645.0,"17":186645.0},
  205: {"3":24400.0,"6":56750.0},
  210: {"3":66225.0},
  214: {"3":197600.0},
  221: {"3":394825.0},
  222: {"6":94550.0,"8":94550.0},
  232: {"3":298000.0},
  243: {"6":13450.0,"7":43000.0},
  245: {"3":128950.0},
  246: {"3":12450.0,"7":49800.0,"8":49800.0},
  248: {"6":179000.0},
  252: {"8":152725.0},
  254: {"3":4775.0,"19":49250.0},
  255: {"3":259125.0},
  257: {"6":191725.0},
  259: {"19":384900.0},
  266: {"3":9475.0,"19":47775.0},
  268: {"11":112560.0,"15":112560.0},
  275: {"9":114800.0,"10":114800.0,"11":114800.0,"12":114800.0,"14":114800.0,"15":114800.0},
  276: {"6":205575.0},
  279: {"6":388850.0},
  287: {"3":2100.0,"6":75100.0,"7":75100.0,"8":75100.0},
  289: {"6":118425.0},
  294: {"19":1259775.0},
  304: {"9":160475.0,"11":160475.0,"12":160475.0,"14":160475.0,"15":160475.0},
  309: {"6":72775.0},
  312: {"3":9050.0,"6":204100.0,"7":204100.0,"8":204100.0,"19":204100.0},
  316: {"6":90250.0},
  335: {"6":55500.0},
  339: {"6":381975.0},
  345: {"3":328775.0},
  346: {"6":105475.0},
  348: {"8":88110.0,"11":88110.0},
  349: {"3":53225.0},
  350: {"3":96175.0},
  353: {"3":177525.0},
  359: {"6":84525.0},
  361: {"6":289875.0},
  362: {"6":60205.0},
  366: {"3":50500.0},
  368: {"9":21950.0,"11":55550.0,"12":77500.0,"14":24350.0,"15":53150.0},
  371: {"3":54350.0},
  372: {"3":426050.0},
  379: {"6":194025.0},
  384: {"6":88625.0},
  385: {"0":183395.0,"9":183395.0,"11":183395.0,"12":183395.0,"15":183395.0},
  388: {"8":241250.0},
  397: {"9":184055.0},
  398: {"0":308975.0},
  400: {"6":51050.0},
  403: {"5":167950.0},
  405: {"6":175125.0,"7":175125.0,"8":175125.0},
  407: {"15":65940.0},
  408: {"3":73900.0},
  411: {"0":56400.0},
  415: {"3":6050.0,"6":298650.0},
  420: {"1":138825.0,"12":138825.0,"19":138825.0},
  421: {"6":69125.0},
  428: {"1":167700.0,"3":61250.0,"16":167700.0},
  430: {"3":147425.0},
  437: {"1":147675.0,"16":147675.0},
  439: {"8":134275.0},
  443: {"12":53195.0},
  444: {"3":63650.0},
  446: {"3":77925.0},
  456: {"5":70425.0},
  458: {"16":79550.0},
  461: {"19":304750.0},
  463: {"3":64350.0},
  465: {"6":109675.0},
  468: {"6":258200.0},
  473: {"6":296725.0,"12":296725.0},
  475: {"1":87100.0,"12":87100.0},
  479: {"3":70550.0},
  483: {"12":100085.0,"15":100085.0},
  484: {"0":68300.0,"15":68300.0},
  485: {"3":68525.0},
  494: {"6":61175.0},
  505: {"3":65050.0},
  508: {"3":100650.0},
  511: {"3":91275.0},
  513: {"0":13950.0,"19":163900.0},
  515: {"3":56025.0},
  516: {"1":112664.0,"12":112664.0},
  518: {"3":134275.0},
  522: {"6":94400.0},
  523: {"8":104100.0},
  527: {"9":73515.0,"12":73515.0,"15":73515.0},
  528: {"6":68850.0},
  531: {"6":125600.0},
  532: {"3":89625.0},
  541: {"0":61150.0},
  542: {"6":103375.0},
  543: {"6":59550.0},
  544: {"1":144910.4,"9":144910.4},
  547: {"5":233575.0},
  552: {"15":55035.0},
  556: {"3":191425.0},
  557: {"5":95400.0},
  560: {"9":242487.0,"11":242487.0},
  567: {"9":146693.04,"11":146693.04,"15":146693.04,"18":146693.04},
  568: {"9":132285.0,"11":132285.0,"12":132285.0},
  570: {"11":53270.0,"12":53270.0,"15":53270.0},
  571: {"3":21600.0,"19":154050.0},
  575: {"6":69075.0},
  583: {"3":761775.0},
  584: {"9":62960.0,"10":62960.0,"11":62960.0,"12":62960.0,"14":62960.0,"15":62960.0},
  590: {"5":232575.0},
  591: {"9":148693.75,"10":148693.75},
  592: {"6":95925.0},
  596: {"17":59500.0},
  597: {"19":206700.0},
  598: {"3":77175.0},
  603: {"3":79475.0},
  606: {"6":102920.0,"11":102920.0},
  616: {"3":169225.0},
  621: {"1":58375.0},
  629: {"6":145300.0},
  634: {"16":382800.0},
  638: {"8":82075.0},
  644: {"3":181850.0},
  648: {"5":54925.0},
  649: {"7":94600.0},
  651: {"1":54550.0},
  653: {"8":140650.0},
  656: {"6":126810.0,"15":126810.0},
  657: {"8":56625.0},
  661: {"16":572825.0},
  663: {"9":69625.0,"12":69625.0},
  668: {"8":68125.0},
  672: {"8":63950.0,"9":63950.0,"10":63950.0,"11":63950.0,"12":63950.0,"14":63950.0,"15":63950.0},
  673: {"2":98575.0,"9":98575.0,"10":98575.0,"11":98575.0,"12":98575.0},
  679: {"9":72502.5,"11":72502.5,"14":72502.5},
  688: {"5":72750.0},
  689: {"2":79225.0},
  692: {"19":1625050.0},
  711: {"11":122425.0,"12":122425.0},
  715: {"9":94175.88,"10":94175.88,"11":94175.88,"12":94175.88,"14":94175.88,"15":94175.88},
  718: {"6":95350.0},
  719: {"6":78575.0},
  720: {"1":144650.0},
  723: {"6":101050.0},
  726: {"6":123675.0},
  727: {"6":267200.0},
  737: {"8":303150.0,"18":303150.0},
  738: {"5":65150.0},
  740: {"5":178625.0},
  742: {"17":51450.0},
  743: {"12":65055.0},
  744: {"6":419550.0},
  749: {"17":87175.0},
  750: {"19":62725.0},
  751: {"9":52630.0,"15":52630.0},
  752: {"1":87000.0},
  756: {"12":51015.0,"15":51015.0},
  760: {"5":258825.0},
  762: {"8":97400.0},
  772: {"15":51400.0},
  783: {"16":72950.0},
  787: {"19":89925.0},
  791: {"5":125800.0},
  804: {"6":85875.0},
  813: {"1":12550.0,"16":89075.0},
  816: {"7":66375.0},
  826: {"6":59350.0},
  831: {"1":75425.0,"11":75425.0,"12":75425.0},
  836: {"3":90375.0},
  837: {"15":206671.07},
  851: {"6":73925.0},
  855: {"6":79600.0},
  857: {"6":101375.0},
  858: {"6":64150.0},
  867: {"8":90575.0},
  876: {"5":92350.0},
  880: {"16":296825.0},
  890: {"0":50175.0,"10":50175.0,"11":50175.0,"14":50175.0},
  902: {"6":73650.0},
  909: {"9":67087.0,"11":67087.0},
  916: {"8":244975.0},
  918: {"15":65265.0},
  927: {"1":10575.0,"15":54800.0},
  928: {"1":4750.0,"3":7900.0,"15":51525.0},
  931: {"3":724050.0},
  938: {"6":58950.0},
  953: {"9":124620.0,"11":124620.0,"15":124620.0},
  961: {"7":126400.0},
  966: {"1":231725.0,"13":231725.0},
  968: {"11":50075.0,"15":50075.0},
  979: {"6":63875.0},
  984: {"1":83025.0,"2":83025.0},
  993: {"1":53375.0,"9":53375.0,"11":53375.0,"12":53375.0},
  995: {"19":101575.0},
  999: {"6":55350.0},
  1000: {"6":88625.0},
  1008: {"8":110175.0},
  1014: {"6":642050.0,"8":642050.0},
  1015: {"8":82800.0},
  1019: {"16":91325.0},
  1033: {"1":108125.0},
  1036: {"6":62175.0},
  1038: {"2":102450.0},
  1039: {"5":57350.0},
  1044: {"19":436275.0},
  1045: {"6":55400.0},
  1049: {"5":184900.0},
  1066: {"6":98275.0},
  1067: {"6":88325.0},
  1069: {"6":108950.0},
  1073: {"6":109150.0},
  1076: {"6":149875.0},
  1077: {"16":106075.0},
  1081: {"0":104300.0},
  1094: {"5":52800.0},
  1102: {"1":114325.0},
  1105: {"1":65650.0},
  1111: {"13":68875.0,"19":68875.0},
  1113: {"6":151600.0},
  1120: {"11":170840.23,"15":170840.23},
  1124: {"1":59800.0},
  1125: {"5":296650.0},
  1132: {"15":56430.0},
  1140: {"16":52750.0},
  1142: {"6":53325.0},
  1147: {"9":67950.0,"10":67950.0},
  1148: {"3":222650.0},
  1149: {"0":83040.0,"15":83040.0},
  1150: {"5":50375.0},
  1158: {"6":82575.0},
  1165: {"19":131175.0},
  1175: {"1":120500.0},
  1177: {"19":66525.0},
  1186: {"9":81100.0,"11":81100.0},
  1205: {"9":126075.0,"11":126075.0},
  1206: {"1":112950.0},
  1215: {"8":71050.0},
  1220: {"5":143175.0},
  1222: {"6":90050.0},
  1236: {"7":111200.0},
  1239: {"2":183950.0},
  1247: {"1":30725.0,"13":81175.0,"16":81175.0,"18":81175.0,"19":28700.0},
  1266: {"5":56300.0},
  1272: {"15":54602.5},
  1309: {"0":106800.0},
  1310: {"6":41875.0,"8":35250.0},
  1322: {"6":72700.0},
  1324: {"6":108875.0},
  1326: {"8":56350.0},
  1329: {"6":92500.0},
  1334: {"0":51450.0},
  1335: {"6":83215.0},
  1336: {"0":53025.0,"11":53025.0},
  1343: {"10":63525.1,"11":63525.1},
  1353: {"12":59580.0,"15":59580.0},
  1362: {"7":253625.0},
  1366: {"9":51445.0,"11":51445.0,"12":51445.0},
  1370: {"5":114750.0},
  1371: {"7":74700.0},
  1372: {"11":70830.0},
  1374: {"3":106200.0},
  1377: {"5":102075.0},
  1378: {"1":52475.0,"13":52475.0,"16":52475.0},
  1379: {"1":62475.0,"13":62475.0,"16":62475.0},
  1382: {"0":63365.0,"12":63365.0,"15":63365.0},
  1389: {"9":53605.0,"12":53605.0},
  1392: {"8":38625.0,"19":35850.0},
  1395: {"8":118300.0},
  1403: {"8":121600.0},
  1404: {"17":147900.0},
  1406: {"16":226650.0},
  1408: {"17":154350.0},
  1409: {"16":190475.0},
  1410: {"16":222275.0},
  1411: {"16":180050.0},
  1413: {"1":88516.06,"10":88516.06,"12":88516.06},
  1421: {"6":63500.0},
  1423: {"1":151350.0,"12":151350.0},
  1424: {"6":188525.0},
  1426: {"3":73950.0},
  1444: {"9":70100.0,"10":70100.0,"11":70100.0,"12":70100.0,"15":70100.0},
  1445: {"1":95025.0,"13":95025.0,"19":95025.0},
  1446: {"6":128875.0},
  1447: {"11":67065.0},
  1450: {"0":56538.77,"15":56538.77},
  1458: {"6":85825.0},
  1462: {"6":87650.0},
  1465: {"11":84977.5},
  1466: {"7":117650.0},
  1468: {"6":88700.0},
  1477: {"6":93475.0},
  1478: {"9":78922.01,"11":78922.01,"12":78922.01},
  1491: {"11":215125.0,"15":215125.0},
  1492: {"0":59350.0},
  1498: {"5":108000.0},
  1509: {"6":72600.0},
  1513: {"5":97325.0},
  1523: {"17":59250.0},
  1526: {"1":60900.0},
  1527: {"8":136125.0},
  1530: {"8":2700.0,"19":176650.0},
  1534: {"6":91450.0},
  1541: {"6":333000.0},
  1542: {"0":121949.13,"11":121949.13},
  1546: {"0":17475.0,"19":68250.0},
  1548: {"5":82775.0},
  1549: {"1":256000.0},
  1554: {"11":138946.0},
  1556: {"8":138250.0},
  1566: {"1":126500.0},
  1567: {"6":113025.0},
  1569: {"6":66875.0},
  1572: {"1":72550.5,"11":72550.5,"12":72550.5},
  1574: {"9":86697.0,"11":86697.0},
  1576: {"3":80500.0},
  1577: {"17":176675.0},
  1582: {"3":63225.0},
  1583: {"5":79400.0},
  1585: {"5":53950.0},
  1586: {"0":95525.0},
  1587: {"8":56800.0},
  1593: {"3":87875.0},
  1594: {"5":87175.0,"8":87175.0},
  1596: {"6":347399.37,"9":347399.37,"11":347399.37},
  1606: {"8":53100.0},
  1607: {"5":89525.0},
  1621: {"6":82125.0},
  1623: {"15":52630.0},
  1633: {"3":136800.0},
  1638: {"5":210375.0},
  1639: {"9":59565.0,"15":59565.0},
  1640: {"11":79047.42},
  1643: {"9":62175.0,"12":62175.0},
  1644: {"8":62550.0},
  1646: {"19":87225.0},
  1647: {"6":136725.0},
  1650: {"9":51130.0,"12":51130.0,"16":51130.0},
  1654: {"3":51050.0},
  1656: {"1":82675.0},
  1662: {"3":119700.0},
  1673: {"11":51390.0},
  1678: {"6":90050.0},
  1684: {"17":73125.0},
  1697: {"19":158725.0},
  1700: {"3":103325.0},
  1701: {"5":147625.0},
  1710: {"6":236695.0,"11":236695.0},
  1715: {"17":59775.0},
  1726: {"6":83275.0},
  1730: {"9":83096.2,"11":83096.2},
  1733: {"5":68175.0},
  1748: {"5":78875.0},
  1756: {"1":152750.0},
  1758: {"19":182550.0},
  1761: {"5":121140.9,"11":121140.9},
  1762: {"6":58100.0},
  1769: {"8":74550.0},
  1773: {"6":56725.0},
  1783: {"3":53900.0},
  1786: {"6":66325.0},
  1788: {"1":73750.0},
  1800: {"16":62950.0},
  1805: {"18":234200.0},
  1819: {"4":56625.0},
  1820: {"9":91630.0,"11":91630.0},
  1828: {"1":171350.0},
  1830: {"4":80025.0},
  1831: {"1":122200.0},
  1844: {"5":217500.0},
  1851: {"19":86200.0},
  1855: {"19":98050.0},
  1865: {"12":95830.0},
  1869: {"1":174575.0},
  1873: {"1":138100.0},
  1874: {"1":61185.0,"11":61185.0},
  1875: {"6":116020.0,"11":116020.0},
  1877: {"1":63875.0},
  1892: {"6":62550.0},
  1906: {"6":128050.0},
  1923: {"6":81250.0},
  1924: {"6":60775.0},
  1926: {"6":76450.0},
  1929: {"11":114974.54},
  1942: {"4":218825.0},
  1943: {"1":95240.77,"11":95240.77},
  1946: {"1":83250.0},
  1947: {"6":99025.0},
  1950: {"6":59400.0},
  1958: {"6":115325.0,"8":115325.0},
  1962: {"6":88075.0},
  1966: {"1":122725.0},
  1970: {"8":87625.0},
  1972: {"19":329475.0},
  1974: {"4":125350.0},
  1981: {"1":54450.0,"11":54450.0},
  1993: {"1":71785.32,"11":71785.32},
  1997: {"6":144150.0},
  1998: {"6":86225.0},
  2007: {"15":91808.0},
  2014: {"8":304800.0},
  2017: {"1":214325.0,"17":214325.0},
  2035: {"4":283025.0},
  2037: {"1":65300.0},
  2040: {"6":74500.0},
  2049: {"6":109025.0,"8":109025.0},
  2050: {"7":140400.0},
  2054: {"1":126575.0},
  2062: {"4":152425.0},
  2072: {"5":61550.0},
  2078: {"0":57450.0,"6":57450.0},
  2080: {"6":54000.0},
  2083: {"6":88450.0,"8":88450.0},
  2090: {"4":51575.0},
  2091: {"11":130700.11},
  2099: {"1":96050.0},
  2101: {"6":157025.0},
  2103: {"19":82825.0},
  2105: {"4":80400.0},
  2113: {"4":63675.0},
  2130: {"11":67387.5,"12":67387.5},
  2139: {"7":96125.0},
  2143: {"11":55778.07},
  2146: {"4":51450.0},
  2155: {"11":131809.44},
  2162: {"6":58734.42,"11":58734.42,"12":58734.42},
  2168: {"3":54400.0},
  2169: {"3":19675.0,"16":57300.0},
  2171: {"3":118050.0},
  2175: {"6":147700.0},
  2177: {"6":413725.0},
  2181: {"12":78600.0},
  2183: {"1":68375.0},
  2184: {"1":71525.0},
  2186: {"6":90225.0,"11":90225.0},
  2196: {"11":77385.52},
  2197: {"6":132325.0},
  2200: {"12":56675.0},
  2202: {"6":289627.5,"9":289627.5,"11":289627.5},
  2207: {"12":53700.0},
  2210: {"19":100550.0},
  2211: {"11":122100.0,"12":122100.0},
  2215: {"14":83465.0},
  2218: {"8":91025.0},
  2224: {"8":82550.0},
  2227: {"5":138575.0},
  2228: {"0":110735.0,"11":110735.0},
  2229: {"6":90875.0},
  2236: {"11":178690.0},
  2240: {"19":73250.0},
  2241: {"5":109525.0,"19":109525.0},
  2246: {"11":95350.0},
  2247: {"6":80862.96,"12":80862.96},
  2250: {"11":62000.0},
  2252: {"8":52500.0},
  2254: {"5":57170.0,"11":57170.0,"12":57170.0},
  2255: {"19":78375.0},
  2260: {"8":105800.0},
  2264: {"6":128275.0},
  2270: {"8":80875.0},
  2274: {"0":82650.0,"12":82650.0},
  2276: {"4":64300.0},
  2280: {"6":67125.0,"7":67125.0,"8":67125.0},
  2283: {"6":95375.0},
  2287: {"6":76650.0},
  2288: {"19":63425.0},
  2289: {"8":96600.0},
  2290: {"18":66600.0},
  2292: {"1":128596.91,"12":128596.91},
  2294: {"5":169825.0},
  2295: {"1":183600.0,"2":183600.0},
  2296: {"4":342075.0},
  2298: {"4":95550.0},
  2300: {"6":80175.0},
  2302: {"5":333475.0},
  2303: {"4":60325.0},
  2304: {"8":61350.0},
  2305: {"6":130100.0,"12":130100.0},
  2306: {"6":64225.0,"8":64225.0},
  2308: {"4":53675.0},
  2313: {"6":217850.0},
  2316: {"19":116300.0},
  2318: {"1":115850.0},
  2319: {"10":64160.0},
  2321: {"6":120700.0},
  2322: {"8":55825.0},
  2324: {"4":62750.0},
  2326: {"6":94375.0},
  2327: {"11":74925.0},
  2329: {"6":795775.0},
  2330: {"17":135725.0},
  2338: {"11":53424.29},
  2339: {"1":123475.0,"11":123475.0},
  2340: {"4":154175.0},
  2343: {"6":69450.0},
  2344: {"7":143900.0},
  2345: {"5":68750.0},
  2346: {"0":57225.0,"8":57225.0},
  2347: {"19":66900.0},
  2351: {"0":73825.0},
  2354: {"11":88775.0},
  2355: {"8":79700.0},
  2359: {"19":126650.0},
  2361: {"17":131325.0},
  2362: {"6":57975.0},
  2364: {"19":66425.0},
  2365: {"1":102100.0,"9":102100.0},
  2373: {"6":137675.0},
  2379: {"19":64525.0},
  2383: {"8":61750.0},
  2389: {"4":163200.0},
  2400: {"4":106875.0},
  2406: {"1":62650.0,"11":96075.0},
  2408: {"4":61975.0},
  2411: {"6":118525.0},
  2412: {"4":59825.0},
  2413: {"4":100625.0},
  2415: {"0":63600.0,"15":63600.0},
  2416: {"19":273000.0},
  2417: {"8":51700.0},
  2418: {"20":160475.0},
  2420: {"4":52775.0},
  2423: {"11":68250.0},
  2430: {"1":155725.0},
  2433: {"19":381575.0},
  2434: {"4":384375.0},
  2435: {"5":124950.0},
  2436: {"6":90800.0},
  2438: {"4":140075.0},
  2439: {"8":61075.0},
  2446: {"4":354450.0},
  2453: {"4":113525.0},
  2457: {"6":67650.0},
  2464: {"1":69921.87,"11":69921.87},
  2469: {"4":77725.0},
  2473: {"19":65550.0},
  2476: {"17":121575.0},
  2477: {"4":203300.0},
  2482: {"16":111925.0},
  2484: {"8":130050.0},
  2486: {"1":70650.0,"12":70650.0},
  2491: {"4":75200.0},
  2492: {"6":130625.0},
  2496: {"1":52348.99,"11":52348.99},
  2497: {"4":52425.0},
  2498: {"7":129925.0},
  2499: {"19":79450.0},
  2500: {"6":76200.0},
  2505: {"6":58725.0},
  2506: {"6":134200.0},
  2507: {"0":95125.0,"1":95125.0},
  2510: {"4":147375.0},
  2512: {"4":55425.0},
  2515: {"4":103925.0},
  2518: {"4":100825.0},
  2524: {"8":141750.0},
  2527: {"4":166825.0},
  2529: {"4":104700.0},
  2530: {"1":59225.0,"16":59225.0},
  2531: {"5":109450.0},
  2540: {"4":64700.0},
  2543: {"6":94100.0},
  2544: {"0":52560.0,"9":52560.0,"10":52560.0,"11":52560.0},
  2545: {"4":88825.0},
  2546: {"1":76450.0,"17":76450.0},
  2561: {"5":105375.0},
  2563: {"8":62150.0},
  2568: {"4":72550.0},
  2569: {"4":99500.0},
  2571: {"4":141350.0},
  2572: {"4":111150.0},
  2574: {"4":52875.0},
  2579: {"4":72975.0},
  2583: {"4":83650.0},
  2593: {"5":76250.0},
  2596: {"8":74350.0},
  2604: {"9":60062.47,"12":60062.47},
  2606: {"4":60350.0},
  2608: {"9":55150.0,"11":55150.0},
  2610: {"5":64400.0},
  2614: {"4":135050.0},
  2617: {"5":52900.0},
  2618: {"4":71025.0},
  2619: {"4":111025.0},
  2626: {"11":53265.9},
  2629: {"16":79725.0},
  2630: {"4":75025.0},
  2634: {"4":103000.0},
  2639: {"0":86875.0,"12":86875.0,"15":86875.0},
  2641: {"4":62775.0},
  2643: {"9":60815.0},
  2645: {"4":150500.0},
  2646: {"6":88400.0,"9":88400.0,"11":88400.0},
  2650: {"1":82850.0,"11":82850.0},
  2651: {"4":51500.0},
  2653: {"4":41625.0,"19":50050.0},
  2654: {"4":74600.0},
  2663: {"4":120925.0},
  2664: {"4":51400.0},
  2669: {"6":198050.0},
  2672: {"8":147800.0},
  2674: {"8":62025.0},
  2676: {"4":87025.0},
  2677: {"4":100075.0},
  2682: {"9":56550.0,"11":56550.0},
  2688: {"6":51625.0},
  2696: {"6":102550.0},
  2698: {"19":122950.0},
  2699: {"4":68925.0},
  2700: {"20":63975.0},
  2703: {"1":78925.0,"14":78925.0},
  2704: {"4":132600.0},
  2708: {"5":96475.0},
  2718: {"0":50425.0,"9":50425.0,"11":50425.0},
  2722: {"6":78775.0,"8":78775.0},
  2723: {"4":117300.0},
  2726: {"5":89175.0},
  2729: {"6":52950.0},
  2741: {"4":63325.0},
  2751: {"5":195200.0},
  2755: {"16":90975.0},
  2767: {"6":51875.0},
  2768: {"6":71025.0,"14":71025.0},
  2771: {"8":146150.0},
  2773: {"4":71400.0},
  2774: {"1":71225.0,"11":71225.0},
  2775: {"19":195875.0},
  2779: {"6":204700.0,"8":204700.0},
  2780: {"12":90625.0,"14":90625.0},
  2784: {"5":69150.0},
  2797: {"0":148315.0,"11":148315.0,"15":148315.0},
  2801: {"9":85018.9,"15":85018.9},
  2802: {"4":95700.0},
  2804: {"4":230350.0},
  2811: {"19":140300.0},
  2812: {"1":81725.0},
  2814: {"4":53875.0},
  2818: {"4":99050.0},
  2826: {"20":281025.0},
  2829: {"19":119200.0},
  2831: {"6":75775.0},
  2838: {"4":95975.0},
  2844: {"1":146750.0},
  2845: {"6":64925.0},
  2847: {"4":58875.0},
  2854: {"8":63275.0},
  2856: {"1":102350.0,"9":102350.0,"11":102350.0},
  2860: {"4":66200.0},
  2861: {"5":125600.0},
  2866: {"6":66575.0},
  2867: {"8":134825.0},
  2890: {"4":130000.0},
  2893: {"5":170325.0},
  2895: {"6":102300.0,"9":102300.0},
  2897: {"5":238275.0},
  2900: {"4":83925.0},
  2916: {"4":75925.0},
  2918: {"4":277825.0},
  2919: {"4":89425.0},
  2922: {"4":128275.0},
  2923: {"4":77200.0},
  2925: {"11":79275.0},
  2927: {"12":54750.0},
  2928: {"4":97150.0},
  2929: {"1":213925.0},
  2932: {"4":123750.0},
  2935: {"5":227500.0},
  2941: {"4":64000.0},
  2942: {"4":75500.0},
  2952: {"6":93300.0},
  2954: {"6":172800.0},
  2962: {"4":54250.0},
  2963: {"1":102025.0},
  2967: {"11":54921.49},
  2968: {"6":186350.0},
  2981: {"1":69625.0,"9":69625.0,"11":69625.0},
  2983: {"1":184275.0},
  2997: {"4":92200.0},
  3005: {"5":56900.0},
  3009: {"4":66250.0},
  3010: {"6":90200.0},
  3012: {"4":103550.0},
  3027: {"5":118150.0},
  3035: {"6":71450.0},
  3042: {"5":76750.0},
  3044: {"1":137650.0,"14":137650.0},
  3045: {"1":55850.0,"11":55850.0},
  3047: {"19":92975.0},
  3056: {"1":128475.0,"10":128475.0,"11":128475.0},
  3059: {"19":50150.0},
  3065: {"1":111850.0,"17":51100.0,"19":60750.0},
  3066: {"1":56325.0,"12":56325.0},
  3080: {"9":76075.0,"11":76075.0},
  3082: {"6":101575.0},
  3084: {"0":52225.0},
  3087: {"12":81450.0},
  3094: {"8":100775.0},
  3098: {"1":124875.0,"9":124875.0,"10":124875.0},
  3123: {"9":50650.0,"11":50650.0,"12":50650.0},
  3124: {"6":100350.0},
  3128: {"5":124150.0,"6":124150.0},
  3130: {"4":94125.0},
  3141: {"1":84725.0},
  3145: {"19":66350.0},
  3153: {"19":92775.0},
  3154: {"1":104050.0,"2":104050.0,"19":104050.0},
  3155: {"8":57350.0},
  3167: {"19":78800.0},
  3174: {"12":51150.0},
  3175: {"12":65925.0},
  3179: {"5":52000.0,"16":52000.0},
  3184: {"12":68675.0},
}

// Grouped competitor-price scope attribution, counted once per authoritative scope.
const groupedPriceValues = {"56":83775.0,"93":123500.0,"99":98225.0,"254":49250.0,"259":384900.0,"266":47775.0,"294":1259775.0,"312":204100.0,"428":167700.0,"437":147675.0,"458":79550.0,"461":304750.0,"513":163900.0,"571":154050.0,"596":59500.0,"597":206700.0,"634":382800.0,"661":572825.0,"692":1625050.0,"737":303150.0,"742":51450.0,"749":87175.0,"750":62725.0,"783":72950.0,"787":89925.0,"813":89075.0,"880":296825.0,"995":101575.0,"1019":91325.0,"1044":436275.0,"1077":106075.0,"1111":68875.0,"1140":52750.0,"1165":131175.0,"1177":66525.0,"1247":109875.0,"1378":52475.0,"1379":62475.0,"1392":35850.0,"1404":147900.0,"1406":226650.0,"1408":154350.0,"1409":190475.0,"1410":222275.0,"1411":180050.0,"1445":95025.0,"1523":59250.0,"1530":176650.0,"1546":68250.0,"1577":176675.0,"1646":87225.0,"1684":73125.0,"1697":158725.0,"1715":59775.0,"1758":182550.0,"1800":62950.0,"1805":234200.0,"1851":86200.0,"1855":98050.0,"1972":329475.0,"2017":214325.0,"2103":82825.0,"2169":57300.0,"2210":100550.0,"2240":73250.0,"2241":109525.0,"2255":78375.0,"2288":63425.0,"2290":66600.0,"2316":116300.0,"2330":135725.0,"2347":66900.0,"2359":126650.0,"2361":131325.0,"2364":66425.0,"2379":64525.0,"2416":273000.0,"2433":381575.0,"2473":65550.0,"2476":121575.0,"2482":111925.0,"2499":79450.0,"2530":59225.0,"2546":76450.0,"2629":79725.0,"2653":50050.0,"2698":122950.0,"2755":90975.0,"2775":195875.0,"2811":140300.0,"2829":119200.0,"3047":92975.0,"3059":50150.0,"3065":111850.0,"3145":66350.0,"3153":92775.0,"3154":104050.0,"3167":78800.0,"3179":52000.0}

const tierNames = ['T1 · $100K+', 'T2 · $50K to under $100K', 'T3 · Under $50K']
const review = {
  both: [
    'Quality or experience appeared on <b>110 of 176</b> wins. Lowest price appeared on only <b>14</b>.',
    'Showcase a comparable completed project and confirm schedule fit before offering a discount.'
  ],
  T1: [
    'Price led losses at <b>$12.35M</b>. Quality or experience appeared on <b>39 of 52</b> wins.',
    'Verify scope parity against competing quotes and get manager sign-off below target margin.'
  ],
  T2: [
    'Stalled holds cost <b>$6.85M</b> in lost bids. Schedule fit appeared on <b>53 of 124</b> wins.',
    'Confirm funding, lock a decision date, and commit to a realistic crew schedule.'
  ]
}

/* Preserved exports so app.js & explorer.js stay cleanly wired. */
let imported = null
export function setPricing(value) {
  imported = value
  if (!value) sessionStorage.removeItem('solidPricing')
}
export async function readPricing(file) {
  if (!file.size || file.size > 5000000) throw new Error('Select a nonempty CSV up to 5 MB.')
  const response = await fetch('/pricing', { method: 'POST', body: file })
  if (!response.ok) throw new Error('Could not read the pricing file.')
  const result = await response.json()
  if (result.error) throw new Error(result.error)
  sessionStorage.setItem('solidPricing', JSON.stringify(result))
  setPricing(result)
}
export function pricingLabels() {
  return imported?.labels
}

function matrix(groups, columns) {
  const rows = tierNames.map(tier => {
    const values = groups[tier.slice(0, 2)] || {}
    return [tier, ...columns.map(([key]) => {
      const item = values[key]
      if (!item) return '<span class="muted-cell">No bids</span>'
      return `<button class="explain-label explain-matrix-cell" data-margin-tier="${tier.slice(0, 2)}" data-margin-band="${key}" aria-label="Explain ${tier}, ${key}" title="View explanation"><b>${pct(item.wins / item.count, 1)}</b><span class="explain-cue" aria-hidden="true">↗</span><small class="cell-sub">${num(item.wins)} of ${num(item.count)} won · ${item.dollarRate == null ? '—' : pct(item.dollarRate, 1)} value</small></button>`
    })]
  })
  return table(['Deal size', ...columns.map(([, title]) => title)], rows, 'matrix')
}

function openMethodologyModal(margins, rows) {
  let dlg = document.getElementById('alpha-method-dialog')
  if (!dlg) {
    dlg = document.createElement('dialog')
    dlg.id = 'alpha-method-dialog'
    dlg.className = 'workspace-dialog method-dialog'
    dlg.setAttribute('aria-labelledby', 'method-dialog-title')
    document.body.append(dlg)
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.closest('[data-close-method]')) dlg.close()
    })
  }
  dlg.innerHTML = `<div class="workspace-dialog-head">
      <div><span class="studio-eyebrow">METHODOLOGY</span><h2 id="method-dialog-title">Win rate &amp; margin band definitions</h2></div>
      <button data-close-method aria-label="Close methodology">×</button>
    </div>
    <div class="method-dialog-body">
      <p>Every Salesforce opportunity is counted once using its final Won or Lost outcome. Large-bid tiers group projects by total quoted amount: <b>T1 ($100K+)</b>, <b>T2 ($50K–under $100K)</b>, and <b>T3 (under $50K)</b>.</p>
      <h3>Observed win rates by quoted margin band</h3>
      ${chartNote('Columns compare the recorded quoted gross margin with the project’s minimum and target margin. The main percentage is won projects ÷ all projects in that cell; the value percentage is won quoted dollars ÷ total quoted dollars. Unavailable means the margin band was missing. Click a percentage to inspect the cell’s projects and reasons.')}
      ${matrix(margins, [['Above Target', 'At or above target'], ['Floor to Target', 'Minimum to target'], ['Below Floor', 'Below minimum'], ['Missing', 'Unavailable']])}
    </div>`
  dlg.querySelectorAll('[data-margin-band]').forEach(button=>{
    button.onclick=()=>{
      const {marginTier,marginBand}=button.dataset
      const subset=rows.filter(r=>r.tier===marginTier&&(r.band??'Missing')===marginBand)
      explainGroup(marginTier+' · '+marginBand,subset,rows,'Projects in '+marginTier+' with recorded margin band '+marginBand+'.')
    }
  })
  dlg.showModal()
}

const averageMeasures = [
  ['Quoted amount','amount','Final quoted dollars for each outcome divided by its project count.',money,money],
  ['Quoted margin','margin','Mean of each project’s dollar-weighted quoted gross margin percentage. Each project has equal weight in this comparison.',n=>n.toFixed(1)+'%',n=>n.toFixed(4)],
  ['Points below target','gap','Target margin minus quoted margin, in percentage points. Only projects with a recorded margin gap are included. Positive values indicate a shortfall.',n=>n.toFixed(1)+' pp',n=>n.toFixed(4)],
  ['Scopes per bid','scopeCount','Mean number of distinct work scopes recorded per project.',n=>n.toFixed(1),num]
]

function explainAverage(index, rows) {
  const [label,key,description,format,formatSum]=averageMeasures[index]
  const outcomes=[['Won',1],['Lost',0]].map(([name,outcome])=>{
    const subset=rows.filter(r=>r.won===outcome)
    const recorded=subset.filter(r=>r[key]!=null)
    const sum=recorded.reduce((total,r)=>total+(key==='gap'?-r[key]:r[key]),0)
    return [name,num(recorded.length),num(subset.length-recorded.length),formatSum(sum),recorded.length?format(sum/recorded.length):'—']
  })
  showExplanation(label,`<p>${description}</p>
    ${table(['Outcome','Projects included','Missing values','Sum','Mean (sum ÷ included)'],outcomes)}
    <p class="chart-caption">Calculated from the currently selected Alpha tier. The displayed means are rounded. The outcome comparison describes observed projects; it does not isolate the effect of margin or scope on winning.</p>`)
}

// Labels, interpretations and follow-up prompts for every CRM reason in the snapshot.
const reasonCopy = [
  ['Customer used in-house crew','The customer assigned work to its own employees.','Internal capacity may have displaced an outside bid.','Ask when their crew needs overflow support.'],
  ['Regular subcontractor selected','The customer chose its usual subcontractor.','An incumbent relationship may have influenced the award.','Confirm the incumbent and where Solid can offer a better fit.'],
  ['Materials supplied by others','Another party supplied the materials.','The requested scope may have changed or been split.','Confirm material responsibility and reprice the remaining work.'],
  ['No reason recorded','The CRM record has no documented reason for the scope.','Incomplete recordkeeping leaves the actual decision unknown.','Contact the customer and log the confirmed reason.'],
  ['No decision after 60 days','The quote remained undecided for at least 60 days.','The buying timeline stalled or follow-up was incomplete.','Confirm the decision owner and set a dated follow-up.'],
  ['Another general contractor won','A different general contractor was selected.','The original customer may have lost the overall project.','Identify the winning contractor and check subcontract opportunities.'],
  ['On hold without explanation','The project was paused without a documented reason, customer feedback or follow-up date.','The CRM tag records a stall; funding, pricing or competition may still need investigation.','Contact the estimator and confirm the hold reason and next decision date.'],
  ['Financing fell through','Funding for the project was withdrawn or unavailable.','The owner may have been unable to proceed with the award.','Verify financing before investing in a revised estimate.'],
  ['Over the owner’s budget','The proposed work exceeded the owner’s available budget.','The project may require scope or budget changes.','Confirm the budget and offer priced scope alternatives.'],
  ['Selected for experience','The customer cited Solid’s relevant project experience.','Past delivery may have influenced confidence in Solid.','Share comparable project references in future bids.'],
  ['Selected for Solid’s schedule','The customer cited Solid’s proposed work schedule.','Crew availability or sequencing may have influenced the decision.','Validate the promised start date and crew availability.'],
  ['Selected for quality','The customer cited Solid’s quality of work.','Confidence in workmanship may have influenced selection.','Include evidence of quality from comparable projects.'],
  ['Fit the customer’s schedule','Solid’s availability matched the customer’s required timing.','Timing and coordination may have influenced the award.','Confirm milestones and communicate available crew dates.'],
  ['Issues on a previous project','The customer reported concerns from a prior Solid project.','Past delivery or service issues may have reduced confidence.','Review the previous issue and agree a corrective action.'],
  ['Lowest bid','Solid was recorded as the lowest-priced bidder.','Price competitiveness may have influenced selection.','Check scope parity and verify the quoted margin.'],
  ['Only bidder','Solid was recorded as the sole bidder.','Limited competition may have helped secure the award.','Confirm how the opportunity was sourced.'],
  ['Price 10% above competitors','Solid’s quote was recorded as 10% higher than competing quotes.','The quoted scope or cost structure may differ from competitors.','Compare like-for-like scope and labor assumptions.'],
  ['Price 15% above competitors','Solid’s quote was recorded as 15% higher than competing quotes.','The price difference may have affected the decision.','Review competitor scope and value-engineering options.'],
  ['Price 5% above competitors','Solid’s quote was recorded as 5% higher than competing quotes.','A modest pricing gap may have mattered to the customer.','Check scope parity and ask which items drove the decision.'],
  ['Price more than 15% above competitors','Solid’s quote was recorded as more than 15% above competing quotes.','The gap may reflect pricing, exclusions or different scope.','Obtain a comparable quote and review major cost drivers.'],
  ['Unable to reach customer','The team could not reach the customer to review the quote.','The decision and customer feedback remain unconfirmed.','Verify contact details and agree a follow-up channel.']
]
const positiveReasons = new Set([9,10,11,12,14,15])
const tip = html => `data-tip="${esc(html)}"`
const question = text => `<div class="alpha-question"><span>Business question</span><strong>${esc(text)}</strong></div>`
const questionIcons = { 'Top loss reasons':'pie', 'Top win drivers':'bars', 'Quote size vs. margin gap':'scatter', 'What the numbers show':'bars', 'How to win more':'target', 'Won vs. lost averages':'compare', 'Win rate across all deal sizes':'trend' }
const questionPanel = (text, title, body, extra = '') => panel(title, question(text) + body, extra, questionIcons[title])
const dollars = n => '$' + n.toLocaleString('en-US', {maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0})

const groupedReasons = {
  quality: { label: 'Quality or experience', ids: [9,11], won: true },
  price: { label: 'Price above competitors', ids: [16,17,18,19], won: false }
}
const tierLabels = {both:'All $50K+',T1:'T1 · $100K+',T2:'T2 · $50K–under $100K'}
function cohortRows(rows, key) {
  return rows.filter(r=>key==='both'?['T1','T2'].includes(r.tier):r.tier===key)
}
function reasonSelection(key, won) {
  return groupedReasons[key] || {label:reasonCopy[Number(key)][0],ids:[Number(key)],won}
}
function matchingProjects(rows, tier, key, won) {
  const reason = reasonSelection(key,won)
  const cohort = cohortRows(rows,tier).filter(r=>Boolean(r.won)===reason.won)
  const projects = cohort.filter(r=>key==='price'
    ? Object.hasOwn(groupedPriceValues,r.id)
    : reason.ids.some(id=>Object.hasOwn(projectReasons[r.id] || {},id)))
  const attributed = r=>reason.won?r.amount:key==='price'?groupedPriceValues[r.id]:projectReasons[r.id][reason.ids[0]]
  return {reason,cohort,projects,attributed}
}
function drillTrigger(key, won) {
  return `data-drill-reason="${key}" data-drill-won="${won?1:0}" aria-haspopup="dialog" aria-pressed="false"`
}
function highlightReason(rows, won, tuple) {
  const label = tuple[0]
  const group = Object.entries(groupedReasons).find(([,reason])=>reason.label===label && reason.won===won)
  const selection = group?.[0] ?? String(reasonCopy.findIndex(([name])=>name===label))
  const text = won ? `${tuple[1]} of ${rows.filter(r=>r.won).length} wins` : dollars(tuple[2])
  return `<button type="button" class="alpha-highlight-trigger" ${drillTrigger(selection,won)}><span>${won?'Leading combined driver':'Largest grouped reason'}<b>${esc(label)}</b></span><strong>${text} <span aria-hidden="true">↗</span></strong></button>`
}

function reasonItems(rows, won) {
  const items = new Map()
  for (const r of rows.filter(r => Boolean(r.won) === won)) {
    for (const [id, value] of Object.entries(projectReasons[r.id] || {})) {
      const item = items.get(id) || { id: Number(id), count: 0, value: 0, quoted: 0 }
      item.count++
      item.value += value
      item.quoted += r.amount
      items.set(id, item)
    }
  }
  return [...items.values()].sort((a,b) => won ? Number(positiveReasons.has(b.id))-Number(positiveReasons.has(a.id)) || b.count-a.count : b.value-a.value)
}

const lossColors = [
  '#b91c1c','#475569','#0f766e','#e11d48','#64748b','#059669',
  '#991b1b','#334155','#047857','#f43f5e','#94a3b8','#10b981',
  '#be123c','#1e293b','#115e59','#fb7185','#64748b','#34d399',
  '#ef4444','#0f172a','#14b8a6'
]

function lossDonut(items, total) {
  const attributed = items.reduce((sum,item)=>sum+item.value,0)
  let angle = -Math.PI/2
  const polar = (r,a) => `${(190+r*Math.cos(a)).toFixed(3)} ${(190+r*Math.sin(a)).toFixed(3)}`
  const slices = items.map(item=>{
    const sweep = attributed ? 2*Math.PI*item.value/attributed : 0
    if (sweep <= 0) return ''
    const gap = Math.min(.024,sweep*.14)
    const start = angle+gap/2, end=angle+sweep-gap/2, mid=angle+sweep/2
    angle += sweep
    const large = end-start>Math.PI ? 1 : 0
    const path = `M ${polar(139,start)} A 139 139 0 ${large} 1 ${polar(139,end)} L ${polar(100,end)} A 100 100 0 ${large} 0 ${polar(100,start)} Z`
    const label = reasonCopy[item.id][0]
    return `<g class="alpha-donut-slice" tabindex="0" role="button" aria-label="${esc(label)}, ${dollars(item.value)}, ${pct(item.value/total,2)}, ${item.count} bids" ${drillTrigger(item.id,false)} data-loss-id="${item.id}" data-loss-value="${dollars(item.value)}" data-loss-detail="${pct(item.value/total,2)} · ${item.count} bids" data-loss-label="${esc(label)}" style="--slice-x:${(7*Math.cos(mid)).toFixed(2)}px;--slice-y:${(7*Math.sin(mid)).toFixed(2)}px">
      <path d="${path}" fill="transparent" class="alpha-donut-hit"/>
      <g class="alpha-donut-art"><path d="${path}" fill="${lossColors[item.id]}" class="alpha-donut-depth" transform="translate(0 5)"/>
      <path d="${path}" fill="${lossColors[item.id]}" stroke="${lossColors[item.id]}" stroke-width=".6" stroke-linejoin="round"/>
      <path d="M ${polar(132,start)} A 132 132 0 ${large} 1 ${polar(132,end)}" fill="none" stroke="white" stroke-opacity=".25" stroke-width="4" stroke-linecap="round"/></g>
    </g>`
  }).join('')
  return `<div class="alpha-donut" data-loss-total="$${(total/1e6).toFixed(1)}M" aria-label="All recorded loss reasons">
    <svg viewBox="0 0 380 380" class="alpha-donut-svg" aria-label="Loss reason attributed value distribution">
      <circle cx="190" cy="190" r="153" class="alpha-donut-rim"/>
      <circle cx="190" cy="190" r="95" class="alpha-donut-inner"/>
      ${slices}
    </svg>
    <div class="alpha-donut-center" aria-live="polite"><span data-donut-label>Total lost</span><strong data-donut-value>$${(total/1e6).toFixed(1)}M</strong><span data-donut-detail>Quoted value</span></div>
  </div>
  <p class="alpha-donut-note">Slice sizes represent recorded reason dollars. A scope can have multiple reasons, so displayed shares use total lost value and may overlap.</p>`
}

function alphaBar(percent, kind) {
  return `<div class="alpha-bar-track" aria-hidden="true"><div class="alpha-bar-fill alpha-bar-${kind}" style="--bar-width:${Math.max(0,Math.min(100,percent))}%"></div></div>`
}

function alphaScatter(points) {
  if (!points.length) return '<p>No matching bids with margin data.</p>'
  const W=780,H=365,left=82,right=24,top=25,bottom=64
  const width=W-left-right,height=H-top-bottom
  const minX=Math.min(50000,...points.map(p=>p.x)),maxX=Math.max(150000,...points.map(p=>p.x))
  const minY=Math.max(-45,Math.min(-25,Math.floor(Math.min(...points.map(p=>p.y))/5)*5))
  const maxY=Math.min(40,Math.max(15,Math.ceil(Math.max(...points.map(p=>p.y))/5)*5))
  const x=v=>left+Math.log10(v/minX)/Math.log10(maxX/minX)*width
  const y=v=>top+(maxY-Math.max(minY,Math.min(maxY,v)))/(maxY-minY)*height
  const zero=y(0)
  const xTicks=[50000,100000,200000,400000,800000,1500000].filter(t=>t>=minX&&t<=maxX)
  const yTicks=[minY,Math.round(minY/10)*5,0,maxY]
  return `<div class="svg-mini-legend"><span><i style="background:var(--emerald)"></i>Won bid</span><span><i style="background:var(--solid)"></i>Lost bid</span><span>Dashed line = target margin</span></div>
    <div class="alpha-scatter-scroll"><svg viewBox="0 0 ${W} ${H}" class="alpha-scatter" aria-label="Large bids quote size versus margin gap">
    <rect x="${left}" y="${top}" width="${width}" height="${zero-top}" rx="5" fill="var(--emerald)" fill-opacity=".08"/>
    <rect x="${left}" y="${zero}" width="${width}" height="${top+height-zero}" rx="5" fill="var(--solid)" fill-opacity=".07"/>
    ${[...new Set(yTicks)].map(t=>`<line x1="${left}" y1="${y(t)}" x2="${W-right}" y2="${y(t)}" class="${t===0?'chart-ref':'chart-grid'}"/><text x="${left-9}" y="${y(t)+5}" text-anchor="end" class="chart-axis">${t>0?'+':''}${t} pp</text>`).join('')}
    ${xTicks.map(t=>`<line x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${top+height}" class="chart-grid"/><text x="${x(t)}" y="${H-33}" text-anchor="middle" class="chart-axis">${t>=1e6?'$'+(t/1e6)+'M':'$'+(t/1000)+'K'}</text>`).join('')}
    ${[...points].sort((a,b)=>Number(a.won)-Number(b.won)).map(p=>`<circle cx="${x(p.x)}" cy="${y(p.y)}" r="${p.won?6:5}" fill="${p.won?'var(--emerald)':'var(--solid)'}" class="scatter-dot" tabindex="0" role="button" aria-label="${esc(p.label)}" data-alpha-project="${p.id}" ${tip(`<b>${esc(p.label)}</b><br>${dollars(p.x)} · ${p.y>0?'+':''}${p.y.toFixed(1)} pp<br>${p.won?'Won':'Lost'} · Click to inspect`)}/>`).join('')}
    <text x="${left+width/2}" y="${H-5}" text-anchor="middle" class="chart-axis-title">Total quoted amount (log scale)</text>
    <text x="17" y="${top+height/2}" text-anchor="middle" transform="rotate(-90 17 ${top+height/2})" class="chart-axis-title">Margin vs target (pp)</text>
    </svg></div>`
}

function reasonList(rows, won, total, highlight) {
  const items = reasonItems(rows, won)
  const count = rows.filter(r => Boolean(r.won) === won).length
  return `<div class="alpha-highlight">${highlight}</div>
    ${won?'':lossDonut(items,total)}
    <div class="alpha-list-head"><b>Showing all ${items.length} ${won ? 'recorded labels' : 'reasons'}</b><span>Click to inspect projects</span></div>
    <div class="alpha-reason-list" tabindex="0" aria-label="${won ? 'All win drivers and recorded tags' : 'All loss reasons'}">
    ${items.map(item => {
      const [label, meaning, why, next] = reasonCopy[item.id]
      const mixed = item.id !== 3 && positiveReasons.has(item.id) !== won
      const share = total ? item.value / total : 0
      const explanation = `<b>${esc(label)}</b><br>${esc(meaning)}<br><br><b>Why it appears</b><br>${esc(mixed ? 'This tag conflicts with the final project outcome. It may reflect another scope or a legacy CRM entry. ' + why : why)}<br><br><b>Breakdown</b><br>${item.count} bids · ${dollars(item.quoted/item.count)} average bid<br>${pct(share,2)} of ${won?'won':'lost'} quoted value in this filter<br><br><b>Next check</b><br>${esc(next)}`
      return `<div class="alpha-reason ${won?'alpha-win-reason':'alpha-loss-reason'}" tabindex="0" role="button" ${drillTrigger(item.id,won)} ${won?'':'data-loss-row="'+item.id+'"'} ${tip(explanation)}><div class="alpha-reason-title"><b>${won?'':'<i class="alpha-reason-swatch" style="background:'+lossColors[item.id]+'"></i>'}${esc(label)}</b>${mixed ? '<small>Mixed outcome tag</small>' : ''}</div><div class="alpha-reason-metrics"><strong>${won ? `${item.count} of ${count}` : dollars(item.value)}</strong><span>${won ? pct(item.count/count,1) : `${pct(share,2)} · ${item.count} projects`}</span></div>${won?alphaBar(100*item.count/count,'win'):''}</div>`
    }).join('')}</div>
    ${chartNote(won?'Win drivers count unique won bids. Mixed outcome tags and missing reasons are retained for review. Dollar shares use the full quoted value of matching wins.':'Lost dollars are attributed to recorded quote scopes, with unique project counts. A scope can carry several reasons, so shares can overlap and exceed 100% in total.')}`
}

function snapshot(r) {
  const reasons = Object.entries(projectReasons[r.id] || {}).sort((a,b)=>b[1]-a[1])
  const primary = r.won ? reasons.find(([id])=>positiveReasons.has(Number(id))) : reasons[0]
  const labels = primary ? reasonCopy[Number(primary[0])][0] : 'No confirmed driver recorded'
  return `<div class="alpha-snapshot-head"><span class="outcome-pill ${r.won?'won':'lost'}">${r.won?'Won':'Lost'}</span><button type="button" data-close-snapshot aria-label="Close project snapshot">×</button></div>
    <h3>Project Snapshot</h3><h4>${esc(r.name || 'Unnamed project')}</h4>
    <dl><div><dt>Quoted amount</dt><dd>${dollars(r.amount)}</dd></div><div><dt>Quoted margin / target margin</dt><dd>${r.margin==null?'—':r.margin.toFixed(2)+'%'} / ${r.target==null?'—':r.target.toFixed(2)+'%'}<small>${r.gap==null?'Gap unavailable':(r.gap>0?'+':'')+r.gap.toFixed(4)+' pp'}</small></dd></div><div><dt>Number of scopes</dt><dd>${r.scopeCount}</dd></div><div><dt>${r.won?'Recorded win driver':'Primary recorded loss reason'}</dt><dd>${esc(labels)}</dd></div></dl>
    ${chartNote(r.won?'One recorded win driver is shown. Multiple drivers may apply.':'Primary reason is the recorded reason associated with the most quoted scope dollars.')}`
}

function filteredProjects(projects, search, sort) {
  const term = search.trim().toLocaleLowerCase()
  const matches = projects.filter(r=>[r.name,r.customer,...(r.scopes || [])].some(value=>String(value || '').toLocaleLowerCase().includes(term)))
  const compareName = (a,b)=>String(a.name || '').localeCompare(String(b.name || ''))
  const comparators = {
    high: (a,b)=>b.amount-a.amount,
    low: (a,b)=>a.amount-b.amount,
    margin: (a,b)=>(b.gap??-Infinity)-(a.gap??-Infinity),
    name: compareName
  }
  return matches.sort((a,b)=>comparators[sort](a,b)||compareName(a,b)||a.id-b.id)
}
const marginText = n=>n==null?'—':n.toFixed(2)+'%'
const gapText = n=>n==null?'Gap unavailable':(n>0?'+':'')+n.toFixed(4)+' pp'
function recordedReasonIds(r) {
  return Object.keys(projectReasons[r.id] || {}).map(Number)
}
function projectTableRows(projects, selection) {
  return projects.map(r=>{
    const tags=recordedReasonIds(r).map(id=>`<span class="alpha-drill-tag ${selection.reason.ids.includes(id)?'is-matching':''}">${esc(reasonCopy[id][0])}</span>`).join('')
    return `<tr data-drill-project="${r.id}" class="alpha-drill-project">
      <td><button type="button" class="alpha-drill-project-name" aria-expanded="false">${esc(r.name || 'Unnamed project')} <span aria-hidden="true">↗</span></button>${r.customer?`<small>${esc(r.customer)}</small>`:''}</td>
      <td class="alpha-drill-numeric"><b>${dollars(r.amount)}</b>${!selection.reason.won?`<small>${dollars(selection.attributed(r))} attributed</small>`:''}</td>
      <td><b class="alpha-drill-numeric">${marginText(r.margin)} / ${marginText(r.target)}</b><span class="alpha-gap-badge ${r.gap==null?'':r.gap<0?'below':'above'}">${gapText(r.gap)}</span></td>
      <td class="alpha-drill-numeric">${r.scopeCount??'—'}</td>
      <td><div class="alpha-drill-tags">${tags || '<span>Not recorded</span>'}</div></td>
    </tr>`
  }).join('')
}
function projectCsv(projects, selection) {
  const cell = value=>{
    let str=String(value??'')
    if (typeof value==='string' && /^[=+@-]/.test(str)) str="'"+str
    return '"'+str.replaceAll('"','""')+'"'
  }
  const headings=['Project','Account','Outcome','Tier','Quoted amount','Quoted margin (%)','Target margin (%)','Margin gap (pp)','Scopes','Scope names','Selected reason or driver','Attributed value','Recorded reasons or drivers']
  const lines=projects.map(r=>[r.name,r.customer,r.won?'Won':'Lost',r.tier,r.amount,r.margin,r.target,r.gap,r.scopeCount,(r.scopes || []).join('; '),selection.reason.label,selection.attributed(r),recordedReasonIds(r).map(id=>reasonCopy[id][0]).join('; ')])
  return [headings,...lines].map(line=>line.map(cell).join(',')).join('\r\n')
}

function tierRates(tiers, key, selected) {
  const countTip = 'Bids won = number of won projects divided by all closed projects in this group.'
  const valueTip = 'Dollars won = quoted value of won projects divided by total quoted value in this group.'
  const groups = key === 'both' ? [['Selected · All $50K+',selected],...tiers] : tiers
  return `<div class="legend"><span ${tip(countTip)}><i class="dot teal"></i>Bids won</span><span ${tip(valueTip)}><i class="dot navy"></i>Dollars won</span></div>` + groups.map(([name, bids])=>{
    const [n,rate,won,lost] = totals(bids)
    const dollarRate = won/(won+lost)
    const active = name.startsWith('Selected') || name.startsWith(key)
    const wonCount=bids.filter(r=>r.won).length
    return `<div class="alpha-rate-group ${active?'alpha-rate-active':''}" tabindex="0" ${tip(`<b>${esc(name)}</b><br>${num(wonCount)} won · ${num(n-wonCount)} lost<br>Won: ${dollars(won)}<br>Lost: ${dollars(lost)}<br>Total quoted: ${dollars(won+lost)}<br><br>${countTip}<br>${valueTip}`)}><div class="alpha-rate-heading"><b>${esc(name)}</b><span>${num(n)} bids${active?' · Selected':''}</span></div><div class="alpha-rate-bars"><div><div class="alpha-rate-value"><span>Bids won</span><b>${pct(rate,1)}</b></div>${alphaBar(rate*100,'win')}</div><div><div class="alpha-rate-value"><span>Dollars won</span><b>${pct(dollarRate,1)}</b></div>${alphaBar(dollarRate*100,'value')}</div></div></div>`
  }).join('')
}

function evidence(data, key, rows) {
  const { won, lost, amount, lossReasons, winReasons, averages, missingTargets } = data[key]
  const count = won + lost
  const [size, margin, gap, scopes] = averages
  const tiers = tierNames.map(name => [name, rows.filter(r => r.tier === name.slice(0, 2))])
  const selected = cohortRows(rows,key)
  const wonValue = selected.filter(r=>r.won).reduce((sum,r)=>sum+r.amount,0)
  const scatterPts = selected.filter(r => r.gap != null && r.amount > 0).map(r => ({
    id: r.id, x: r.amount, y: r.gap, won: r.won, label: r.name || 'Project'
  }))
  const gaps = scatterPts.map(p=>p.y)
  const minGap = Math.max(-45,Math.min(-25,Math.floor(Math.min(...gaps)/5)*5))
  const maxGap = Math.min(40,Math.max(15,Math.ceil(Math.max(...gaps)/5)*5))
  const additional = [
    ['Target margin','target','Average recorded target gross margin for each outcome.',n=>n.toFixed(1)+'%'],
    ['Quote revisions','revisions','Average number of recorded quote revisions per project.',n=>n.toFixed(1)],
    ['Days to close','days','Average recorded days from quote to close.',n=>n.toFixed(1)]
  ]
  const mean = (outcome,field) => {
    const values = selected.filter(r=>r.won===outcome && r[field]!=null).map(r=>r[field])
    return values.length ? values.reduce((a,b)=>a+b,0)/values.length : null
  }
  return question('How are large bids performing?') + cards([
    ['Projects', num(count), `${won} won · ${lost} lost`, '', 'Unique closed projects in the selected quote-size tier.', 'projects'],
    ['Win rate', pct(won / count, 1), 'Share of bids won', 'success', `${won} won ÷ ${count} total bids × 100.`, 'percent'],
    ['Lost value', compactMoney(amount), money(amount) + ' missed value', 'risk', 'Sum of final quoted amounts for lost projects in the selected tier.', 'loss'],
    ['Avg. winning bid', money(size[0]), money(size[1]) + ' avg. loss', '', 'Won quoted dollars ÷ won projects. Average loss uses lost dollars ÷ lost projects.', 'gavel']
  ]) +
  pair(
    questionPanel('Why are large bids lost?','Top loss reasons', reasonList(selected,false,amount,highlightReason(selected,false,lossReasons[0]))),
    questionPanel('What helps Solid win large bids?','Top win drivers',reasonList(selected,true,wonValue,highlightReason(selected,true,winReasons[0])))
  ) +
  questionPanel('How does our quoted margin compare with target as bid size increases?','Quote size vs. margin gap',
    `<div class="alpha-margin-guide"><div><b>+${maxGap} pp · Above target</b><span>Higher quoted profit cushion</span></div><div><b>0 pp · At target</b><span>Quoted margin equals target</span></div><div><b>−${Math.abs(minGap)} pp · Below target</b><span>Lower margin / discounted bid</span></div></div>`+
    chartNote('Percentage points (pp) measure the difference between two percentages. Each point is one project. The quote axis uses a logarithmic scale; extreme gaps may be clipped at the chart bounds.')+
    alphaScatter(scatterPts)+`<small class="chart-caption">${num(scatterPts.length)} of ${num(count)} projects plotted. Click a point to view its Project Snapshot.</small><div id="alpha-snapshot" class="alpha-snapshot" hidden aria-live="polite"></div>`) +
  pair(
    questionPanel('What patterns stand out in the selected bids?','What the numbers show',review[key][0]+`<p>Won quoted value: <b>${money(wonValue)}</b> · Dollar win rate: <b>${pct(wonValue/(wonValue+amount),1)}</b>.</p><p>Average lost bid is <b>${(size[1]/size[0]).toFixed(2)}×</b> the average won bid.</p>`,'why'),
    questionPanel('What should sales and estimating check next?','How to win more',review[key][1]+`<p>Review the leading loss reasons with the estimator, document the customer’s feedback and assign a follow-up date.</p>`,'next')
  ) +
  pair(
    questionPanel('How do winning and losing bids differ?','Won vs. lost averages',chartNote('Average per closed project in the selected bid size. Hover for metric definitions or click the original measures for calculation details.')+
      table(['Measure','Won','Lost'],[size,margin,gap.map(n=>-n),scopes].map((values,i)=>[
        `<button class="explain-label" data-average="${i}" ${tip(averageMeasures[i][2])}>${averageMeasures[i][0]}<span class="explain-cue" aria-hidden="true">↗</span></button>`,...values.map(averageMeasures[i][3])
      ]).concat(additional.map(([label,field,description,format])=>[
        `<span tabindex="0" ${tip(description)}>${label}</span>`,...[1,0].map(outcome=>{const value=mean(outcome,field);return value==null?'—':format(value)})
      ]))) + (missingTargets ? `<small class="chart-caption">${num(missingTargets)} bids without a recorded target margin.</small>` : '')),
    questionPanel('How does conversion vary by deal size?','Win rate across all deal sizes',chartNote('Compare the share of projects won with the share of quoted dollars won. The current selection is highlighted against all deal-size tiers.')+tierRates(tiers,key,selected))
  )
}

export function alpha({ alphaData, rows }) {
  $('#page').innerHTML = `<div class="alpha-toolbar">
      <div class="tier-controls has-sliding-pill" id="alpha-tier-pills" role="group" aria-label="Project size filter">
        <button data-tier="both">All $50K+ bids</button>
        <button data-tier="T1">$100K+ (T1)</button>
        <button data-tier="T2">$50K–$100K (T2)</button>
      </div>
      <button type="button" class="method-btn" id="alpha-methodology">View methodology</button>
    </div>
    <div id="evidence"></div>
    <dialog id="alpha-drill-dialog" class="alpha-drill-dialog workspace-dialog" aria-labelledby="alpha-drill-title">
      <div class="alpha-drill-header">
        <div class="alpha-drill-heading"><div><div class="alpha-drill-badges" data-drill-badges></div><h2 id="alpha-drill-title"></h2><p data-drill-count></p></div><button type="button" data-drill-close aria-label="Close project drill-down">×</button></div>
        <div class="alpha-drill-kpis" data-drill-kpis></div>
        <p class="alpha-drill-attribution" data-drill-attribution></p>
      </div>
      <div class="alpha-drill-controls">
        <label class="alpha-drill-search">Search projects<input type="search" data-drill-search placeholder="Search project, account, or scope..."></label>
        <label>Sort by<select data-drill-sort><option value="high">Highest quoted value</option><option value="low">Lowest quoted value</option><option value="margin">Margin vs target (highest first)</option><option value="name">Project name A–Z</option></select></label>
        <label>Deal size<select data-drill-tier><option value="both">All $50K+</option><option value="T1">$100K+ (T1)</option><option value="T2">$50K–$100K (T2)</option></select></label>
        <button type="button" data-drill-export>Export CSV ↓</button>
      </div>
      <div class="alpha-drill-results" aria-live="polite" data-drill-results></div>
      <div class="alpha-drill-table-scroll">
        <table class="alpha-drill-table"><thead><tr><th scope="col">Project / opportunity</th><th scope="col">Quoted amount</th><th scope="col">Quoted / target margin</th><th scope="col">Scopes</th><th scope="col">Recorded reasons / drivers</th></tr></thead><tbody data-drill-body></tbody></table>
      </div>
    </dialog>`

  const bar = $('#alpha-tier-pills')
  const buttons = bar.querySelectorAll('[data-tier]')
  const box = $('#evidence')
  const dialog = $('#alpha-drill-dialog')
  const search = dialog.querySelector('[data-drill-search]')
  const sort = dialog.querySelector('[data-drill-sort]')
  const tier = dialog.querySelector('[data-drill-tier]')
  const tbody = dialog.querySelector('[data-drill-body]')
  const exportButton = dialog.querySelector('[data-drill-export]')
  let currentTier = 'both'
  let drill = null
  let selection = null
  let visibleProjects = []

  function markDrillSelection() {
    box.querySelectorAll('[data-drill-reason]').forEach(target=>{
      const active = Boolean(drill && target.dataset.drillReason===drill.key && target.dataset.drillWon===String(Number(drill.won)))
      target.setAttribute('aria-pressed',String(active))
      target.classList.toggle('is-drill-selected',active)
    })
  }

  function renderDrillRows() {
    visibleProjects = filteredProjects(selection.projects,search.value,sort.value)
    dialog.querySelector('[data-drill-results]').textContent = `Showing ${num(visibleProjects.length)} of ${num(selection.projects.length)} matching projects`
    tbody.innerHTML = projectTableRows(visibleProjects,selection) || `<tr><td colspan="5" class="alpha-drill-empty">${selection.projects.length?'No projects match your search. Try another project, account or scope.':'No matching projects in this deal-size tier.'}</td></tr>`
    dialog.querySelector('.alpha-drill-table-scroll').scrollTop = 0
    exportButton.disabled = !visibleProjects.length
  }

  function renderDrill() {
    selection = matchingProjects(rows,currentTier,drill.key,drill.won)
    const {reason,cohort,projects,attributed} = selection
    const quoted = projects.reduce((sum,r)=>sum+r.amount,0)
    const attributedValue = projects.reduce((sum,r)=>sum+attributed(r),0)
    const outcome = reason.won?'won':'lost'
    dialog.dataset.outcome = outcome
    dialog.querySelector('[data-drill-badges]').innerHTML = `<span class="outcome-pill ${outcome}">${outcome.toUpperCase()}</span><span class="alpha-drill-tier-badge">${tierLabels[currentTier]}</span>`
    dialog.querySelector('#alpha-drill-title').textContent = reason.label
    dialog.querySelector('[data-drill-count]').textContent = `Showing ${num(projects.length)} of ${num(cohort.length)} ${outcome} projects — ${reason.label}`
    dialog.querySelector('[data-drill-kpis]').innerHTML = [
      ['Matching projects',num(projects.length)],
      ['Total quoted value',dollars(quoted)],
      ['Average bid size',projects.length?dollars(quoted/projects.length):'—']
    ].map(([label,value])=>`<div><span>${label}</span><strong>${value}</strong></div>`).join('')
    dialog.querySelector('[data-drill-attribution]').textContent = reason.won
      ? 'A won project can have several recorded drivers. Each matching project is counted once.'
      : `Attributed lost value: ${dollars(attributedValue)}. A project can carry overlapping loss reasons, so attributed values may overlap across reasons.`
    tier.value = currentTier
    markDrillSelection()
    renderDrillRows()
  }

  function openDrill(target) {
    drill = {key:target.dataset.drillReason,won:target.dataset.drillWon==='1',trigger:target}
    search.value = ''
    sort.value = 'high'
    renderDrill()
    const tooltip = $('#solid-tip')
    if (tooltip) tooltip.hidden = true
    dialog.showModal()
    updateDonut(null)
    search.focus({preventScroll:true})
  }

  dialog.addEventListener('close',()=>{
    const trigger = drill?.trigger
    drill = null
    markDrillSelection()
    updateDonut(null)
    if (trigger?.isConnected) trigger.focus({preventScroll:true})
    else buttons.forEach(button=>{if(button.dataset.tier===currentTier)button.focus({preventScroll:true})})
  })
  dialog.querySelector('[data-drill-close]').onclick = ()=>dialog.close()
  search.addEventListener('input',renderDrillRows)
  sort.addEventListener('change',renderDrillRows)
  tier.addEventListener('change',()=>select(tier.value))
  exportButton.onclick = ()=>{
    const blob = new Blob(['\uFEFF',projectCsv(visibleProjects,selection)],{type:'text/csv;charset=utf-8'})
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `alpha-${currentTier}-${selection.reason.label.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-')}.csv`
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  tbody.addEventListener('click',event=>{
    const previous = tbody.querySelector('[data-drill-snapshot]')
    if (event.target.closest('[data-close-snapshot]')) {
      const projectRow = previous?.previousElementSibling
      previous?.remove()
      projectRow?.querySelector('button')?.setAttribute('aria-expanded','false')
      projectRow?.querySelector('button')?.focus()
      return
    }
    const row = event.target.closest('[data-drill-project]')
    if (!row) return
    const alreadyOpen = previous?.previousElementSibling===row
    previous?.previousElementSibling?.querySelector('button')?.setAttribute('aria-expanded','false')
    previous?.remove()
    if (alreadyOpen) return
    const project = visibleProjects.find(r=>r.id===Number(row.dataset.drillProject))
    row.insertAdjacentHTML('afterend',`<tr data-drill-snapshot><td colspan="5"><div class="alpha-snapshot">${snapshot(project)}</div></td></tr>`)
    row.querySelector('button').setAttribute('aria-expanded','true')
    row.nextElementSibling.scrollIntoView({block:'nearest',behavior:'smooth'})
  })

  function select(key, animate = true) {
    currentTier = key
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tier === key)))
    syncSlidingPill(bar, 'button[aria-pressed="true"]', 'x')
    if (animate) box.classList.remove('view-enter')
    const tooltip = $('#solid-tip')
    if (tooltip) tooltip.hidden = true
    box.innerHTML = evidence(alphaData, key, rows)
    const subset = cohortRows(rows,key)
    if (drill && dialog.open) renderDrill()
    box.querySelectorAll('[data-average]').forEach(button=>{
      button.onclick=()=>explainAverage(Number(button.dataset.average),subset)
    })
    const updateHero = () => {
      if (!box.isConnected) return
      const hero = $('#page-brief .decision-hero')
      if (!hero) return
      const {won,lost,amount} = alphaData[key]
      hero.querySelector('h1').textContent = `${won} wins from ${won+lost} bids ${key==='both'?'of $50K+':key==='T1'?'of $100K+':'of $50K–under $100K'}.`
      hero.querySelector('p').textContent = `${lost} lost bids total ${money(amount)} in missed revenue.`
    }
    if (animate) updateHero()
    else queueMicrotask(updateHero)
    if (animate) {
      void box.offsetWidth
      box.classList.add('view-enter')
    }
  }
  function inspect(point) {
    const project = rows[Number(point.dataset.alphaProject)]
    const card = box.querySelector('#alpha-snapshot')
    box.querySelectorAll('[data-alpha-project]').forEach(dot=>dot.setAttribute('aria-pressed',String(dot===point)))
    card.innerHTML = snapshot(project)
    card.hidden = false
    card.scrollIntoView({block:'nearest',behavior:'smooth'})
  }
  function updateDonut(target) {
    const donut = box.querySelector('.alpha-donut')
    if (!donut) return
    const id = target?.dataset.lossId ?? target?.dataset.lossRow ?? (dialog.open && drill && !drill.won ? drill.key : null)
    const slice = id == null ? null : donut.querySelector(`[data-loss-id="${id}"]`)
    donut.querySelectorAll('.alpha-donut-slice').forEach(item=>item.classList.toggle('is-active',item===slice))
    box.querySelectorAll('[data-loss-row]').forEach(item=>item.classList.toggle('is-active',item.dataset.lossRow===id))
    donut.classList.toggle('has-selection',Boolean(slice))
    donut.querySelector('[data-donut-label]').textContent = slice?.dataset.lossLabel || 'Total lost'
    donut.querySelector('[data-donut-value]').textContent = slice?.dataset.lossValue || donut.dataset.lossTotal
    donut.querySelector('[data-donut-detail]').textContent = slice?.dataset.lossDetail || 'Quoted value'
  }
  box.addEventListener('pointerover',event=>{
    const target=event.target.closest('[data-loss-id],[data-loss-row]')
    if (target) updateDonut(target)
  })
  box.addEventListener('pointerout',event=>{
    const target=event.target.closest('[data-loss-id],[data-loss-row]')
    if (target && !target.contains(event.relatedTarget)) updateDonut(null)
  })
  box.addEventListener('focusin',event=>{
    const target=event.target.closest('[data-loss-id],[data-loss-row]')
    if (target) updateDonut(target)
  })
  box.addEventListener('focusout',event=>{
    if (event.target.closest('[data-loss-id],[data-loss-row]')) updateDonut(null)
  })
  box.addEventListener('focusin',event=>{
    const element = event.target.closest('[data-tip]')
    const tooltip = $('#solid-tip')
    if (!element || !tooltip) return
    const rect = element.getBoundingClientRect()
    tooltip.innerHTML = element.dataset.tip
    tooltip.hidden = false
    tooltip.style.left = Math.max(8,Math.min(rect.left,window.innerWidth-tooltip.offsetWidth-10)) + 'px'
    tooltip.style.top = Math.max(8,rect.bottom+tooltip.offsetHeight+10<window.innerHeight?rect.bottom+8:rect.top-tooltip.offsetHeight-8) + 'px'
  })
  box.addEventListener('focusout',()=>{
    const tooltip = $('#solid-tip')
    if (tooltip) tooltip.hidden = true
  })
  box.addEventListener('click',event=>{
    const trigger = event.target.closest('[data-drill-reason]')
    if (trigger) {
      openDrill(trigger)
      return
    }
    const point = event.target.closest('[data-alpha-project]')
    if (point) inspect(point)
    if (event.target.closest('[data-close-snapshot]')) {
      box.querySelector('#alpha-snapshot').hidden = true
      const selected = box.querySelector('[data-alpha-project][aria-pressed="true"]')
      selected?.setAttribute('aria-pressed','false')
      selected?.focus()
    }
  })
  box.addEventListener('keydown', event=>{
    const trigger = event.target.closest('[data-drill-reason]')
    if (trigger && trigger.tagName!=='BUTTON' && ['Enter',' '].includes(event.key)) {
      event.preventDefault()
      openDrill(trigger)
      return
    }
    const point = event.target.closest('[data-alpha-project]')
    if (point && ['Enter',' '].includes(event.key)) {
      event.preventDefault()
      inspect(point)
    }
  })
  buttons.forEach(button => button.onclick = () => select(button.dataset.tier, true))
  $('#alpha-methodology').onclick = () => openMethodologyModal(alphaData.margins, rows)
  select('both', false)
}
