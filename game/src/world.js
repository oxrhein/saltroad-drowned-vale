// Terrain, props, creatures and pickups for the Drowned Vale (seeded, stable).
import { WORLD, TOWNS, LANDMARKS } from "./data.js";

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const riverX = (y) => 2380 + Math.sin(y / 620) * 340 + Math.sin(y / 211) * 90;
export function isWater(x, y) {
  if (Math.abs(x - riverX(y)) < 150) return true;                       // the Vale river
  const dx = (x - 3560) / 620, dy = (y - 2260) / 430;                   // Gullmere lake
  if (dx * dx + dy * dy < 1) return true;
  const ex = (x - 760) / 520, ey = (y - 3300) / 300;                    // Brinewick bay
  return ex * ex + ey * ey < 1;
}
export function terrainAt(x, y) {
  if (isWater(x, y)) return "water";
  if (y < 620) return "highland";
  if (x > 3900 && y > 1900) return "saltflat";
  if (y > 3000 && x > 1500) return "marsh";
  if (x < 1700 && y < 2100) return "forest";
  return "meadow";
}
export const TERRAIN_COLORS = {
  water: "#2e6f8e", highland: "#8d8577", saltflat: "#e6ddc4",
  marsh: "#5d7a52", forest: "#47754c", meadow: "#7aa95c",
};

const rnd = mulberry(20261224);
export const TREES = [], ROCKS = [], HOUSES = [], REEDS = [], FLOWERS = [];
for (let i = 0; i < 900; i++) {
  const x = 80 + rnd() * (WORLD.w - 160), y = 80 + rnd() * (WORLD.h - 160);
  const t = terrainAt(x, y);
  if (t === "water") { if (rnd() < 0.5) REEDS.push({ x, y, s: 0.7 + rnd() }); continue; }
  if (TOWNS.some((tw) => Math.hypot(tw.x - x, tw.y - y) < 190)) continue;
  if (t === "forest" || t === "meadow" || t === "marsh") TREES.push({ x, y, s: 0.8 + rnd() * 0.9, pine: t !== "meadow" || rnd() < 0.4 });
  if (t === "highland" && rnd() < 0.7) ROCKS.push({ x, y, s: 0.7 + rnd() * 1.4 });
  if (rnd() < 0.35) FLOWERS.push({ x, y, hue: ["#e8e3f2", "#f2d06b", "#e58bb1"][i % 3] });
}
for (const town of TOWNS) {
  const n = 9 + Math.floor(rnd() * 5);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.4, r = 90 + rnd() * 130;
    HOUSES.push({
      x: town.x + Math.cos(a) * r, y: town.y + Math.sin(a) * r * 0.8,
      w: 54 + rnd() * 34, h: 44 + rnd() * 26, roof: town.hue, town: town.name,
    });
  }
}

export const SHARDS = [], HERBS = [], COINS = [];
for (let i = 0; i < 60; i++) {
  const y = 300 + rnd() * 3000;
  SHARDS.push({ x: riverX(y) + (rnd() - 0.5) * 420, y, taken: false, bob: rnd() * 6 });
}
for (let i = 0; i < 24; i++) {
  const x = 200 + rnd() * 4400, y = 200 + rnd() * 3200;
  if (!isWater(x, y)) HERBS.push({ x, y, taken: false });
}

const BEASTS = ["marsh wolf", "marsh wolf", "toll bandit", "marsh wolf", "feral hound", "toll bandit"];
export const ENEMIES = [];
for (let i = 0; i < 30; i++) {
  const lm = LANDMARKS[(i * 7) % LANDMARKS.length];
  const x = lm.x + (rnd() - 0.5) * 500, y = lm.y + (rnd() - 0.5) * 500;
  if (isWater(x, y) || TOWNS.some((tw) => Math.hypot(tw.x - x, tw.y - y) < 320)) continue;
  ENEMIES.push({
    kind: BEASTS[i % BEASTS.length], x, y, homeX: x, homeY: y,
    hp: BEASTS[i % BEASTS.length] === "toll bandit" ? 46 : 30, maxHp: 46,
    speed: 92 + rnd() * 40, phase: rnd() * 6, alive: true, hitFlash: 0, vx: 0, vy: 0,
  });
}
export const BRIDGES = [900, 1750, 2620].map((y) => ({ x: riverX(y), y, w: 380, h: 64 }));
export const onBridge = (x, y) => BRIDGES.some((b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(y - b.y) < b.h / 2);
