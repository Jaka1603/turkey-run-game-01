// All art is drawn procedurally on canvas — no image files, no network.
// One job: every sprite and backdrop the game shows, in one autumn palette
// (see config.js PALETTE), so the whole game holds one art direction.

import { PALETTE, VIEW } from './config.js';

// ---- helpers ---------------------------------------------------------------

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

// ---- the turkey ------------------------------------------------------------

// Drawn facing right. runPhase drives the legs and the bob; jumping lifts
// the body and tucks the legs; hiding shrinks it into a crouch.
export function drawTurkey(ctx, x, y, opts) {
  const phase = opts.runPhase || 0;
  const jump = opts.jumping ? 1 : 0;
  const hide = opts.hiding ? 1 : 0;
  const scale = opts.scale || 1;
  const bob = Math.sin(phase * 2) * (jump ? 0 : 3);
  const squash = hide ? 0.62 : 1;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale * squash);

  // Tail fan: five arcs, fanned behind the body.
  const fanColors = [
    PALETTE.turkeyFeatherRed,
    PALETTE.turkeyFeatherOrange,
    PALETTE.turkeyFeatherGold,
    PALETTE.turkeyFeatherOrange,
    PALETTE.turkeyFeatherRed,
  ];
  for (let i = 0; i < 5; i += 1) {
    const angle = -Math.PI * 0.5 + (i - 2) * 0.42;
    const fx = -26 + Math.cos(angle) * 30;
    const fy = -18 + Math.sin(angle) * 30;
    ctx.fillStyle = fanColors[i];
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(angle + Math.PI / 2);
    ellipse(ctx, 0, 0, 9, 22);
    ctx.restore();
  }

  // Body and wing. On the second flap the wing beats up high.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, 0, 30, 26);
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.save();
  ctx.translate(-4, -2);
  ctx.rotate(
    opts.flapping ? -1.1 : jump ? -0.5 : Math.sin(phase * 2) * 0.18,
  );
  ellipse(ctx, 0, 0, 18, 12);
  ctx.restore();

  // Legs: two orange sticks that scissor while running, tucked mid-jump.
  ctx.strokeStyle = PALETTE.turkeyLeg;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legSwing = jump ? 0.5 : Math.sin(phase * 2) * 0.6;
  ctx.beginPath();
  ctx.moveTo(-8, 20);
  ctx.lineTo(-8 + Math.sin(legSwing) * 12, 34 - jump * 10);
  ctx.moveTo(8, 20);
  ctx.lineTo(8 - Math.sin(legSwing) * 12, 34 - jump * 10);
  ctx.stroke();

  // Neck, head, beak, wattle, eye.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.fillRect(14, -34, 10, 22);
  ctx.fillStyle = PALETTE.turkeyHead;
  circle(ctx, 22, -38, 12);
  ctx.fillStyle = PALETTE.turkeyBeak;
  poly(ctx, [[32, -40], [46, -35], [32, -31]]);
  ctx.fillStyle = PALETTE.turkeyWattle;
  ellipse(ctx, 26, -26, 4, 7);
  ctx.fillStyle = '#1d1210';
  circle(ctx, 26, -41, 2.5);
  ctx.fillStyle = '#ffffff';
  circle(ctx, 27, -42, 1);

  ctx.restore();
}

// ---- Farmer Bram -----------------------------------------------------------

// Drawn facing right. state: 'chase' | 'search' | 'throw' | 'idle'.
// runPhase drives the legs; in 'search' he stands and scratches his head.
export function drawFarmer(ctx, x, y, opts) {
  const phase = opts.runPhase || 0;
  const state = opts.state || 'chase';
  const scale = opts.scale || 1;
  const bob = state === 'chase' ? Math.abs(Math.sin(phase * 2)) * -4 : 0;
  const searching = state === 'search';

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);

  // Legs: dark boots and blue overall legs, scissoring while chasing.
  const swing = searching ? 0 : Math.sin(phase * 2) * 0.55;
  ctx.strokeStyle = PALETTE.farmerOverallsDark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(-6 + Math.sin(swing) * 16, 0);
  ctx.moveTo(8, -34);
  ctx.lineTo(8 - Math.sin(swing) * 16, 0);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerBoot;
  ellipse(ctx, -6 + Math.sin(swing) * 16, -2, 10, 6);
  ellipse(ctx, 8 - Math.sin(swing) * 16, -2, 10, 6);

  // Torso: red plaid shirt under blue overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-20, -78, 42, 46);
  ctx.fillStyle = PALETTE.farmerShirtDark;
  ctx.fillRect(-20, -62, 42, 4);
  ctx.fillRect(-20, -48, 42, 4);
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-18, -58, 38, 28);
  ctx.fillStyle = PALETTE.farmerOverallsDark;
  ctx.fillRect(-18, -58, 38, 5);

  // Arms: reaching forward while chasing, one raised to throw, one hand
  // scratching the head while searching.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 9;
  if (searching) {
    ctx.beginPath();
    ctx.moveTo(14, -70);
    ctx.lineTo(26, -96);
    ctx.moveTo(-14, -70);
    ctx.lineTo(-22, -46);
    ctx.stroke();
  } else if (state === 'throw') {
    ctx.beginPath();
    ctx.moveTo(14, -70);
    ctx.lineTo(34, -96);
    ctx.moveTo(-14, -70);
    ctx.lineTo(-26, -52);
    ctx.stroke();
    // The carving knife, mid-throw, in his raised hand.
    drawKnife(ctx, 38, -100, -0.7, 1);
  } else {
    const armSwing = Math.sin(phase * 2) * 0.5;
    ctx.beginPath();
    ctx.moveTo(14, -70);
    ctx.lineTo(30 + Math.sin(armSwing) * 8, -52);
    ctx.moveTo(-14, -70);
    ctx.lineTo(-28 - Math.sin(armSwing) * 8, -52);
    ctx.stroke();
  }

  // Head: skin, white beard, angry brows, straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  circle(ctx, 2, -92, 15);
  ctx.fillStyle = PALETTE.farmerBeard;
  ellipse(ctx, 4, -80, 12, 8);
  ctx.fillStyle = '#1d1210';
  circle(ctx, 8, -95, 2);
  ctx.strokeStyle = '#1d1210';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(2, -100);
  ctx.lineTo(12, -97);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, 2, -104, 24, 7);
  ctx.fillRect(-12, -122, 28, 18);
  ctx.fillStyle = PALETTE.farmerHatBand;
  ctx.fillRect(-12, -108, 28, 5);

  ctx.restore();
}

// ---- hazards and props -----------------------------------------------------

// A carving knife: silver blade, brown handle, drawn at an angle.
export function drawKnife(ctx, x, y, angle, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale || 1, scale || 1);
  ctx.fillStyle = PALETTE.knifeBlade;
  poly(ctx, [[-4, -22], [4, -22], [10, 2], [0, 8], [-10, 2]]);
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-5, 6, 10, 16);
  ctx.restore();
}

// The great oven: the kitchen zone's landmark. A black iron box with a
// glowing door, a chimney, and a fire that breathes.
export function drawOven(ctx, x, groundY, t, scale) {
  const s = scale || 1;
  const glow = 0.75 + Math.sin(t * 3) * 0.25;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  ctx.fillStyle = PALETTE.ovenBody;
  ctx.fillRect(-70, -150, 140, 150);
  ctx.fillStyle = '#2a2a31';
  ctx.fillRect(-70, -150, 140, 12);
  // Chimney with smoke puffs.
  ctx.fillRect(34, -196, 26, 50);
  ctx.fillStyle = 'rgba(220, 210, 200, 0.35)';
  for (let i = 0; i < 3; i += 1) {
    const py = -210 - ((t * 22 + i * 26) % 78);
    const px = 47 + Math.sin(t + i * 2) * 6;
    circle(ctx, px, py, 8 + i * 3);
  }
  // Glowing door.
  ctx.fillStyle = `rgba(255, 122, 26, ${glow})`;
  ctx.fillRect(-48, -108, 96, 84);
  ctx.fillStyle = PALETTE.ovenFire;
  ctx.fillRect(-40, -100, 80, 68);
  ctx.fillStyle = PALETTE.ovenBody;
  ctx.fillRect(-40, -100, 80, 10);
  ctx.fillRect(-40, -42, 80, 10);
  ctx.fillRect(-40, -100, 10, 68);
  ctx.fillRect(30, -100, 10, 68);
  // Danger sign: a little turkey silhouette crossed out, painted on the door.
  ctx.fillStyle = '#ffe9c9';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NO TURKEYS', 0, -118);
  ctx.restore();
}

// The dinner table: a white cloth, a domed platter, candles — the meal
// the turkey is running from.
function drawDinnerTable(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  // Hanging copper pots above the table.
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-70, -260);
  ctx.lineTo(-70, -230);
  ctx.moveTo(70, -260);
  ctx.lineTo(70, -230);
  ctx.stroke();
  ctx.fillStyle = '#b85c22';
  ellipse(ctx, -70, -216, 22, 16);
  ellipse(ctx, 70, -216, 22, 16);
  // The table and cloth.
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(-110, -96, 220, 14);
  ctx.fillStyle = '#e8e0d0';
  ctx.fillRect(-104, -82, 208, 82);
  ctx.fillStyle = '#b03a2e';
  ctx.fillRect(-104, -82, 208, 12);
  // The domed platter and two candles.
  ctx.fillStyle = '#c9a06a';
  ellipse(ctx, 0, -96, 44, 8);
  ctx.fillStyle = '#e8ecf0';
  ctx.beginPath();
  ctx.arc(0, -96, 34, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffe9c9';
  ctx.fillRect(-58, -140, 6, 44);
  ctx.fillRect(52, -140, 6, 44);
  ctx.fillStyle = '#ff7a1a';
  ellipse(ctx, -55, -144, 4, 7);
  ellipse(ctx, 55, -144, 4, 7);
  ctx.restore();
}

// A shelf of jam jars on the kitchen wall.
function drawJamShelf(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(-70, 0, 140, 8);
  const jarColors = ['#b03a2e', '#e07830', '#7a8b3d'];
  for (let i = 0; i < 3; i += 1) {
    const jx = -48 + i * 48;
    ctx.fillStyle = jarColors[i];
    ctx.fillRect(jx - 13, -34, 26, 34);
    ctx.fillStyle = '#e8c86a';
    ctx.fillRect(jx - 13, -40, 26, 8);
  }
  ctx.restore();
}

// A hay bale: a hiding spot. The turkey ducks behind it when hidden.
export function drawHay(ctx, x, groundY, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  ctx.fillStyle = PALETTE.hay;
  ellipse(ctx, 0, -26, 46, 30);
  ctx.fillStyle = PALETTE.hayDark;
  ctx.beginPath();
  ctx.ellipse(0, -26, 46, 30, 0, 0.4, Math.PI - 0.4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 14, -52);
    ctx.lineTo(i * 14 + 6, -8);
    ctx.stroke();
  }
  ctx.restore();
}

// A wooden fence to jump.
export function drawFence(ctx, x, groundY, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  ctx.fillStyle = PALETTE.fenceDark;
  ctx.fillRect(-34, -58, 8, 58);
  ctx.fillRect(26, -58, 8, 58);
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(-40, -52, 80, 9);
  ctx.fillRect(-40, -30, 80, 9);
  ctx.restore();
}

// A rolling pumpkin: round, ribbed, with a stem.
export function drawPumpkin(ctx, x, y, angle, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  ctx.fillStyle = PALETTE.pumpkin;
  ellipse(ctx, 0, 0, 26, 22);
  ctx.strokeStyle = PALETTE.pumpkinDark;
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(i * 9, 0, 7, 20, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a6b3f';
  ctx.fillRect(-3, -30, 7, 12);
  ctx.restore();
}

// A corn pickup: golden kernels in a green husk, bobbing and glowing.
export function drawCorn(ctx, x, y, t, golden) {
  const bob = Math.sin(t * 4 + x * 0.05) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  if (golden) {
    ctx.fillStyle = 'rgba(255, 201, 59, 0.3)';
    circle(ctx, 0, 0, 22 + Math.sin(t * 5) * 3);
  }
  ctx.fillStyle = golden ? '#ffd94a' : PALETTE.cornKernel;
  ellipse(ctx, 0, 0, 8, 14);
  ctx.fillStyle = PALETTE.cornHusk;
  poly(ctx, [[-8, 6], [-14, 20], [-2, 12]]);
  poly(ctx, [[8, 6], [14, 20], [2, 12]]);
  ctx.restore();
}

// A mud puddle that slows the turkey.
export function drawMud(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = PALETTE.mud;
  ellipse(ctx, 0, -4, 52, 9);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ellipse(ctx, -16, -6, 18, 3);
  ctx.restore();
}

// A hot oven vent on the kitchen floor: a grate with fire licking out.
export function drawVent(ctx, x, groundY, t) {
  const flicker = 0.6 + Math.sin(t * 9 + x) * 0.4;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#2a2a31';
  ctx.fillRect(-34, -12, 68, 12);
  ctx.fillStyle = `rgba(255, ${Math.floor(120 + flicker * 80)}, 26, ${flicker})`;
  for (let i = 0; i < 3; i += 1) {
    const fx = -20 + i * 20;
    const fh = 18 + Math.sin(t * 11 + i * 2) * 8;
    poly(ctx, [[fx - 7, -12], [fx, -12 - fh], [fx + 7, -12]]);
  }
  ctx.restore();
}

// ---- backdrops ------------------------------------------------------------

// Sky gradient + low autumn sun + far hills. The gradient comes from the
// zone, so each stage reads differently at a glance.
export function drawSky(ctx, zone, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, zone.skyTop);
  grad.addColorStop(0.55, zone.skyMid);
  grad.addColorStop(1, zone.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Low sun, warm and huge.
  const sunX = VIEW.width - 220;
  const sunY = 150;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  sunGlow.addColorStop(0, 'rgba(255, 236, 180, 0.9)');
  sunGlow.addColorStop(1, 'rgba(255, 236, 180, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 190, sunY - 190, 380, 380);
  ctx.fillStyle = '#ffe9b0';
  circle(ctx, sunX, sunY, 52);

  // A few drifting clouds.
  ctx.fillStyle = 'rgba(255, 243, 214, 0.55)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((t * 6 + i * 430) % (VIEW.width + 320)) - 160;
    const cy = 70 + i * 46;
    ellipse(ctx, cx, cy, 62, 16);
    ellipse(ctx, cx + 40, cy + 6, 44, 13);
  }
}

// Far hills and the zone's landmark silhouette, parallaxed by scrollX.
// Farmyard: red barn + windmill. Cornfield: tall corn rows + scarecrow.
// Kitchen: the farmhouse wall, window, and the oven chimney row.
export function drawBackdrop(ctx, zone, scrollX, t) {
  // Far hills.
  ctx.fillStyle = zone.groundDark;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.groundY);
  for (let x = 0; x <= VIEW.width; x += 40) {
    const wx = x + scrollX * 0.2;
    const y = VIEW.groundY - 60 - Math.sin(wx * 0.004) * 42 - Math.sin(wx * 0.011) * 18;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.width, VIEW.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  if (zone.key === 'farmyard') {
    // Red barn, parallax 0.35.
    const bx = 900 - ((scrollX * 0.35) % 1600);
    drawBarn(ctx, bx, VIEW.groundY);
    drawBarn(ctx, bx + 1600, VIEW.groundY);
    // Windmill.
    const wx = 240 - ((scrollX * 0.3) % 1400);
    drawWindmill(ctx, wx, VIEW.groundY, t);
    drawWindmill(ctx, wx + 1400, VIEW.groundY, t);
  } else if (zone.key === 'cornfield') {
    // Tall corn rows along the back, parallax 0.5.
    for (let i = 0; i < 26; i += 1) {
      const wx = i * 97 - ((scrollX * 0.5) % 97);
      const sway = Math.sin(t * 1.4 + i) * 5;
      drawCornStalk(ctx, wx + sway, VIEW.groundY - 8, 150 + (i % 3) * 22);
    }
    // Scarecrow.
    const sx = 640 - ((scrollX * 0.45) % 1800);
    drawScarecrow(ctx, sx, VIEW.groundY);
    drawScarecrow(ctx, sx + 1800, VIEW.groundY);
  } else {
    // Kitchen: farmhouse wall with a window and hanging garlic.
    ctx.fillStyle = '#5d2a18';
    ctx.fillRect(0, 120, VIEW.width, VIEW.groundY - 120);
    ctx.fillStyle = '#4a2013';
    for (let y = 140; y < VIEW.groundY; y += 56) {
      ctx.fillRect(0, y, VIEW.width, 3);
    }
    const wx = 300 - ((scrollX * 0.25) % 1100);
    drawKitchenWindow(ctx, wx, 210);
    drawKitchenWindow(ctx, wx + 1100, 210);
    // Hanging garlic and herbs.
    ctx.fillStyle = '#e8e0d0';
    for (let i = 0; i < 4; i += 1) {
      const hx = 760 + i * 70 - ((scrollX * 0.25) % 280);
      circle(ctx, hx, 190, 9);
      circle(ctx, hx + 8, 200, 7);
    }
    // The dinner table: a covered platter waits under a dome — the meal
    // the turkey is running from. Copper pots hang above it.
    const tx = 980 - ((scrollX * 0.3) % 1500);
    drawDinnerTable(ctx, tx, VIEW.groundY);
    drawDinnerTable(ctx, tx + 1500, VIEW.groundY);
    // A shelf of jam jars.
    const sx = 180 - ((scrollX * 0.3) % 1300);
    drawJamShelf(ctx, sx, 300);
    drawJamShelf(ctx, sx + 1300, 300);
  }
}

function drawBarn(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#a83c2a';
  ctx.fillRect(-110, -150, 220, 150);
  ctx.fillStyle = '#7d2a1e';
  poly(ctx, [[-124, -148], [0, -210], [124, -148]]);
  ctx.fillStyle = '#e8e0d0';
  ctx.fillRect(-34, -96, 68, 96);
  ctx.fillStyle = '#5d2a18';
  ctx.fillRect(-30, -92, 26, 88);
  ctx.fillRect(4, -92, 26, 88);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-84, -128, 34, 34);
  ctx.fillRect(50, -128, 34, 34);
  ctx.restore();
}

function drawWindmill(ctx, x, groundY, t) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#8a6a3b';
  poly(ctx, [[-22, 0], [-12, -150], [12, -150], [22, 0]]);
  ctx.strokeStyle = '#e8e0d0';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const a = t * 0.7 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, -150);
    ctx.lineTo(Math.cos(a) * 52, -150 + Math.sin(a) * 52);
    ctx.stroke();
  }
  ctx.fillStyle = '#5d3a1e';
  circle(ctx, 0, -150, 9);
  ctx.restore();
}

function drawCornStalk(ctx, x, groundY, height) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.strokeStyle = '#6b8e23';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -height);
  ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ellipse(ctx, 6, -height * 0.72, 7, 20);
  ctx.fillStyle = '#7a8b3d';
  for (let i = 0; i < 3; i += 1) {
    const ly = -height * (0.35 + i * 0.2);
    ctx.beginPath();
    ctx.ellipse(-16, ly, 20, 6, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawScarecrow(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -120);
  ctx.moveTo(-34, -92);
  ctx.lineTo(34, -92);
  ctx.stroke();
  ctx.fillStyle = '#3b5b8c';
  ctx.fillRect(-26, -96, 52, 52);
  ctx.fillStyle = PALETTE.farmerSkin;
  circle(ctx, 0, -118, 14);
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, 0, -128, 22, 6);
  ctx.fillRect(-11, -146, 22, 18);
  ctx.restore();
}

function drawKitchenWindow(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#2b1a12';
  ctx.fillRect(-52, -38, 104, 88);
  ctx.fillStyle = '#ffd9a0';
  ctx.fillRect(-44, -30, 88, 72);
  ctx.fillStyle = '#2b1a12';
  ctx.fillRect(-4, -30, 8, 72);
  ctx.fillRect(-44, 2, 88, 8);
  ctx.fillStyle = '#b85c38';
  ctx.fillRect(-58, -46, 116, 10);
  ctx.restore();
}

// Falling autumn leaves, drifting across the scene (the life pass).
export function drawLeaves(ctx, leaves) {
  for (const leaf of leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.angle);
    ctx.fillStyle = leaf.color;
    ellipse(ctx, 0, 0, 7, 4);
    ctx.restore();
  }
}

// Birds crossing the dusk sky.
export function drawBirds(ctx, birds) {
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const bird of birds) {
    ctx.beginPath();
    ctx.moveTo(bird.x - 10, bird.y);
    ctx.quadraticCurveTo(bird.x - 3, bird.y - 6 - bird.flap, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 3, bird.y - 6 - bird.flap, bird.x + 10, bird.y);
    ctx.stroke();
  }
}
