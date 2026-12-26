// SALTROAD engine: movement, quests, combat, vehicles, day clock, shot presets.
import { WORLD, TOWNS, LANDMARKS, NPCS, QUESTS, DOCKS, STABLES } from "./data.js";
import { SHARDS, HERBS, ENEMIES, isWater, onBridge } from "./world.js";
import { drawWorld, drawHUD } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const S = {
  t: 0, px: TOWNS[0].x, py: TOWNS[0].y + 60, cam: { x: 0, y: 0 },
  hp: 100, stamina: 100, coins: 6, shards: 0, herbs: 2,
  quest: 0, questProgress: 0, questNote: "", objective: null,
  npcs: NPCS, vehicles: [
    ...DOCKS.map((d) => ({ ...d, kind: "skiff" })),
    ...STABLES.map((d) => ({ ...d, kind: "cart" })),
  ],
  mount: null, aim: 0, swing: 0, swingCd: 0, moving: false,
  dayT: 0.18, rain: false, mapOpen: false, beaconLit: false,
  banner: "", bannerT: 0, toast: "", toastT: 0, dialogue: null, dialogueT: 0,
  over: false, won: false, hurtCd: 0, discovered: new Set(),
};
const keys = new Set();
let mouse = { x: W / 2, y: H / 2, down: false };

function setObjective() {
  const q = QUESTS[S.quest];
  S.questNote = "";
  if (!q) { S.objective = null; return; }
  if (q.kind === "reach") S.objective = { x: TOWNS[q.town].x, y: TOWNS[q.town].y };
  else if (q.kind === "beacon") S.objective = { x: LANDMARKS[38].x, y: LANDMARKS[38].y };
  else if (q.kind === "collect") {
    const next = SHARDS.find((s) => !s.taken);
    S.objective = next ? { x: next.x, y: next.y } : null;
    S.questNote = `${S.questProgress}/${q.need} shards`;
  } else if (q.kind === "defeat") {
    const next = ENEMIES.find((e) => e.alive);
    S.objective = next ? { x: next.x, y: next.y } : null;
    S.questNote = `${S.questProgress}/${q.need} driven off`;
  }
}
function toast(msg) { S.toast = msg; S.toastT = 3.4; }
function banner(msg) { S.banner = msg; S.bannerT = 3.2; }
function completeQuest() {
  const q = QUESTS[S.quest];
  S.coins += q.reward;
  toast(`Quest complete: ${q.title}  (+${q.reward} coins)`);
  S.quest++; S.questProgress = 0;
  if (QUESTS[S.quest]) banner(QUESTS[S.quest].title);
  setObjective();
}

function update(dt) {
  S.t += dt;
  if (!S.over) S.dayT = Math.min(1, S.dayT + dt / 720); // twelve minutes of daylight, then dusk
  S.rain = Math.sin(S.t / 47) > 0.55;
  for (const k of ["bannerT", "toastT", "dialogueT", "swingCd", "hurtCd"]) S[k] = Math.max(0, S[k] - dt);
  if (S.bannerT === 0) S.banner = "";
  if (S.toastT === 0) S.toast = "";
  if (S.dialogueT === 0) S.dialogue = null;
  S.swing = Math.max(0, S.swing - dt);

  // --- movement: foot, sprint, skiff on water, mule cart on roads
  let dx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
  let dy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
  const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
  S.moving = (dx !== 0 || dy !== 0) && !S.over && !S.mapOpen;
  const sprint = (keys.has("shift")) && S.stamina > 1 && !S.mount;
  if (sprint && S.moving) S.stamina = Math.max(0, S.stamina - dt * 26);
  else S.stamina = Math.min(100, S.stamina + dt * 16);
  let speed = sprint ? 330 : 205;
  const inWater = isWater(S.px, S.py) && !onBridge(S.px, S.py);
  if (S.mount?.kind === "skiff") speed = inWater ? 430 : 95;
  else if (S.mount?.kind === "cart") speed = inWater ? 70 : 385;
  else if (inWater) speed = 92; // wading the shallows
  if (S.moving) {
    S.px = Math.max(50, Math.min(WORLD.w - 50, S.px + dx * speed * dt));
    S.py = Math.max(50, Math.min(WORLD.h - 50, S.py + dy * speed * dt));
    if (S.mount) { S.mount.x = S.px; S.mount.y = S.py + 16; }
  }
  S.aim = Math.atan2(mouse.y - (S.py - S.cam.y), mouse.x - (S.px - S.cam.x));
  S.cam.x = Math.max(0, Math.min(WORLD.w - W, S.px - W / 2));
  S.cam.y = Math.max(0, Math.min(WORLD.h - H, S.py - H / 2));

  // --- NPCs wander their town
  for (const n of S.npcs) {
    n.x += Math.cos(S.t * 0.35 + n.phase) * 14 * dt;
    n.y += Math.sin(S.t * 0.29 + n.phase * 1.3) * 11 * dt;
  }
  // --- enemies hunt, bite, and fall
  for (const e of ENEMIES) {
    if (!e.alive) continue;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    const d = Math.hypot(S.px - e.x, S.py - e.y);
    const home = Math.hypot(e.homeX - e.x, e.homeY - e.y);
    let tx = e.homeX + Math.cos(S.t * 0.4 + e.phase) * 90, ty = e.homeY + Math.sin(S.t * 0.33 + e.phase) * 70;
    if (d < 340 && !S.over) { tx = S.px; ty = S.py; }
    const dd = Math.hypot(tx - e.x, ty - e.y) || 1;
    const sp = d < 340 ? e.speed * 1.55 : e.speed * 0.4;
    e.x += ((tx - e.x) / dd) * sp * dt + e.vx * dt;
    e.y += ((ty - e.y) / dd) * sp * dt + e.vy * dt;
    e.vx *= 0.86; e.vy *= 0.86;
    if (home > 700) { e.x = e.homeX; e.y = e.homeY; }
    if (d < 46 && S.hurtCd === 0 && !S.over) {
      S.hp -= e.kind === "toll bandit" ? 11 : 8; S.hurtCd = 0.9;
      toast(e.kind === "toll bandit" ? "The bandit clubs you! Swing back (click)." : "Wolf bite! Swing back (click).");
      if (S.hp <= 0) { S.hp = 0; S.over = true; S.won = false; }
    }
  }
  // --- pickups and discovery
  for (const sh of SHARDS) if (!sh.taken && Math.hypot(sh.x - S.px, sh.y - S.py) < 44) {
    sh.taken = true; S.shards++; toast(`Salt shard gathered (${S.shards} total)`);
    if (QUESTS[S.quest]?.kind === "collect") {
      S.questProgress++;
      if (S.questProgress >= QUESTS[S.quest].need) completeQuest(); else setObjective();
    }
  }
  for (const hb of HERBS) if (!hb.taken && Math.hypot(hb.x - S.px, hb.y - S.py) < 44) {
    hb.taken = true; S.herbs++; toast("River herb gathered — press H to heal");
  }
  for (const tw of TOWNS) if (Math.hypot(tw.x - S.px, tw.y - S.py) < 210 && !S.discovered.has(tw.name)) {
    S.discovered.add(tw.name); banner(`${tw.name} — ${tw.kind}`);
  }
  for (const lm of LANDMARKS) if (!lm.found && Math.hypot(lm.x - S.px, lm.y - S.py) < 150) {
    lm.found = true; S.coins += 3; toast(`Landmark found: ${lm.name} (+3 coins)`);
  }
  // --- quest arrival
  const q = QUESTS[S.quest];
  if (q?.kind === "reach" && Math.hypot(TOWNS[q.town].x - S.px, TOWNS[q.town].y - S.py) < 200) completeQuest();
  if (S.dayT >= 1 && !S.beaconLit && !S.over) { S.over = true; S.won = false; }
}

function swing() {
  if (S.swingCd > 0 || S.over || S.mapOpen) return;
  S.swing = 0.22; S.swingCd = 0.38;
  for (const e of ENEMIES) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - S.px, e.y - S.py);
    const ang = Math.atan2(e.y - S.py, e.x - S.px);
    let diff = Math.abs(ang - S.aim); if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (d < 104 && diff < 1.25) {
      e.hp -= 17; e.hitFlash = 0.16;
      e.vx = Math.cos(ang) * 340; e.vy = Math.sin(ang) * 340;
      if (e.hp <= 0) {
        e.alive = false; S.coins += e.kind === "toll bandit" ? 9 : 5;
        toast(`${e.kind} driven off (+${e.kind === "toll bandit" ? 9 : 5} coins)`);
        if (QUESTS[S.quest]?.kind === "defeat") {
          S.questProgress++;
          if (S.questProgress >= QUESTS[S.quest].need) completeQuest(); else setObjective();
        }
      }
    }
  }
}
function interact() {
  if (S.over) return;
  const beacon = LANDMARKS[38];
  if (Math.hypot(beacon.x - S.px, beacon.y - S.py) < 190 && !S.beaconLit) {
    if (S.quest >= QUESTS.length - 1) {
      S.beaconLit = true; completeQuest(); S.over = true; S.won = true;
      banner("THE BEACON BURNS");
    } else toast("The Beacon needs the Gullmarket seal and the garrison's word first.");
    return;
  }
  if (S.mount) { toast(`You step down from the ${S.mount.kind}.`); S.mount = null; return; }
  const v = S.vehicles.find((v) => Math.hypot(v.x - S.px, v.y - S.py) < 110);
  if (v) {
    S.mount = v;
    toast(v.kind === "skiff" ? "You pole the reed skiff — fast on water, slow on land." : "You take the mule cart — fast on the salt road.");
    return;
  }
  const n = S.npcs.reduce((best, n) => {
    const d = Math.hypot(n.x - S.px, n.y - S.py);
    return d < 120 && (!best || d < best.d) ? { n, d } : best;
  }, null);
  if (n) {
    S.dialogue = { who: `${n.n.name}, ${n.n.role} of ${n.n.town}`, text: `"${n.n.line}"` };
    S.dialogueT = 6;
  } else toast("Nobody close. Towns, docks and stables are marked on the map (M).");
}

addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  keys.add(k);
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) ev.preventDefault();
  if (k === " ") swing();
  if (k === "e") interact();
  if (k === "m") S.mapOpen = !S.mapOpen;
  if (k === "h" && S.herbs > 0 && S.hp < 100) { S.herbs--; S.hp = Math.min(100, S.hp + 34); toast("River herb — wounds mend."); }
  if (k === "r" && S.over) location.reload();
});
addEventListener("keyup", (ev) => keys.delete(ev.key.toLowerCase()));
canvas.addEventListener("mousemove", (ev) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (ev.clientX - r.left) * (W / r.width);
  mouse.y = (ev.clientY - r.top) * (H / r.height);
});
canvas.addEventListener("mousedown", () => { mouse.down = true; swing(); });
addEventListener("mouseup", () => { mouse.down = false; });

// --- screenshot presets: real states of the same game, posed for the dossier
function pose(name) {
  if (name === "start") {
    S.px = TOWNS[0].x + 40; S.py = TOWNS[0].y + 90; S.dayT = 0.22;
    S.dialogue = { who: "Mira, bell-keeper of Brinewick", text: "\"Nara — nine towns, one sealed letter, and dusk coming. Light the Beacon, whatever the road does.\"" };
    S.dialogueT = 999; banner("Brinewick — salt port");
  } else if (name === "play") {
    S.quest = 3; S.questProgress = 2; S.coins = 64; S.shards = 7; S.hp = 82;
    S.px = 2280; S.py = 1760; S.dayT = 0.48; S.swing = 0.16; S.aim = -0.5;
    for (const lm of LANDMARKS.slice(0, 11)) lm.found = true;
    const near = ENEMIES.filter((e) => e.alive).slice(0, 3);
    near.forEach((e, i) => { e.x = S.px + 120 + i * 90; e.y = S.py - 70 + i * 80; e.homeX = e.x; e.homeY = e.y; });
    toast("Marsh wolves on the river road — swing!");
  } else if (name === "map") {
    S.quest = 5; S.coins = 118; S.shards = 12; S.px = TOWNS[3].x; S.py = TOWNS[3].y; S.dayT = 0.55;
    for (const lm of LANDMARKS.slice(0, 17)) lm.found = true;
    S.mapOpen = true;
  } else if (name === "end") {
    S.quest = QUESTS.length; S.coins = 264; S.shards = 19; S.hp = 74; S.dayT = 0.86;
    S.px = LANDMARKS[38].x - 330; S.py = LANDMARKS[38].y + 260;
    S.beaconLit = true; S.over = true; S.won = true;
    for (const lm of LANDMARKS.slice(0, 23)) lm.found = true;
  }
  setObjective();
  S.cam.x = Math.max(0, Math.min(WORLD.w - W, S.px - W / 2));
  S.cam.y = Math.max(0, Math.min(WORLD.h - H, S.py - H / 2));
}
setObjective();
if (shot) pose(shot);
else banner("Brinewick — salt port");

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(dt); else { S.t += dt; S.cam.x = Math.max(0, Math.min(WORLD.w - W, S.px - W / 2)); S.cam.y = Math.max(0, Math.min(WORLD.h - H, S.py - H / 2)); }
  drawWorld(ctx, S, W, H);
  drawHUD(ctx, S, W, H);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
