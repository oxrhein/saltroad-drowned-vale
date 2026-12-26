// SALTROAD world data: every named place, person and task in the Drowned Vale.
export const WORLD = { w: 4800, h: 3600, name: "The Drowned Vale" };
export const HERO = { name: "Nara", title: "Salt-road courier of Brinewick" };

export const TOWNS = [
  { name: "Brinewick", x: 620, y: 2980, kind: "salt port", hue: "#e8b04b", blurb: "Home. The tide bells ring here." },
  { name: "Mallow Ford", x: 1280, y: 2560, kind: "river ford", hue: "#7fc46a", blurb: "Ferrymen, mules and wet boots." },
  { name: "Kettleholm", x: 1980, y: 2880, kind: "smith town", hue: "#d97742", blurb: "Every chimney smokes at once." },
  { name: "Vesper Hollow", x: 2620, y: 2280, kind: "chapel village", hue: "#9a86d8", blurb: "They light lamps for the drowned." },
  { name: "Gullmarket", x: 3380, y: 2720, kind: "market town", hue: "#4fb3c9", blurb: "Anything floats, anything sells." },
  { name: "Thornwick", x: 1080, y: 1620, kind: "forest village", hue: "#5d9e6e", blurb: "Houses grown, not built." },
  { name: "Emberfall", x: 2240, y: 1380, kind: "hill fort", hue: "#c95d4f", blurb: "The old garrison still drills." },
  { name: "Pale Orchard", x: 3420, y: 1620, kind: "orchard town", hue: "#e5d06a", blurb: "White apples, black cider." },
  { name: "Beaconrest", x: 4080, y: 760, kind: "beacon town", hue: "#f2e3b3", blurb: "Last town before the Great Beacon." },
];

export const ROADS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [5, 6], [6, 3], [6, 7], [7, 4], [7, 8], [6, 8], [0, 5],
];

const LANDMARK_NAMES = [
  ["The Weeping Arch", "ruin"], ["Salt Mother Statue", "statue"], ["Nine-Bell Tower", "tower"],
  ["Ferry of Bones", "wreck"], ["The Glass Greenhouse", "ruin"], ["Widow's Lantern", "shrine"],
  ["Troll-Free Bridge", "bridge"], ["The Sunken Chapel", "ruin"], ["Old Toll House", "house"],
  ["Mothwood Gate", "gate"], ["The Listening Stones", "stones"], ["Ciderpress Falls", "falls"],
  ["Abandoned Salt Pan", "pan"], ["The Crooked Mill", "mill"], ["Heron Roost", "roost"],
  ["Bandit Toll Post", "camp"], ["The Drowned Library", "ruin"], ["Ember Watchtower", "tower"],
  ["Moonwell", "well"], ["The Whale Rib Arch", "bones"], ["Pilgrim Steps", "steps"],
  ["Fungal Grotto", "cave"], ["The Iron Orchard", "ruin"], ["Smuggler's Dock", "dock"],
  ["Shrine of Small Mercies", "shrine"], ["The Howling Chimney", "ruin"], ["Wolfden Hollow", "den"],
  ["The Cartographer's Hut", "house"], ["Salt Crystal Cave", "cave"], ["The Leaning Lighthouse", "tower"],
  ["Floodgate of Kings", "gate"], ["The Apiary of Bells", "apiary"], ["Gravedigger's Garden", "garden"],
  ["The Mirror Pool", "pool"], ["Storm-Split Oak", "tree"], ["The Undertaker's Bridge", "bridge"],
  ["Kite-Maker's Hill", "hill"], ["The Last Ferry Bell", "shrine"], ["Beacon of the Vale", "beacon"],
  ["The Dusk Gate", "gate"],
];
export const LANDMARKS = LANDMARK_NAMES.map(([name, kind], i) => {
  const a = i * 2.39996; // golden-angle scatter, deterministic
  const r = 420 + (i % 9) * 230;
  const x = Math.max(240, Math.min(WORLD.w - 240, 2400 + Math.cos(a) * r * 1.25));
  const y = Math.max(240, Math.min(WORLD.h - 240, 1800 + Math.sin(a) * r * 0.82));
  return { name, kind, x: Math.round(x), y: Math.round(y), found: false };
});
LANDMARKS[38].x = 4380; LANDMARKS[38].y = 420; // the Beacon crowns the north-east

const FIRST = ["Mira", "Tomas", "Odde", "Sanna", "Bram", "Lio", "Petra", "Haldor", "Wren", "Cas", "Ilsa", "Rook",
  "Fenna", "Alric", "Noor", "Tilda", "Ezra", "Moss", "Vera", "Jory", "Anka", "Silas", "Blythe", "Corin",
  "Hesta", "Milo", "Runa", "Osric", "Tamsin", "Leif", "Greta", "Amos", "Ines", "Falk", "Sella", "Yara"];
const ROLES = ["ferrymaster", "salt-broker", "bell-keeper", "herbalist", "muleteer", "lantern-lighter",
  "cider-maker", "map-seller", "wolf-scarer", "dockhand", "chapel warden", "kite-maker"];
const LINES = [
  "Road's flooded past the ford again. Take the high path, courier.",
  "Wolves den in the hollow east of here. Swing wide, swing first.",
  "Salt shards glow at dusk. Worth a coin apiece in Gullmarket.",
  "If the Beacon stays dark tonight, the tide takes the low road.",
  "My mule knows every town. Shame she only walks toward apples.",
  "The skiff at the dock is yours if you can pole it straight.",
  "Bells ring for the drowned at Vesper. Count them, don't answer.",
  "Bandits tax the toll post now. Nobody voted for that.",
  "Herbs by the river mend what wolves begin.",
  "Nine towns, one road, and you in a hurry. As ever, Nara.",
  "The cartographer's hut has the only true map. She charges gossip.",
  "Light the Beacon before dusk and the whole Vale breathes again.",
];
export const NPCS = FIRST.map((name, i) => {
  const town = TOWNS[i % TOWNS.length];
  return {
    name, role: ROLES[i % ROLES.length], line: LINES[i % LINES.length], town: town.name,
    x: town.x + ((i * 137) % 260) - 130, y: town.y + ((i * 89) % 220) - 110,
    homeX: town.x, homeY: town.y, phase: i * 1.7, hue: ["#c96f4a", "#4a7fc9", "#6ac94a", "#c94a8a", "#c9b44a", "#7a4ac9"][i % 6],
  };
});

export const QUESTS = [
  { title: "The Sealed Letter", text: "Take Elder Mira's letter to the ferrymaster at Mallow Ford.", kind: "reach", town: 1, reward: 12 },
  { title: "Salt for the Smiths", text: "Gather 5 salt shards from the pans and shallows.", kind: "collect", need: 5, reward: 18 },
  { title: "Kettleholm Delivery", text: "Carry the salt to the smiths of Kettleholm.", kind: "reach", town: 2, reward: 20 },
  { title: "Wolves at the Hollow", text: "Drive off 4 marsh wolves troubling the road.", kind: "defeat", need: 4, reward: 26 },
  { title: "Lamps for Vesper", text: "Bring lamp oil to the chapel village of Vesper Hollow.", kind: "reach", town: 3, reward: 24 },
  { title: "The Market Seal", text: "Win the Gullmarket seal so the beacon road opens.", kind: "reach", town: 4, reward: 30 },
  { title: "North Through Emberfall", text: "Ride north: report to the garrison at Emberfall.", kind: "reach", town: 6, reward: 34 },
  { title: "Light the Beacon", text: "Reach the Beacon of the Vale and light it before dusk.", kind: "beacon", reward: 100 },
];

export const DOCKS = [
  { name: "Brinewick Dock", x: 900, y: 3120 }, { name: "Mallow Ford Dock", x: 1560, y: 2420 },
  { name: "Gullmarket Dock", x: 3120, y: 2860 }, { name: "Pale Orchard Dock", x: 3160, y: 1760 },
];
export const STABLES = [
  { name: "Brinewick Stable", x: 520, y: 2860 }, { name: "Thornwick Stable", x: 1180, y: 1500 },
  { name: "Emberfall Stable", x: 2120, y: 1500 }, { name: "Beaconrest Stable", x: 3980, y: 880 },
];
export const CONTROLS = "WASD / arrows move · Shift sprint · Mouse aim, Click / Space swing · E talk / mount / light · M map · H herb";
