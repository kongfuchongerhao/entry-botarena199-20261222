// Canvas art: a rusted dusk arena, two asymmetric mech silhouettes, and a
// gantry crane that lowers the current order's crate between them. Pure
// drawing from duel state; no game logic lives here.

export function drawArena(ctx, W, H, view) {
  sky(ctx, W, H);
  stands(ctx, W, H);
  floor(ctx, W, H);
  crane(ctx, W, H, view);
  mech(ctx, W * 0.20, H * 0.86, 1, view.colorA, view.poseA, view.nameA);
  mech(ctx, W * 0.80, H * 0.86, -1, view.colorB, view.poseB, view.nameB);
  if (view.flash) sparks(ctx, W / 2, H * 0.52, view.flash);
  vignette(ctx, W, H);
}

function sky(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a1638'); g.addColorStop(0.45, '#7a2d2b');
  g.addColorStop(0.72, '#d97b3f'); g.addColorStop(1, '#3a1e12');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd98a'; // low sun behind the gantry
  ctx.beginPath(); ctx.arc(W / 2, H * 0.58, H * 0.17, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(42,22,56,.55)';
  for (let i = 0; i < 7; i++) ctx.fillRect(0, H * (0.08 + i * 0.07), W, 3);
}

function stands(ctx, W, H) {
  ctx.fillStyle = '#1d1020';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.62); ctx.lineTo(W * 0.16, H * 0.40);
  ctx.lineTo(W * 0.30, H * 0.62); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, H * 0.62); ctx.lineTo(W * 0.84, H * 0.40);
  ctx.lineTo(W * 0.70, H * 0.62); ctx.closePath(); ctx.fill();
  // crowd pin-lights + floodlight masts
  for (let i = 0; i < 130; i++) {
    const side = i % 2 ? 0.03 + (i * 37 % 22) / 100 : 0.75 + (i * 41 % 22) / 100;
    ctx.fillStyle = i % 5 ? 'rgba(255,205,140,.5)' : 'rgba(127,224,195,.7)';
    ctx.fillRect(W * side, H * (0.46 + (i * 29 % 14) / 100), 2.5, 2.5);
  }
  for (const x of [0.06, 0.94]) {
    ctx.strokeStyle = '#120a14'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(W * x, H * 0.66); ctx.lineTo(W * x, H * 0.16); ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc(W * x + (c - 1) * 13, H * 0.14 + r * 13, 4.5, 0, 7); ctx.fill();
    }
    const glow = ctx.createRadialGradient(W * x, H * 0.15, 4, W * x, H * 0.15, H * 0.4);
    glow.addColorStop(0, 'rgba(255,220,150,.30)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }
}

function floor(ctx, W, H) {
  const g = ctx.createLinearGradient(0, H * 0.66, 0, H);
  g.addColorStop(0, '#5a3220'); g.addColorStop(1, '#241209');
  ctx.fillStyle = g; ctx.fillRect(0, H * 0.66, W, H * 0.34);
  ctx.strokeStyle = 'rgba(255,180,110,.28)'; ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * W * 0.035, H * 0.66);
    ctx.lineTo(W / 2 + i * W * 0.11, H); ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const y = H * (0.70 + i * 0.085);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // centre ring the crate drops into
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(W / 2, H * 0.87, W * 0.13, H * 0.055, 0, 0, 7); ctx.stroke();
}

function crane(ctx, W, H, view) {
  const x = W / 2, top = H * 0.05, dropY = H * (0.30 + view.crateDrop * 0.34);
  ctx.strokeStyle = '#160d12'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(W * 0.30, top); ctx.lineTo(W * 0.70, top); ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = '#2c1a20';
  for (let i = 0; i <= 10; i++) {
    const px = W * (0.30 + i * 0.04);
    ctx.beginPath(); ctx.moveTo(px, top - 8); ctx.lineTo(px + W * 0.02, top + 8); ctx.stroke();
  }
  ctx.strokeStyle = '#0f090d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 26, top); ctx.lineTo(x - 20, dropY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 26, top); ctx.lineTo(x + 20, dropY); ctx.stroke();
  // the order crate: width grows with capacity units, stamped with ceiling
  const cw = 44 + view.orderSize * 17, ch = 52;
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x - cw / 2, dropY, cw, ch);
  ctx.fillStyle = '#a06a33'; ctx.fillRect(x - cw / 2, dropY, cw, 10);
  ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 3;
  ctx.strokeRect(x - cw / 2, dropY, cw, ch);
  ctx.beginPath();
  ctx.moveTo(x - cw / 2, dropY); ctx.lineTo(x + cw / 2, dropY + ch);
  ctx.moveTo(x + cw / 2, dropY); ctx.lineTo(x - cw / 2, dropY + ch); ctx.stroke();
  ctx.fillStyle = '#ffe9c4'; ctx.font = 'bold 21px Courier New'; ctx.textAlign = 'center';
  ctx.fillText(view.orderSize + 'u · ≤' + view.ceiling, x, dropY + ch + 24);
}

// Asymmetric mech: hunched hull, one cannon arm, one claw arm, antenna.
// pose: 'idle' | 'win' (arm raised) | 'lose' (slumped)
function mech(ctx, x, groundY, dir, color, pose, name) {
  const s = groundY / 300;
  ctx.save(); ctx.translate(x, groundY); ctx.scale(dir * s, s);
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(0, 4, 78, 13, 0, 0, 7); ctx.fill();
  const slump = pose === 'lose' ? 14 : 0;
  // legs: one piston, one tracked foot
  ctx.fillStyle = '#241318';
  ctx.fillRect(-38, -88, 20, 88); ctx.fillRect(16, -74, 18, 74);
  ctx.fillRect(-52, -14, 52, 14); ctx.fillRect(6, -12, 58, 12);
  ctx.fillStyle = color; ctx.fillRect(-38, -88, 20, 10);
  // hull
  ctx.fillStyle = '#33202a';
  ctx.beginPath();
  ctx.moveTo(-58, -84); ctx.lineTo(-44, -168 + slump); ctx.lineTo(30, -182 + slump);
  ctx.lineTo(62, -128 + slump); ctx.lineTo(48, -84); ctx.closePath(); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-44, -168 + slump); ctx.lineTo(30, -182 + slump);
  ctx.lineTo(40, -158 + slump); ctx.lineTo(-34, -146 + slump); ctx.closePath(); ctx.fill();
  // chest core + vents
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(2, -122 + slump, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#17100d';
  for (let i = 0; i < 3; i++) ctx.fillRect(-40, -118 + i * 11 + slump, 26, 5);
  // head dome, single eye, antenna
  ctx.fillStyle = '#241318';
  ctx.beginPath(); ctx.arc(18, -196 + slump, 21, Math.PI, 0); ctx.fill();
  ctx.fillRect(-3, -196 + slump, 42, 12);
  ctx.fillStyle = pose === 'lose' ? '#7a4a3a' : '#7fe0c3';
  ctx.beginPath(); ctx.arc(28, -192 + slump, 5.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#241318'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(2, -212 + slump); ctx.lineTo(-16, -252 + slump); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(-16, -254 + slump, 6, 0, 7); ctx.fill();
  // cannon arm (front) — raised on a win
  const raise = pose === 'win' ? -64 : 0;
  ctx.save(); ctx.translate(46, -150 + slump); ctx.rotate(raise * Math.PI / 180);
  ctx.fillStyle = '#241318'; ctx.fillRect(0, -11, 74, 22);
  ctx.fillStyle = color; ctx.fillRect(58, -14, 22, 28);
  ctx.fillStyle = '#120b08'; ctx.fillRect(74, -6, 16, 12);
  ctx.restore();
  // claw arm (back)
  ctx.strokeStyle = '#241318'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(-46, -148 + slump);
  ctx.lineTo(-78, -96 + slump); ctx.lineTo(-66, -58 + slump); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 6;
  for (const a of [-0.7, 0, 0.7]) {
    ctx.beginPath(); ctx.moveTo(-66, -58 + slump);
    ctx.lineTo(-66 + Math.sin(a) * 26, -58 + slump + Math.cos(a) * 26); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = color; ctx.font = 'bold 19px Courier New'; ctx.textAlign = 'center';
  ctx.fillText(name, x, groundY + 26);
}

function sparks(ctx, x, y, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r1 = 30, r2 = 58 + (i % 3) * 16;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 0.6);
    ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2 * 0.6);
    ctx.stroke();
  }
}

function vignette(ctx, W, H) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,4,2,.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
