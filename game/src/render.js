// All drawing: terrain, towns, people, HUD, minimap and the full Vale map.
import { WORLD, TOWNS, ROADS, LANDMARKS, QUESTS, CONTROLS } from "./data.js";
import { TREES, ROCKS, HOUSES, REEDS, FLOWERS, SHARDS, HERBS, ENEMIES, BRIDGES, riverX, TERRAIN_COLORS, terrainAt } from "./world.js";

const FONT = "Georgia, 'Times New Roman', serif";
export function drawWorld(ctx, S, W, H) {
  const cam = S.cam;
  ctx.fillStyle = TERRAIN_COLORS.meadow; ctx.fillRect(0, 0, W, H);
  // terrain washes in view
  const step = 160;
  for (let gx = Math.floor(cam.x / step) * step; gx < cam.x + W + step; gx += step)
    for (let gy = Math.floor(cam.y / step) * step; gy < cam.y + H + step; gy += step) {
      const t = terrainAt(gx + step / 2, gy + step / 2);
      ctx.fillStyle = TERRAIN_COLORS[t];
      ctx.fillRect(gx - cam.x, gy - cam.y, step + 1, step + 1);
    }
  drawRiver(ctx, S, W, H); drawRoads(ctx, S); drawProps(ctx, S, W, H);
  drawTowns(ctx, S); drawLandmarks(ctx, S); drawPickups(ctx, S);
  for (const n of S.npcs) if (inView(S, n.x, n.y, W, H)) drawPerson(ctx, n.x - cam.x, n.y - cam.y, n.hue, n.name, S.t + n.phase);
  for (const e of ENEMIES) if (e.alive && inView(S, e.x, e.y, W, H)) drawEnemy(ctx, S, e);
  drawVehicles(ctx, S); drawHero(ctx, S, W, H);
  drawWeather(ctx, S, W, H);
}
const inView = (S, x, y, W, H) => x > S.cam.x - 90 && x < S.cam.x + W + 90 && y > S.cam.y - 90 && y < S.cam.y + H + 90;

function drawRiver(ctx, S, W, H) {
  ctx.strokeStyle = "#35799c"; ctx.lineCap = "round";
  for (const [wdt, col] of [[320, "#2e6f8e"], [250, "#35799c"], [120, "#478fb3"]]) {
    ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.beginPath();
    for (let y = S.cam.y - 100; y < S.cam.y + H + 100; y += 60) {
      const x = riverX(y) - S.cam.x, yy = y - S.cam.y;
      y === S.cam.y - 100 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "#2e6f8e";
  ctx.beginPath(); ctx.ellipse(3560 - S.cam.x, 2260 - S.cam.y, 620, 430, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(760 - S.cam.x, 3300 - S.cam.y, 520, 300, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const y = S.cam.y + ((i * 173 + S.t * 26) % (H + 80)) - 40;
    const x = riverX(y) - S.cam.x + Math.sin(i * 7.3) * 90;
    ctx.beginPath(); ctx.moveTo(x - 34, y - S.cam.y); ctx.lineTo(x + 34, y - S.cam.y); ctx.stroke();
  }
  for (const b of BRIDGES) { // plank bridges over the river
    const x = b.x - S.cam.x, y = b.y - S.cam.y;
    ctx.fillStyle = "#8a6844"; ctx.fillRect(x - b.w / 2, y - b.h / 2, b.w, b.h);
    ctx.fillStyle = "#a37c52";
    for (let i = -8; i <= 8; i++) ctx.fillRect(x + i * 22 - 8, y - b.h / 2, 16, b.h);
    ctx.fillStyle = "#6e5233"; ctx.fillRect(x - b.w / 2, y - b.h / 2, b.w, 7); ctx.fillRect(x - b.w / 2, y + b.h / 2 - 7, b.w, 7);
  }
}
function drawRoads(ctx, S) {
  ctx.lineCap = "round";
  for (const [a, b] of ROADS) {
    const A = TOWNS[a], B = TOWNS[b];
    const mx = (A.x + B.x) / 2 + Math.sin(a * 3 + b) * 160, my = (A.y + B.y) / 2 + Math.cos(a + b * 2) * 130;
    for (const [wdt, col] of [[30, "#c9b083"], [20, "#dcc49a"]]) {
      ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.beginPath();
      ctx.moveTo(A.x - S.cam.x, A.y - S.cam.y);
      ctx.quadraticCurveTo(mx - S.cam.x, my - S.cam.y, B.x - S.cam.x, B.y - S.cam.y); ctx.stroke();
    }
  }
}
function drawProps(ctx, S, W, H) {
  for (const f of FLOWERS) if (inView(S, f.x, f.y, W, H)) {
    ctx.fillStyle = f.hue; ctx.beginPath(); ctx.arc(f.x - S.cam.x, f.y - S.cam.y, 3.4, 0, 7); ctx.fill();
  }
  for (const r of REEDS) if (inView(S, r.x, r.y, W, H)) {
    ctx.strokeStyle = "#4d7a4a"; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = -2; i <= 2; i++) { ctx.moveTo(r.x - S.cam.x + i * 5, r.y - S.cam.y); ctx.lineTo(r.x - S.cam.x + i * 7, r.y - S.cam.y - 26 * r.s); }
    ctx.stroke();
  }
  const sorted = [...TREES, ...ROCKS].filter((p) => inView(S, p.x, p.y, W, H)).sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const x = p.x - S.cam.x, y = p.y - S.cam.y;
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.ellipse(x + 8, y + 6, 22 * p.s, 8 * p.s, 0, 0, 7); ctx.fill();
    if (p.pine !== undefined) {
      ctx.fillStyle = "#5d4630"; ctx.fillRect(x - 3, y - 8, 6, 14);
      ctx.fillStyle = p.pine ? "#2f5d3a" : "#4a7d3f";
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y - 16 - i * 13 * p.s, (24 - i * 6) * p.s, 0, 7); ctx.fill(); }
      ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.beginPath(); ctx.arc(x - 7 * p.s, y - 30 * p.s, 9 * p.s, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = "#7d7668"; ctx.beginPath();
      ctx.moveTo(x - 20 * p.s, y + 8); ctx.lineTo(x - 6 * p.s, y - 22 * p.s); ctx.lineTo(x + 14 * p.s, y - 14 * p.s); ctx.lineTo(x + 22 * p.s, y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#98907e"; ctx.beginPath(); ctx.moveTo(x - 6 * p.s, y - 22 * p.s); ctx.lineTo(x + 14 * p.s, y - 14 * p.s); ctx.lineTo(x, y + 4); ctx.closePath(); ctx.fill();
    }
  }
}
function drawTowns(ctx, S) {
  for (const hs of HOUSES) {
    const x = hs.x - S.cam.x, y = hs.y - S.cam.y;
    if (x < -120 || y < -120 || x > 1400 || y > 1000) continue;
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(x - hs.w / 2 + 6, y - hs.h / 2 + 8, hs.w, hs.h);
    ctx.fillStyle = "#e9dfc9"; ctx.fillRect(x - hs.w / 2, y - hs.h / 2, hs.w, hs.h);
    ctx.fillStyle = hs.roof; ctx.beginPath();
    ctx.moveTo(x - hs.w / 2 - 6, y - hs.h / 2); ctx.lineTo(x, y - hs.h / 2 - 26); ctx.lineTo(x + hs.w / 2 + 6, y - hs.h / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd977"; ctx.fillRect(x - 12, y - 6, 9, 11); ctx.fillRect(x + 5, y - 6, 9, 11);
    ctx.fillStyle = "#5d4630"; ctx.fillRect(x - 5, y + 4, 10, hs.h / 2 - 4);
  }
  ctx.textAlign = "center";
  for (const tw of TOWNS) {
    const x = tw.x - S.cam.x, y = tw.y - S.cam.y;
    if (x < -220 || y < -220 || x > 1500 || y > 1100) continue;
    ctx.fillStyle = "#6e5233"; ctx.fillRect(x - 3, y - 46, 6, 46);
    ctx.fillStyle = tw.hue; ctx.beginPath(); ctx.moveTo(x + 3, y - 46); ctx.lineTo(x + 34, y - 38); ctx.lineTo(x + 3, y - 30); ctx.closePath(); ctx.fill();
    label(ctx, tw.name, x, y - 58, 25, "#fff8e6");
    label(ctx, tw.kind, x, y + 34, 15, "rgba(255,248,230,.85)");
  }
}
function label(ctx, text, x, y, size, color) {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = "center";
  ctx.lineWidth = 5; ctx.strokeStyle = "rgba(20,26,18,.75)"; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function drawLandmarks(ctx, S) {
  for (const lm of LANDMARKS) {
    const x = lm.x - S.cam.x, y = lm.y - S.cam.y;
    if (x < -200 || y < -200 || x > 1480 || y > 1080) continue;
    const beacon = lm.kind === "beacon";
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(x + 8, y + 8, beacon ? 46 : 26, 10, 0, 0, 7); ctx.fill();
    if (beacon) {
      ctx.fillStyle = "#d8d2c2"; ctx.beginPath(); ctx.moveTo(x - 30, y + 10); ctx.lineTo(x - 15, y - 150); ctx.lineTo(x + 15, y - 150); ctx.lineTo(x + 30, y + 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#8a6844"; ctx.fillRect(x - 24, y - 178, 48, 30);
      const lit = S.beaconLit;
      ctx.fillStyle = lit ? "#ffd23e" : "#5a5348"; ctx.beginPath(); ctx.arc(x, y - 163, lit ? 17 + Math.sin(S.t * 6) * 3 : 11, 0, 7); ctx.fill();
      if (lit) { const g = ctx.createRadialGradient(x, y - 163, 8, x, y - 163, 260); g.addColorStop(0, "rgba(255,210,62,.55)"); g.addColorStop(1, "rgba(255,210,62,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 163, 260, 0, 7); ctx.fill(); }
    } else if (lm.kind === "tower" || lm.kind === "mill") {
      ctx.fillStyle = "#cfc7b2"; ctx.fillRect(x - 15, y - 78, 30, 88);
      ctx.fillStyle = "#a34a3a"; ctx.beginPath(); ctx.moveTo(x - 21, y - 78); ctx.lineTo(x, y - 108); ctx.lineTo(x + 21, y - 78); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd977"; ctx.fillRect(x - 5, y - 62, 10, 13);
    } else if (lm.kind === "stones" || lm.kind === "ruin" || lm.kind === "bones") {
      ctx.fillStyle = "#b9b2a0";
      for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * 26 - 8, y - 44 - Math.abs(i) * -10, 16, 54);
      ctx.fillRect(x - 38, y - 58, 76, 12);
    } else if (lm.kind === "tree") {
      ctx.strokeStyle = "#4a3826"; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x - 8, y - 62); ctx.stroke();
      ctx.fillStyle = "#3c6b40"; ctx.beginPath(); ctx.arc(x - 8, y - 82, 42, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = "#e9dfc9"; ctx.fillRect(x - 20, y - 34, 40, 44);
      ctx.fillStyle = "#7a5c8e"; ctx.beginPath(); ctx.moveTo(x - 26, y - 34); ctx.lineTo(x, y - 58); ctx.lineTo(x + 26, y - 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd977"; ctx.beginPath(); ctx.arc(x, y - 16, 6, 0, 7); ctx.fill();
    }
    if (lm.found || beacon) label(ctx, lm.name, x, y - (beacon ? 196 : 92), beacon ? 24 : 16, "#ffe9a8");
  }
}
function drawPickups(ctx, S) {
  for (const sh of SHARDS) {
    if (sh.taken) continue;
    const x = sh.x - S.cam.x, y = sh.y - S.cam.y + Math.sin(S.t * 3 + sh.bob) * 3;
    if (x < -40 || y < -40 || x > 1320 || y > 940) continue;
    ctx.fillStyle = "#fdf6d8"; ctx.beginPath();
    ctx.moveTo(x, y - 13); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 13); ctx.lineTo(x - 8, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#d8b84a"; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const hb of HERBS) {
    if (hb.taken) continue;
    const x = hb.x - S.cam.x, y = hb.y - S.cam.y;
    if (x < -40 || y < -40 || x > 1320 || y > 940) continue;
    ctx.fillStyle = "#57c96b"; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    ctx.fillStyle = "#eaffea"; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("+", x, y + 5);
  }
}
export function drawPerson(ctx, x, y, hue, name, t) {
  const bob = Math.sin(t * 6) * 2;
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(x, y + 15, 13, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = hue; ctx.beginPath(); ctx.moveTo(x - 11, y + 15); ctx.lineTo(x - 7, y - 8 + bob); ctx.lineTo(x + 7, y - 8 + bob); ctx.lineTo(x + 11, y + 15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f0c8a0"; ctx.beginPath(); ctx.arc(x, y - 16 + bob, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#3a2c20"; ctx.beginPath(); ctx.arc(x, y - 20 + bob, 8.5, Math.PI, 7); ctx.fill();
  if (name) label(ctx, name, x, y - 34, 14, "rgba(255,248,230,.92)");
}
function drawEnemy(ctx, S, e) {
  const x = e.x - S.cam.x, y = e.y - S.cam.y;
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(x, y + 12, 20, 6, 0, 0, 7); ctx.fill();
  if (e.kind === "toll bandit") { drawPerson(ctx, x, y, e.hitFlash > 0 ? "#ffffff" : "#4a3a4a", "toll bandit", S.t * 2 + e.phase); }
  else {
    ctx.fillStyle = e.hitFlash > 0 ? "#ffffff" : "#565064";
    ctx.beginPath(); ctx.ellipse(x, y, 24, 13, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 24, y - 7, 10, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 18, y - 15); ctx.lineTo(x + 22, y - 26); ctx.lineTo(x + 27, y - 15); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#565064"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 23, y - 3); ctx.lineTo(x - 38, y - 14 + Math.sin(S.t * 7 + e.phase) * 4); ctx.stroke();
    ctx.fillStyle = "#ffcf4a"; ctx.beginPath(); ctx.arc(x + 27, y - 9, 2.6, 0, 7); ctx.fill();
    label(ctx, e.kind, x, y - 34, 13, "rgba(255,220,220,.9)");
  }
  ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(x - 22, y - 30, 44, 6);
  ctx.fillStyle = "#e05252"; ctx.fillRect(x - 22, y - 30, 44 * Math.max(0, e.hp / e.maxHp), 6);
}
function drawVehicles(ctx, S) {
  for (const v of S.vehicles) {
    const x = v.x - S.cam.x, y = v.y - S.cam.y;
    if (x < -140 || y < -140 || x > 1420 || y > 1040) continue;
    ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(x, y + 14, 40, 9, 0, 0, 7); ctx.fill();
    if (v.kind === "skiff") {
      ctx.fillStyle = "#7a5230"; ctx.beginPath();
      ctx.moveTo(x - 44, y); ctx.lineTo(x - 28, y + 15); ctx.lineTo(x + 30, y + 15); ctx.lineTo(x + 48, y - 4); ctx.lineTo(x + 30, y - 13); ctx.lineTo(x - 30, y - 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e8dcc0"; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x, y - 58); ctx.lineTo(x + 30, y - 14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#5d4630"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y - 60); ctx.stroke();
    } else {
      ctx.fillStyle = "#8a6844"; ctx.fillRect(x - 36, y - 16, 62, 30);
      ctx.fillStyle = "#e8dcc0"; ctx.beginPath(); ctx.arc(x - 5, y - 16, 26, Math.PI, 7); ctx.fill();
      ctx.fillStyle = "#4a3826";
      for (const wx of [-24, 16]) { ctx.beginPath(); ctx.arc(x + wx, y + 18, 11, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#9a8a76"; ctx.beginPath(); ctx.ellipse(x + 48, y - 2, 20, 11, 0, 0, 7); ctx.fill(); // mule
      ctx.beginPath(); ctx.arc(x + 66, y - 12, 8, 0, 7); ctx.fill();
      ctx.fillRect(x + 60, y - 28, 4, 12); ctx.fillRect(x + 67, y - 28, 4, 12);
    }
    label(ctx, v.name, x, y - 72, 15, "#ffe9a8");
  }
}
function drawHero(ctx, S, W, H) {
  const x = S.px - S.cam.x, y = S.py - S.cam.y;
  if (S.swing > 0) {
    ctx.strokeStyle = "rgba(255,240,190,.9)"; ctx.lineWidth = 7; ctx.beginPath();
    ctx.arc(x, y, 58, S.aim - 1.1 + (0.22 - S.swing) * 6, S.aim - 0.4 + (0.22 - S.swing) * 6); ctx.stroke();
  }
  drawPerson(ctx, x, y, "#b63a2e", "", S.moving ? S.t * 1.6 : 0);
  ctx.strokeStyle = "#6e4a26"; ctx.lineWidth = 5; ctx.beginPath(); // courier staff
  ctx.moveTo(x + 13, y + 14); ctx.lineTo(x + 20, y - 30); ctx.stroke();
  ctx.fillStyle = "#ffd23e"; ctx.beginPath(); ctx.arc(x + 20, y - 34, 6, 0, 7); ctx.fill(); // lantern
  ctx.fillStyle = "#f4e8c8"; ctx.fillRect(x - 17, y - 4, 13, 16); // letter satchel
  label(ctx, "Nara", x, y - 48, 17, "#ffffff");
  // objective arrow at screen edge of hero
  const q = QUESTS[S.quest];
  if (q && S.objective) {
    const ang = Math.atan2(S.objective.y - S.py, S.objective.x - S.px);
    const ax = x + Math.cos(ang) * 74, ay = y + Math.sin(ang) * 74;
    ctx.fillStyle = "#ffd23e"; ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
function drawWeather(ctx, S, W, H) {
  const dusk = S.dayT; // 0 noon -> 1 dusk
  if (dusk > 0.55) { ctx.fillStyle = `rgba(38,26,66,${(dusk - 0.55) * 0.62})`; ctx.fillRect(0, 0, W, H); }
  if (S.rain) {
    ctx.strokeStyle = "rgba(190,220,255,.5)"; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (i * 149 + S.t * 320) % W, y = (i * 97 + S.t * 620) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 18);
    }
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(10,14,10,.38)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

export function drawHUD(ctx, S, W, H) {
  ctx.textAlign = "left";
  panel(ctx, 16, 14, 430, 118);
  ctx.font = `bold 30px ${FONT}`; ctx.fillStyle = "#ffe9a8";
  ctx.fillText("SALTROAD", 32, 52);
  ctx.font = `16px ${FONT}`; ctx.fillStyle = "#e8dfc8";
  ctx.fillText("Nara crosses the Drowned Vale — 9 towns · 40 landmarks", 32, 76);
  bar(ctx, 32, 88, 190, 13, S.hp / 100, "#e05252", `HP ${Math.ceil(S.hp)}`);
  bar(ctx, 234, 88, 150, 13, S.stamina / 100, "#57c96b", "stamina");
  ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = "#ffd23e";
  ctx.fillText(`coins ${S.coins}   salt shards ${S.shards}   herbs ${S.herbs} (H)`, 32, 124);

  const q = QUESTS[S.quest];
  panel(ctx, W - 446, 14, 430, q ? 118 : 78);
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = "#9fd8e8";
  ctx.fillText(q ? `QUEST ${S.quest + 1} / ${QUESTS.length}` : "THE VALE REMEMBERS", W - 430, 40);
  ctx.font = `bold 23px ${FONT}`; ctx.fillStyle = "#fff8e6";
  ctx.fillText(q ? q.title : "Beacon lit — you crossed the Vale", W - 430, 68);
  ctx.font = `16px ${FONT}`; ctx.fillStyle = "#e8dfc8";
  if (q) {
    wrap(ctx, q.text + (S.questNote ? `  (${S.questNote})` : ""), W - 430, 92, 398, 20);
    if (S.objective) {
      const d = Math.round(Math.hypot(S.objective.x - S.px, S.objective.y - S.py));
      ctx.fillStyle = "#ffd23e"; ctx.font = `bold 16px ${FONT}`;
      ctx.fillText(`follow the gold arrow · ${d} paces`, W - 430, 128);
    }
  }
  drawMinimap(ctx, S, W, H);
  // dusk clock
  panel(ctx, W / 2 - 150, 14, 300, 52);
  ctx.textAlign = "center"; ctx.font = `bold 19px ${FONT}`; ctx.fillStyle = S.dayT > 0.8 ? "#ff9a6a" : "#ffe9a8";
  const mins = Math.max(0, Math.round((1 - S.dayT) * 12));
  ctx.fillText(S.beaconLit ? "the Beacon burns" : `dusk in ${mins} min — light the Beacon`, W / 2, 47);
  ctx.textAlign = "left";
  if (S.banner) {
    ctx.textAlign = "center"; ctx.font = `bold 40px ${FONT}`;
    ctx.lineWidth = 8; ctx.strokeStyle = "rgba(20,26,18,.8)"; ctx.strokeText(S.banner, W / 2, 128);
    ctx.fillStyle = "#ffe9a8"; ctx.fillText(S.banner, W / 2, 128); ctx.textAlign = "left";
  }
  if (S.dialogue) {
    panel(ctx, W / 2 - 380, H - 168, 760, 104);
    ctx.font = `bold 20px ${FONT}`; ctx.fillStyle = "#ffe9a8"; ctx.fillText(S.dialogue.who, W / 2 - 356, H - 132);
    ctx.font = `19px ${FONT}`; ctx.fillStyle = "#fff8e6";
    wrap(ctx, S.dialogue.text, W / 2 - 356, H - 104, 712, 24);
  }
  if (S.toast) {
    ctx.textAlign = "center"; ctx.font = `bold 21px ${FONT}`;
    ctx.lineWidth = 6; ctx.strokeStyle = "rgba(20,26,18,.8)"; ctx.strokeText(S.toast, W / 2, H - 86);
    ctx.fillStyle = "#ffd23e"; ctx.fillText(S.toast, W / 2, H - 86); ctx.textAlign = "left";
  }
  ctx.font = `15px ${FONT}`; ctx.fillStyle = "rgba(255,248,230,.92)";
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,26,18,.7)";
  ctx.strokeText(CONTROLS, 18, H - 18); ctx.fillText(CONTROLS, 18, H - 18);
  if (S.over) drawEnd(ctx, S, W, H);
  if (S.mapOpen) drawFullMap(ctx, S, W, H);
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(18,24,20,.78)"; ctx.strokeStyle = "rgba(255,217,119,.55)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}
function bar(ctx, x, y, w, h, frac, color, text) {
  ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = "#fff"; ctx.fillText(text, x + 6, y + 11);
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(" "); let line = "", yy = y;
  for (const wd of words) {
    if (ctx.measureText(line + wd).width > maxW && line) { ctx.fillText(line, x, yy); line = ""; yy += lh; }
    line += wd + " ";
  }
  ctx.fillText(line, x, yy);
}
function drawMinimap(ctx, S, W, H) {
  const mw = 252, mh = 189, x0 = W - mw - 16, y0 = H - mh - 16, sx = mw / WORLD.w, sy = mh / WORLD.h;
  panel(ctx, x0 - 6, y0 - 6, mw + 12, mh + 12);
  ctx.fillStyle = "#6f9a58"; ctx.fillRect(x0, y0, mw, mh);
  ctx.strokeStyle = "#35799c"; ctx.lineWidth = 9; ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 180) { const x = x0 + riverX(y) * sx, yy = y0 + y * sy; y === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
  ctx.stroke();
  ctx.fillStyle = "#35799c"; ctx.beginPath(); ctx.ellipse(x0 + 3560 * sx, y0 + 2260 * sy, 620 * sx, 430 * sy, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#dcc49a"; ctx.lineWidth = 2.4;
  for (const [a, b] of ROADS) { ctx.beginPath(); ctx.moveTo(x0 + TOWNS[a].x * sx, y0 + TOWNS[a].y * sy); ctx.lineTo(x0 + TOWNS[b].x * sx, y0 + TOWNS[b].y * sy); ctx.stroke(); }
  for (const tw of TOWNS) { ctx.fillStyle = tw.hue; ctx.beginPath(); ctx.arc(x0 + tw.x * sx, y0 + tw.y * sy, 4.6, 0, 7); ctx.fill(); }
  if (S.objective) {
    ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 2.6; ctx.setLineDash([6, 5]); ctx.beginPath();
    ctx.moveTo(x0 + S.px * sx, y0 + S.py * sy); ctx.lineTo(x0 + S.objective.x * sx, y0 + S.objective.y * sy); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ffd23e"; ctx.beginPath(); ctx.arc(x0 + S.objective.x * sx, y0 + S.objective.y * sy, 6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#b63a2e"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x0 + S.px * sx, y0 + S.py * sy, 5.4, 0, 7); ctx.fill(); ctx.stroke();
  ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = "#fff8e6"; ctx.fillText("THE DROWNED VALE — M for map", x0 + 4, y0 + 16);
}
export function drawFullMap(ctx, S, W, H) {
  ctx.fillStyle = "rgba(12,16,14,.985)"; ctx.fillRect(0, 0, W, H);
  const mw = W - 160, mh = H - 150, x0 = 80, y0 = 84, sx = mw / WORLD.w, sy = mh / WORLD.h;
  ctx.fillStyle = "#7aa95c"; ctx.fillRect(x0, y0, mw, mh);
  ctx.fillStyle = "#8d8577"; ctx.fillRect(x0, y0, mw, 620 * sy);
  ctx.fillStyle = "#e6ddc4"; ctx.fillRect(x0 + 3900 * sx, y0 + 1900 * sy, mw - 3900 * sx, mh - 1900 * sy);
  ctx.fillStyle = "#47754c"; ctx.fillRect(x0, y0 + 620 * sy, 1700 * sx, 1480 * sy);
  ctx.strokeStyle = "#35799c"; ctx.lineWidth = 26; ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 120) { const x = x0 + riverX(y) * sx, yy = y0 + y * sy; y === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
  ctx.stroke();
  ctx.fillStyle = "#35799c"; ctx.beginPath(); ctx.ellipse(x0 + 3560 * sx, y0 + 2260 * sy, 620 * sx, 430 * sy, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#e8d9ae"; ctx.lineWidth = 5;
  for (const [a, b] of ROADS) { ctx.beginPath(); ctx.moveTo(x0 + TOWNS[a].x * sx, y0 + TOWNS[a].y * sy); ctx.lineTo(x0 + TOWNS[b].x * sx, y0 + TOWNS[b].y * sy); ctx.stroke(); }
  ctx.fillStyle = "#ffe9a8";
  for (const lm of LANDMARKS) if (lm.found) { ctx.beginPath(); ctx.arc(x0 + lm.x * sx, y0 + lm.y * sy, 3.4, 0, 7); ctx.fill(); }
  if (S.objective) {
    ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 4; ctx.setLineDash([12, 9]); ctx.beginPath();
    ctx.moveTo(x0 + S.px * sx, y0 + S.py * sy); ctx.lineTo(x0 + S.objective.x * sx, y0 + S.objective.y * sy); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const tw of TOWNS) {
    const x = x0 + tw.x * sx, y = y0 + tw.y * sy;
    ctx.fillStyle = tw.hue; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff8e6"; ctx.lineWidth = 2; ctx.stroke();
    label(ctx, tw.name, x, y - 16, 21, "#fff8e6");
  }
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#b63a2e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x0 + S.px * sx, y0 + S.py * sy, 8, 0, 7); ctx.fill(); ctx.stroke();
  label(ctx, "Nara", x0 + S.px * sx, y0 + S.py * sy + 30, 18, "#ffffff");
  ctx.textAlign = "center"; ctx.font = `bold 34px ${FONT}`; ctx.fillStyle = "#ffe9a8";
  ctx.fillText("THE DROWNED VALE — nine towns, one salt road, dusk coming", W / 2, 52);
  ctx.font = `17px ${FONT}`; ctx.fillStyle = "#e8dfc8";
  ctx.fillText(`landmarks found ${LANDMARKS.filter((l) => l.found).length} / 40 · gold dashes = your route · M to close`, W / 2, H - 30);
  ctx.textAlign = "left";
}
function drawEnd(ctx, S, W, H) {
  ctx.fillStyle = "rgba(10,12,20,.62)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, H / 2 - 190, 720, 380);
  ctx.textAlign = "center";
  ctx.font = `bold 52px ${FONT}`; ctx.fillStyle = S.won ? "#ffd23e" : "#ff9a6a";
  ctx.fillText(S.won ? "THE BEACON BURNS" : "DUSK TAKES THE ROAD", W / 2, H / 2 - 104);
  ctx.font = `21px ${FONT}`; ctx.fillStyle = "#fff8e6"; ctx.textAlign = "left";
  wrap(ctx, S.won
    ? "Nara lit the Beacon of the Vale. Nine towns see the light, the tide road stays open, and the salt bells ring all night."
    : "The light failed this time. The Vale keeps its road for a courier who runs it again at dawn.",
    W / 2 - 320, H / 2 - 52, 640, 28);
  ctx.textAlign = "center";
  ctx.font = `bold 22px ${FONT}`; ctx.fillStyle = "#ffe9a8";
  ctx.fillText(`quests ${Math.min(S.quest, QUESTS.length)}/${QUESTS.length} · landmarks ${LANDMARKS.filter((l) => l.found).length}/40 · coins ${S.coins} · shards ${S.shards}`, W / 2, H / 2 + 78);
  ctx.font = `19px ${FONT}`; ctx.fillStyle = "#e8dfc8";
  ctx.fillText("Press R to run the salt road again", W / 2, H / 2 + 128);
  ctx.textAlign = "left";
}
