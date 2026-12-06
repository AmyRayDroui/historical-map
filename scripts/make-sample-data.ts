/**
 * npm run data:sample
 * Offline seed so the app runs before the real pipeline has been run.
 * Coordinates are approximate and polygons are plain ellipses, NOT surveyed outlines.
 * `npm run data` replaces everything this writes.
 */
import type { Polygon } from "geojson";
import type { EraId } from "../lib/eras";
import { sortEras } from "../lib/eras";
import { makeClipper } from "./lib/region";
import { writeOutputs } from "./lib/output";
import type { Site } from "./lib/types";

type Seed = {
  slug: string;
  en: string;
  he: string;
  lon: number;
  lat: number;
  eras: EraId[];
  start: number;
  end: number;
  wiki: string;
  desc: string;
  area?: [rx: number, ry: number, rot: number]; // metres, metres, degrees
};

const SEEDS: Seed[] = [
  { slug: "megiddo", en: "Tel Megiddo", he: "תל מגידו", lon: 35.1842, lat: 32.585, eras: ["canaanite", "israelite", "persian"], start: -3500, end: -332, wiki: "Megiddo", desc: "Bronze and Iron Age city commanding the pass from the coast into the Jezreel Valley, with some twenty-six layers of settlement.", area: [330, 230, 20] },
  { slug: "hazor", en: "Tel Hazor", he: "תל חצור", lon: 35.5681, lat: 33.0178, eras: ["canaanite", "israelite"], start: -2700, end: -732, wiki: "Tel_Hazor", desc: "The largest Bronze Age city in the southern Levant, with an upper tel and a large lower city to the north.", area: [900, 450, 0] },
  { slug: "caesarea", en: "Caesarea Maritima", he: "קיסריה", lon: 34.8917, lat: 32.5005, eras: ["hellenistic", "roman", "byzantine", "early-islamic", "crusader"], start: -300, end: 1265, wiki: "Caesarea_Maritima", desc: "Port city rebuilt by Herod, later the Roman capital of Judaea, then a Byzantine and Crusader town.", area: [900, 500, 0] },
  { slug: "beit-shean", en: "Beit She'an (Scythopolis)", he: "בית שאן", lon: 35.5019, lat: 32.4967, eras: ["canaanite", "roman", "byzantine", "early-islamic"], start: -1500, end: 749, wiki: "Beit_She'an", desc: "A Bronze Age tel beside the well-preserved Roman and Byzantine city of Scythopolis, ended by the earthquake of 749.", area: [700, 500, 10] },
  { slug: "masada", en: "Masada", he: "מצדה", lon: 35.3536, lat: 31.3156, eras: ["hasmonean", "roman", "byzantine"], start: -100, end: 600, wiki: "Masada", desc: "Clifftop fortress on the Dead Sea, fortified by Herod and held by Jewish rebels until 73 or 74 CE.", area: [300, 600, 0] },
  { slug: "lachish", en: "Tel Lachish", he: "תל לכיש", lon: 34.8485, lat: 31.5646, eras: ["canaanite", "israelite", "persian"], start: -3000, end: -300, wiki: "Lachish", desc: "Major city of the Judean Shephelah, besieged by Sennacherib in 701 BCE. The siege is shown on reliefs from Nineveh.", area: [300, 220, 30] },
  { slug: "beer-sheva", en: "Tel Be'er Sheva", he: "תל באר שבע", lon: 34.8446, lat: 31.2437, eras: ["israelite"], start: -1200, end: -700, wiki: "Tel_Be'er_Sheva", desc: "Planned Iron Age administrative town on the southern edge of Judah, with a well-known four-horned altar.", area: [150, 120, 0] },
  { slug: "acre", en: "Acre Old City", he: "עכו העתיקה", lon: 35.0689, lat: 32.9211, eras: ["phoenician", "hellenistic", "roman", "crusader", "ottoman"], start: -700, end: 1917, wiki: "Acre,_Israel", desc: "Walled port city: capital of the Crusader Kingdom until 1291, rebuilt in the Ottoman period.", area: [650, 400, 35] },
  { slug: "tel-dan", en: "Tel Dan", he: "תל דן", lon: 35.6519, lat: 33.2487, eras: ["canaanite", "israelite"], start: -2700, end: -732, wiki: "Tel_Dan", desc: "Northern city beside the springs of the Jordan, with a mudbrick Middle Bronze gate and the Tel Dan Stele.", area: [320, 260, 0] },
  { slug: "ashkelon", en: "Ashkelon", he: "אשקלון", lon: 34.5558, lat: 31.6585, eras: ["canaanite", "philistine", "persian", "hellenistic", "roman", "byzantine", "early-islamic", "crusader"], start: -3000, end: 1270, wiki: "Ashkelon", desc: "Coastal city occupied for over 4,000 years, one of the five Philistine cities.", area: [800, 600, 0] },
  { slug: "avdat", en: "Avdat", he: "עבדת", lon: 34.7706, lat: 30.7933, eras: ["nabataean", "roman", "byzantine"], start: -300, end: 630, wiki: "Avdat", desc: "Nabataean caravan town in the Negev that later became a Byzantine centre, with two churches and a wine-press complex.", area: [350, 250, 0] },
  { slug: "mamshit", en: "Mamshit (Mampsis)", he: "ממשית", lon: 35.0589, lat: 31.0267, eras: ["nabataean", "roman", "byzantine"], start: -30, end: 600, wiki: "Mamshit", desc: "Nabataean and Roman-Byzantine desert town, known for its houses and stables.", area: [250, 200, 0] },
  { slug: "haluza", en: "Haluza (Elusa)", he: "חלוצה", lon: 34.6575, lat: 31.0842, eras: ["nabataean", "roman", "byzantine"], start: -300, end: 700, wiki: "Haluza", desc: "Nabataean caravan town on the Incense Route, later a Roman-Byzantine city with a theatre and a famous school of rhetoric.", area: [350, 300, 0] },
  { slug: "tiberias", en: "Tiberias", he: "טבריה", lon: 35.5333, lat: 32.7922, eras: ["roman", "byzantine", "early-islamic", "crusader"], start: 18, end: 1300, wiki: "Tiberias", desc: "City on the Sea of Galilee founded under Herod Antipas. For centuries it was a centre of Jewish learning." },
  { slug: "zippori", en: "Zippori (Sepphoris)", he: "ציפורי", lon: 35.2784, lat: 32.7536, eras: ["hasmonean", "roman", "byzantine", "crusader"], start: -100, end: 1250, wiki: "Sepphoris", desc: "Galilean capital under Herod Antipas, famed for its mosaics, including the Mona Lisa of the Galilee.", area: [550, 420, 0] },
  { slug: "belvoir", en: "Belvoir Fortress", he: "בלווואר", lon: 35.5311, lat: 32.5944, eras: ["crusader"], start: 1140, end: 1219, wiki: "Belvoir_Fortress", desc: "Hospitaller castle above the Jordan Valley with concentric walls, dismantled in 1219." },
  { slug: "montfort", en: "Montfort Castle", he: "מבצר מונפור", lon: 35.2481, lat: 33.0489, eras: ["crusader"], start: 1226, end: 1271, wiki: "Montfort_Castle", desc: "Teutonic Knights' castle on a ridge in the Upper Galilee, captured by the Mamluks in 1271." },
  { slug: "beit-guvrin", en: "Beit Guvrin–Maresha", he: "בית גוברין–מרשה", lon: 34.8967, lat: 31.6125, eras: ["israelite", "hellenistic", "roman", "byzantine", "early-islamic", "crusader"], start: -800, end: 1200, wiki: "Beit_Guvrin-Maresha_National_Park", desc: "Hellenistic city of Maresha and its caves, beside Roman Eleutheropolis and a Crusader fort.", area: [900, 700, 0] },
  { slug: "gezer", en: "Tel Gezer", he: "תל גזר", lon: 34.9208, lat: 31.8583, eras: ["canaanite", "israelite", "hasmonean"], start: -3000, end: -100, wiki: "Gezer", desc: "Fortified city on the road from Jaffa to Jerusalem, with a Middle Bronze gate and a line of standing stones.", area: [330, 200, 0] },
  { slug: "aphek", en: "Tel Aphek (Antipatris)", he: "תל אפק", lon: 34.9267, lat: 32.1058, eras: ["canaanite", "roman", "ottoman"], start: -3000, end: 1600, wiki: "Tel_Afek", desc: "Mound at the sources of the Yarkon River, with a Bronze Age palace, a Herodian city and an Ottoman fort." },
  { slug: "arsuf", en: "Apollonia–Arsuf", he: "ארסוף", lon: 34.8036, lat: 32.2036, eras: ["persian", "hellenistic", "roman", "byzantine", "early-islamic", "crusader"], start: -500, end: 1265, wiki: "Arsuf", desc: "Coastal town on a cliff, later a Crusader fortress that fell to Baybars in 1265.", area: [500, 300, 0] },
  { slug: "qasile", en: "Tel Qasile", he: "תל קסילה", lon: 34.781, lat: 32.1, eras: ["philistine", "israelite"], start: -1150, end: -1000, wiki: "Tell_Qasile", desc: "Small Philistine port town on the Yarkon River, with a well-preserved temple." },
  { slug: "gath", en: "Tell es-Safi (Gath)", he: "תל צפית", lon: 34.8467, lat: 31.7006, eras: ["philistine", "israelite"], start: -1175, end: -830, wiki: "Tel_es-Safi", desc: "Large mound identified with Philistine Gath, home city of Goliath in the Bible.", area: [400, 300, 0] },
  { slug: "ekron", en: "Tel Miqne (Ekron)", he: "תל מקנה", lon: 34.8461, lat: 31.7788, eras: ["philistine"], start: -1175, end: -604, wiki: "Tel_Miqne", desc: "Philistine city with a large Iron Age olive-oil industry, destroyed in 604 BCE.", area: [380, 280, 0] },
  { slug: "dor", en: "Tel Dor", he: "תל דור", lon: 34.9167, lat: 32.6167, eras: ["canaanite", "phoenician", "persian", "hellenistic", "roman", "byzantine"], start: -1500, end: 600, wiki: "Dor,_Israel", desc: "Harbour town on the Carmel coast, long associated with the Phoenicians.", area: [380, 280, 0] },
  { slug: "tel-arad", en: "Tel Arad", he: "תל ערד", lon: 35.1275, lat: 31.2833, eras: ["canaanite", "israelite"], start: -3000, end: -586, wiki: "Tel_Arad", desc: "Early Bronze Age city and later Judean fortress with a small temple." },
  { slug: "shivta", en: "Shivta", he: "שבטה", lon: 34.6272, lat: 30.8808, eras: ["nabataean", "byzantine", "early-islamic"], start: 50, end: 700, wiki: "Shivta", desc: "Desert town of the Negev with three churches and an elaborate water-harvesting system.", area: [300, 230, 0] },
  { slug: "jaffa", en: "Jaffa", he: "יפו", lon: 34.75, lat: 32.0535, eras: ["canaanite", "persian", "hellenistic", "hasmonean", "roman", "byzantine", "early-islamic", "crusader", "mamluk", "ottoman"], start: -1800, end: 1917, wiki: "Jaffa", desc: "One of the oldest ports in the world, in continuous use from the Bronze Age." },
  { slug: "ramla", en: "Ramla", he: "רמלה", lon: 34.8667, lat: 31.9333, eras: ["early-islamic", "crusader", "mamluk", "ottoman"], start: 705, end: 1917, wiki: "Ramla", desc: "City founded by the Umayyads as the capital of the province of Palestine, with the White Mosque and Mamluk-period pool." },
  { slug: "safed", en: "Safed", he: "צפת", lon: 35.4965, lat: 32.9646, eras: ["crusader", "mamluk", "ottoman"], start: 1140, end: 1917, wiki: "Safed", desc: "Hill town with a Crusader fortress, a Mamluk provincial centre and later a centre of Jewish mysticism." },
  // Qumran, the Old City and Banias (in the Golan). More Golan sites follow in the next block.
  { slug: "qumran", en: "Qumran", he: "קומראן", lon: 35.4594, lat: 31.7416, eras: ["hasmonean", "roman"], start: -150, end: 68, wiki: "Qumran", desc: "Site beside the Dead Sea near the caves where the Dead Sea Scrolls were found." },
  { slug: "old-city", en: "Old City of Jerusalem", he: "העיר העתיקה", lon: 35.2316, lat: 31.7767, eras: ["israelite", "persian", "hellenistic", "hasmonean", "roman", "byzantine", "early-islamic", "crusader", "mamluk", "ottoman"], start: -1000, end: 1917, wiki: "Old_City_(Jerusalem)", desc: "Walled city holding sacred sites of three faiths." },
  { slug: "banias", en: "Banias (Caesarea Philippi)", he: "בניאס", lon: 35.6944, lat: 33.2486, eras: ["hellenistic", "roman", "byzantine", "crusader"], start: -200, end: 1200, wiki: "Banias", desc: "Spring-side sanctuary of Pan, later Herodian city and Crusader fortress." },
  // Golan Heights
  { slug: "gamla", en: "Gamla", he: "גמלא", lon: 35.7458, lat: 32.9, eras: ["hasmonean", "roman"], start: -80, end: 67, wiki: "Gamla", desc: "Hilltop Jewish town besieged and destroyed by Rome in 67 CE, with a synagogue and a casemate wall." },
  { slug: "hippos", en: "Hippos (Sussita)", he: "סוסיתא", lon: 35.6586, lat: 32.7778, eras: ["hellenistic", "roman", "byzantine", "early-islamic"], start: -200, end: 749, wiki: "Hippos", desc: "Decapolis city on a hill above the Sea of Galilee, with eight Byzantine churches." },
  { slug: "nimrod", en: "Nimrod Fortress", he: "מבצר נמרוד", lon: 35.7153, lat: 33.2517, eras: ["crusader", "mamluk"], start: 1229, end: 1517, wiki: "Nimrod_Fortress", desc: "Ayyubid fortress on a spur of Mount Hermon, extended by the Mamluks." },
  { slug: "qasrin", en: "Katzrin (Qasrin)", he: "קצרין", lon: 35.6925, lat: 32.9908, eras: ["roman", "byzantine"], start: 300, end: 749, wiki: "Katzrin_Ancient_Village", desc: "Talmudic-period Jewish village with houses and a basalt synagogue." },
  // West Bank
  { slug: "jericho", en: "Tell es-Sultan (Jericho)", he: "תל יריחו", lon: 35.444, lat: 31.8706, eras: ["canaanite", "israelite", "hasmonean", "roman", "early-islamic"], start: -9000, end: 750, wiki: "Tell_es-Sultan", desc: "One of the oldest continuously settled places on earth, with a Neolithic tower, Bronze Age walls and later Hasmonean, Herodian and Umayyad palaces nearby.", area: [250, 200, 0] },
  { slug: "sebastia", en: "Samaria-Sebaste", he: "שומרון", lon: 35.192, lat: 32.2763, eras: ["israelite", "hellenistic", "roman", "byzantine"], start: -880, end: 600, wiki: "Sebastia,_Nablus", desc: "Capital of the northern Kingdom of Israel, later rebuilt by Herod as Sebaste with a temple to Augustus.", area: [500, 400, 0] },
  { slug: "tell-balata", en: "Tell Balata (Shechem)", he: "תל בלאטה", lon: 35.282, lat: 32.213, eras: ["canaanite", "israelite"], start: -1900, end: -600, wiki: "Tell_Balata", desc: "Bronze Age city-state of Shechem, with a massive temple and city walls, beside the biblical holy places of Mount Gerizim.", area: [250, 200, 0] },
  { slug: "herodium", en: "Herodium", he: "הורודיון", lon: 35.2411, lat: 31.6656, eras: ["roman", "byzantine"], start: -23, end: 500, wiki: "Herodium", desc: "Palace-fortress on an artificial cone built by Herod the Great, later a Jewish rebel base and a Byzantine monastery.", area: [300, 300, 0] },
  { slug: "bethlehem", en: "Church of the Nativity (Bethlehem)", he: "בית לחם", lon: 35.2075, lat: 31.7043, eras: ["byzantine", "early-islamic", "crusader", "ottoman"], start: 327, end: 1917, wiki: "Church_of_the_Nativity", desc: "Basilica built by Constantine over the traditional birthplace of Jesus, rebuilt by Justinian and kept by every ruler since." },
  { slug: "hisham-palace", en: "Khirbat al-Mafjar (Hisham's Palace)", he: "ארמון הישאם", lon: 35.459, lat: 31.876, eras: ["early-islamic"], start: 724, end: 750, wiki: "Khirbat_al-Mafjar", desc: "Umayyad desert palace near Jericho, known for its bath hall mosaic and stucco carving.", area: [350, 250, 0] },
  // Gaza
  { slug: "tell-el-ajjul", en: "Tell el-Ajjul", he: "תל עג'ול", lon: 34.4044, lat: 31.4733, eras: ["canaanite"], start: -1800, end: -1200, wiki: "Tell_el-Ajjul", desc: "Large Middle and Late Bronze Age city on the Wadi Gaza, famed for its hoards of gold jewellery.", area: [350, 250, 0] },
  // Jordan
  { slug: "petra", en: "Petra", he: "פטרה", lon: 35.4444, lat: 30.3285, eras: ["nabataean", "roman", "byzantine", "crusader"], start: -312, end: 1189, wiki: "Petra", desc: "Capital of the Nabataean kingdom, carved into the rose-red cliffs, with the Treasury, theatre and royal tombs.", area: [1400, 900, 0] },
  { slug: "jerash", en: "Jerash (Gerasa)", he: "ג'רש", lon: 35.8914, lat: 32.2803, eras: ["hellenistic", "roman", "byzantine", "early-islamic"], start: -332, end: 750, wiki: "Jerash", desc: "Decapolis city with an oval forum, colonnaded street and temples, among the best-preserved Roman cities in the East.", area: [900, 700, 0] },
  { slug: "amman-citadel", en: "Amman Citadel (Rabbath Ammon)", he: "מצודת עמאן", lon: 35.9355, lat: 31.9546, eras: ["israelite", "hellenistic", "roman", "byzantine", "early-islamic"], start: -1200, end: 750, wiki: "Amman_Citadel", desc: "Hilltop citadel of the Ammonite capital, later Philadelphia, with a Roman temple of Hercules and an Umayyad palace.", area: [300, 250, 0] },
  { slug: "madaba", en: "Madaba", he: "מידבא", lon: 35.7939, lat: 31.7176, eras: ["byzantine", "early-islamic"], start: 400, end: 750, wiki: "Madaba", desc: "Town of Byzantine churches, home of the 6th-century mosaic map that shows Jerusalem and the holy land." },
  { slug: "mount-nebo", en: "Mount Nebo", he: "הר נבו", lon: 35.7258, lat: 31.7678, eras: ["byzantine"], start: 394, end: 640, wiki: "Mount_Nebo", desc: "Ridge above the Dead Sea where Moses is said to have seen the promised land, with a Byzantine church and mosaics." },
  { slug: "kerak", en: "Kerak Castle", he: "מצודת כרך", lon: 35.7012, lat: 31.1806, eras: ["crusader", "mamluk", "ottoman"], start: 1142, end: 1917, wiki: "Kerak_Castle", desc: "Crusader castle that became the seat of the Lordship of Oultrejordain, then a Mamluk provincial fortress.", area: [200, 120, 0] },
  { slug: "umm-qais", en: "Umm Qais (Gadara)", he: "אום קיס", lon: 35.6827, lat: 32.6544, eras: ["hellenistic", "roman", "byzantine", "early-islamic"], start: -332, end: 750, wiki: "Umm_Qais", desc: "Decapolis city on the ridge above the Sea of Galilee, with black basalt theatres and a colonnaded street.", area: [450, 300, 0] },
  { slug: "pella", en: "Pella (Tabaqat Fahl)", he: "פלה", lon: 35.6167, lat: 32.45, eras: ["canaanite", "hellenistic", "roman", "byzantine", "early-islamic"], start: -3000, end: 749, wiki: "Pella,_Jordan", desc: "Mound and city in the Jordan valley, settled from the Neolithic, later a Decapolis city destroyed by the earthquake of 749.", area: [450, 350, 0] },
  { slug: "tel-kheleifeh", en: "Tell el-Kheleifeh", he: "תל חליפה", lon: 35.025, lat: 29.5465, eras: ["israelite", "persian"], start: -1000, end: -400, wiki: "Tell_el-Kheleifeh", desc: "Small fortified port at the head of the Gulf of Aqaba, often identified with Ezion-Geber." },
  { slug: "ayla", en: "Ayla (Aqaba)", he: "איילה", lon: 35.0, lat: 29.53, eras: ["early-islamic", "crusader", "mamluk"], start: 650, end: 1500, wiki: "Ayla_(Aqaba)", desc: "Early Islamic port town at the head of the Red Sea, with a walled grid of streets and a Mamluk fort." },
  // Southern Lebanon
  { slug: "tyre", en: "Tyre (Al-Mina and Al-Bass)", he: "צור", lon: 35.196, lat: 33.2733, eras: ["canaanite", "phoenician", "israelite", "persian", "hellenistic", "roman", "byzantine", "early-islamic", "crusader"], start: -2750, end: 1291, wiki: "Tyre,_Lebanon", desc: "Phoenician island-city and later mainland port, with a Roman hippodrome and necropolis.", area: [900, 700, 0] },
  { slug: "sidon", en: "Sidon", he: "צידון", lon: 35.37, lat: 33.5635, eras: ["canaanite", "phoenician", "persian", "hellenistic", "roman", "crusader", "mamluk"], start: -2000, end: 1517, wiki: "Sidon", desc: "Phoenician port city, a royal seat under the Persians, with a Crusader sea castle.", area: [700, 500, 0] },
  // Sinai
  { slug: "saint-catherine", en: "Saint Catherine's Monastery", he: "מנזר סנטה קתרינה", lon: 33.9755, lat: 28.556, eras: ["byzantine", "early-islamic", "crusader", "mamluk", "ottoman"], start: 548, end: 1917, wiki: "Saint_Catherine's_Monastery", desc: "Fortified monastery below Mount Sinai, founded by Justinian, with one of the oldest libraries and icon collections in the world.", area: [150, 100, 0] },
];

function ellipse(lon: number, lat: number, rx: number, ry: number, rotDeg: number): Polygon {
  const kLat = 111320;
  const kLon = 111320 * Math.cos((lat * Math.PI) / 180);
  const rot = (rotDeg * Math.PI) / 180;
  const ring: [number, number][] = [];
  const n = 36;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 * Math.PI;
    // A gentle wobble so the outlines do not look machine-perfect.
    const w = 1 + 0.08 * Math.sin(3 * t + rx);
    const x = rx * w * Math.cos(t);
    const y = ry * w * Math.sin(t);
    const xr = x * Math.cos(rot) - y * Math.sin(rot);
    const yr = x * Math.sin(rot) + y * Math.cos(rot);
    ring.push([lon + xr / kLon, lat + yr / kLat]);
  }
  ring[n] = ring[0];
  return { type: "Polygon", coordinates: [ring] };
}

const inside = makeClipper();
const sites: Site[] = SEEDS.filter((s) => inside(s.lon, s.lat)).map((s) => ({
  id: s.slug,
  name_en: s.en,
  name_he: s.he,
  name_ar: "",
  eras: sortEras(s.eras),
  start: s.start,
  end: s.end,
  description: s.desc,
  image: "",
  wikipedia: `https://en.wikipedia.org/wiki/${s.wiki}`,
  pleiades: "",
  wikidata: "",
  osm: "",
  lon: s.lon,
  lat: s.lat,
  polygon: s.area ? ellipse(s.lon, s.lat, ...s.area) : undefined,
}));
console.log(`sample: ${SEEDS.length - sites.length} seed sites clipped by the study region`);
writeOutputs(sites, { sample: true });
