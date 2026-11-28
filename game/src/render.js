// Rendering: everything the player sees. One job: draw the world, the HUD
// and every screen from the world state — no rules live here, only looks.

import { ESCAPE_DISTANCE, METRE, PALETTE, VIEW, ZONES } from './config.js';
import {
  drawBackdrop,
  drawBirds,
  drawCorn,
  drawFarmer,
  drawFence,
  drawHay,
  drawKnife,
  drawLeaves,
  drawMud,
  drawOven,
  drawPumpkin,
  drawSky,
  drawTurkey,
  drawVent,
} from './art.js';
import { cameraX, zoneOf } from './world.js';

// A button: rounded rect + label, with a hover lift. Returns its rect so
// the caller can register it as a click target.
export function drawButton(ctx, x, y, w, h, label, hover) {
  ctx.save();
  ctx.translate(0, hover ? -3 : 0);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  roundRect(ctx, x + 3, y + 5, w, h, 12);
  ctx.fill();
  ctx.fillStyle = hover ? '#f2a93b' : '#e07830';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#2b1a12';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return { x, y, w, h };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function hovered(input, rect) {
  return (
    input.mouseX >= rect.x &&
    input.mouseX <= rect.x + rect.w &&
    input.mouseY >= rect.y &&
    input.mouseY <= rect.y + rect.h
  );
}

// ---- the running world -----------------------------------------------------

export function drawWorld(ctx, world, input) {
  const zone = zoneOf(world);
  const cam = cameraX(world);
  const t = world.time;

  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 7;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  drawSky(ctx, zone, t);
  drawBackdrop(ctx, zone, cam, t);
  drawBirds(ctx, world.birds);

  // Ground: a dirt band with a grass lip, in the zone's colours — or
  // kitchen tiles, so the last stage reads as indoors at a glance.
  if (zone.key === 'kitchen') {
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
    ctx.fillStyle = '#6b4a2e';
    for (let tx = 0; tx < VIEW.width; tx += 64) {
      const offset = ((cam % 128) + 128) % 128;
      ctx.fillRect(tx - offset, VIEW.groundY + 30, 64, 4);
    }
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(0, VIEW.groundY, VIEW.width, 8);
    ctx.fillStyle = '#7a4a2e';
    for (let i = 0; i < 10; i += 1) {
      const wx = i * 137 - (cam % 137);
      ctx.beginPath();
      ctx.ellipse(wx, VIEW.groundY + 62, 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = zone.ground;
    ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
    ctx.fillStyle = zone.grass;
    ctx.fillRect(0, VIEW.groundY, VIEW.width, 14);
    ctx.fillStyle = zone.groundDark;
    for (let i = 0; i < 24; i += 1) {
      const wx = i * 97 - (cam % 97);
      ctx.beginPath();
      ctx.ellipse(wx, VIEW.groundY + 52, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // World objects, translated by the camera.
  ctx.save();
  ctx.translate(-cam, 0);

  for (const hazard of world.hazards) {
    if (hazard.kind === 'fence') drawFence(ctx, hazard.x, VIEW.groundY, 1);
    else if (hazard.kind === 'hay') drawHay(ctx, hazard.x, VIEW.groundY, 1);
    else if (hazard.kind === 'mud') drawMud(ctx, hazard.x, VIEW.groundY);
    else if (hazard.kind === 'pumpkin') {
      drawPumpkin(ctx, hazard.x, VIEW.groundY - 22, hazard.angle, 1);
    } else if (hazard.kind === 'oven') {
      drawOven(ctx, hazard.x, VIEW.groundY, t, 1);
    } else if (hazard.kind === 'vent') {
      drawVent(ctx, hazard.x, VIEW.groundY, t);
    }
  }

  for (const pickup of world.pickups) {
    drawCorn(ctx, pickup.x, pickup.y, t, pickup.golden);
  }

  for (const knife of world.knives) {
    drawKnife(ctx, knife.x, knife.y, knife.angle, 1);
  }

  // Farmer Bram, chasing from behind. (World coords here: this block is
  // already translated by the camera, like the hazards above.)
  const farmer = world.farmer;
  drawFarmer(ctx, farmer.x, VIEW.groundY, {
    state: farmer.state,
    runPhase: farmer.runPhase,
    scale: 1,
  });
  // "!" when he spots the turkey, "?" while he searches.
  if (farmer.spottedFlash > 0) {
    drawShout(ctx, farmer.x + 10, VIEW.groundY - 168, '!', '#ff5a3c');
  } else if (farmer.state === 'search') {
    drawShout(ctx, farmer.x + 10, VIEW.groundY - 168, '?', '#ffe9c9');
  }
  if (farmer.enraged) {
    drawShout(ctx, farmer.x - 30, VIEW.groundY - 150, 'GRRR!', '#ff5a3c');
  }

  // The turkey. Hidden: drawn crouched behind the nearest hay bale, with
  // its head and tail fan peeking over the top so the hide still reads.
  const turkey = world.turkey;
  if (turkey.hidden) {
    const hay = world.hazards.find(
      (h) => h.kind === 'hay' && Math.abs(h.x - turkey.x) < 110,
    );
    if (hay) {
      drawTurkey(ctx, turkey.x - 6, VIEW.groundY - 44, {
        runPhase: 0,
        hiding: true,
        scale: 0.9,
      });
      // Re-draw the hay in front so the turkey reads as hidden behind it.
      drawHay(ctx, hay.x, VIEW.groundY, 1);
    }
  } else {
    const blink = turkey.invulnerable > 0 && Math.floor(t * 14) % 2 === 0;
    if (!blink) {
      drawTurkey(ctx, turkey.x, turkey.y, {
        runPhase: world.runPhase,
        jumping: !turkey.onGround,
        flapping: turkey.airJumps > 0,
        scale: 1,
      });
    }
  }
  if (world.shield) {
    ctx.strokeStyle = 'rgba(255, 201, 59, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(turkey.x, turkey.y - 36, 52, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  // Falling leaves drift over everything.
  drawLeaves(ctx, world.leaves);

  // Red flash on a hit.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 40, 20, ${world.flash * 0.28})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  drawHud(ctx, world);
  drawMessage(ctx, world);

  ctx.restore();
}

function drawShout(ctx, x, y, text, color) {
  ctx.save();
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(43, 26, 18, 0.85)';
  ctx.lineWidth = 5;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.restore();
}

// ---- HUD -------------------------------------------------------------------

export function drawHud(ctx, world) {
  const zone = zoneOf(world);
  ctx.save();
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 16, 12, 560, 92, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, VIEW.width - 316, 12, 300, 92, 12);
  ctx.fill();

  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${world.score}`, 32, 42);
  ctx.font = '20px sans-serif';
  ctx.fillText(
    `DISTANCE ${Math.floor(world.distance)} m / ${ESCAPE_DISTANCE} m`,
    32,
    70,
  );
  ctx.fillText(`BEST ${world.best}`, 32, 96);

  // Hearts.
  for (let i = 0; i < 3; i += 1) {
    const hx = VIEW.width - 292 + i * 34;
    const hy = 40;
    ctx.fillStyle = i < world.lives ? '#ff5a3c' : 'rgba(255, 233, 201, 0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 8);
    ctx.bezierCurveTo(hx - 12, hy - 4, hx - 6, hy - 14, hx, hy - 6);
    ctx.bezierCurveTo(hx + 6, hy - 14, hx + 12, hy - 4, hx, hy + 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(zone.name, VIEW.width - 32, 44);
  const bellLeft = Math.max(0, Math.ceil(world.bell));
  const mm = Math.floor(bellLeft / 60);
  const ss = String(bellLeft % 60).padStart(2, '0');
  ctx.fillStyle = world.bellRang ? PALETTE.hudDanger : PALETTE.hudText;
  ctx.fillText(`DINNER BELL ${mm}:${ss}`, VIEW.width - 32, 74);

  // Progress bar: farmyard -> cornfield -> kitchen -> freedom.
  const progress = Math.min(1, world.distance / ESCAPE_DISTANCE);
  ctx.fillStyle = 'rgba(43, 26, 18, 0.72)';
  roundRect(ctx, 16, 112, 560, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyFeatherGold;
  roundRect(ctx, 16, 112, Math.max(12, 560 * progress), 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  // A dark outline keeps the labels readable on light skies too.
  ctx.strokeStyle = 'rgba(43, 26, 18, 0.85)';
  ctx.lineWidth = 3;
  ctx.strokeText('FARMYARD', 16, 142);
  ctx.strokeText('CORNFIELD', 220, 142);
  ctx.strokeText('KITCHEN', 420, 142);
  ctx.fillText('FARMYARD', 16, 142);
  ctx.fillText('CORNFIELD', 220, 142);
  ctx.fillText('KITCHEN', 420, 142);
  ctx.textAlign = 'right';
  ctx.strokeText('FREEDOM', 576, 142);
  ctx.fillText('FREEDOM', 576, 142);

  // The gap to Bram, as a threat meter on the left edge.
  const gap = Math.max(0, world.turkey.x - world.farmer.x);
  const threat = Math.max(0, Math.min(1, 1 - gap / 500));
  ctx.fillStyle = 'rgba(43, 26, 18, 0.72)';
  roundRect(ctx, 16, 150, 26, 150, 8);
  ctx.fill();
  ctx.fillStyle = threat > 0.6 ? PALETTE.hudDanger : PALETTE.turkeyFeatherGold;
  const th = 150 * threat;
  roundRect(ctx, 16, 150 + (150 - th), 26, th, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 13px sans-serif';
  ctx.save();
  ctx.translate(30, 310);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillText('BRAM IS COMING', 0, 0);
  ctx.restore();

  ctx.restore();
}

function drawMessage(ctx, world) {
  if (world.messageTime <= 0 || !world.message) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.messageTime);
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = 'rgba(43, 26, 18, 0.9)';
  ctx.lineWidth = 6;
  const y = 190;
  ctx.strokeText(world.message, VIEW.width / 2, y);
  ctx.fillText(world.message, VIEW.width / 2, y);
  ctx.restore();
}

// ---- screens ---------------------------------------------------------------

// Title: the hook, cold-screen readable — a big turkey, Bram looming with
// his knife, the oven glowing, and the premise in one line.
export function drawTitle(ctx, world, input) {
  // The attract run behind the panel keeps shouting messages; hide them
  // here so the title stays clean.
  const savedMessageTime = world.messageTime;
  world.messageTime = 0;
  drawWorld(ctx, world, input);
  world.messageTime = savedMessageTime;
  ctx.save();
  ctx.fillStyle = 'rgba(43, 26, 18, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.titleCream;
  ctx.font = 'bold 84px sans-serif';
  ctx.strokeStyle = 'rgba(43, 26, 18, 0.9)';
  ctx.lineWidth = 10;
  ctx.strokeText('GOBBLE OR', VIEW.width / 2, 170);
  ctx.fillText('GOBBLE OR', VIEW.width / 2, 170);
  ctx.strokeText('BE GOBBLED!', VIEW.width / 2, 260);
  ctx.fillText('BE GOBBLED!', VIEW.width / 2, 260);

  ctx.font = '28px sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(
    'Thanksgiving dinner is coming. Run, Gobbler, run!',
    VIEW.width / 2,
    312,
  );

  // The turkey, big, mid-stride, with Bram's hand reaching in from the side.
  drawTurkey(ctx, VIEW.width / 2 - 280, 500, { runPhase: world.time * 6, scale: 1.6 });
  drawFarmer(ctx, VIEW.width / 2 + 340, VIEW.groundY + 40, {
    state: 'chase',
    runPhase: world.time * 6,
    scale: 1.1,
  });
  drawShout(ctx, VIEW.width / 2 + 350, 420, 'GET BACK HERE!', '#ff5a3c');

  ctx.font = '22px sans-serif';
  ctx.fillStyle = PALETTE.titleCream;
  ctx.fillText('← → or A D to run   •   SPACE to jump (twice to flap!)   •   S / ↓ to hide in the hay', VIEW.width / 2, 640);
  ctx.fillText(
    'Outrun Farmer Bram through the farmyard, the cornfield and the kitchen —',
    VIEW.width / 2,
    668,
  );
  ctx.fillText('reach the freedom gate before the dinner bell rings!', VIEW.width / 2, 696);
  if (world.best > 0) {
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = PALETTE.turkeyFeatherGold;
    ctx.fillText(`BEST SCORE ${world.best}`, VIEW.width / 2, 356);
  }

  const btn = drawButton(
    ctx,
    VIEW.width / 2 - 140,
    668 - 110,
    280,
    58,
    '▶  START THE RUN',
    hovered(input, { x: VIEW.width / 2 - 140, y: 558, w: 280, h: 58 }),
  );
  input.registerButton(btn.x, btn.y, btn.w, btn.h, () => {
    world.startRequested = true;
  });
  ctx.restore();
}

export function drawPause(ctx, world, input) {
  drawWorld(ctx, world, input);
  ctx.save();
  ctx.fillStyle = 'rgba(43, 26, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.titleCream;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 300);
  ctx.font = '24px sans-serif';
  ctx.fillText('The turkey is catching its breath. Bram is not.', VIEW.width / 2, 350);
  const resume = drawButton(ctx, VIEW.width / 2 - 130, 400, 260, 56, 'RESUME', hovered(input, { x: VIEW.width / 2 - 130, y: 400, w: 260, h: 56 }));
  input.registerButton(resume.x, resume.y, resume.w, resume.h, () => {
    world.resumeRequested = true;
  });
  const quit = drawButton(ctx, VIEW.width / 2 - 130, 476, 260, 56, 'RESTART RUN', hovered(input, { x: VIEW.width / 2 - 130, y: 476, w: 260, h: 56 }));
  input.registerButton(quit.x, quit.y, quit.w, quit.h, () => {
    world.restartRequested = true;
  });
  ctx.restore();
}

function endPanel(ctx, world, input, title, titleColor, lines, buttonLabel) {
  ctx.save();
  ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(43, 26, 18, 0.85)';
  roundRect(ctx, VIEW.width / 2 - 380, 130, 760, 400, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(title, VIEW.width / 2, 230);
  ctx.fillStyle = PALETTE.titleCream;
  ctx.font = '24px sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, 292 + i * 36);
  });
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = PALETTE.turkeyFeatherGold;
  ctx.fillText(
    `SCORE ${world.score}   •   ${Math.floor(world.distance)} m   •   CORN ${world.stats.corn}   •   BEST ${world.best}`,
    VIEW.width / 2,
    440,
  );
  const btn = drawButton(
    ctx,
    VIEW.width / 2 - 150,
    470,
    300,
    56,
    buttonLabel,
    hovered(input, { x: VIEW.width / 2 - 150, y: 470, w: 300, h: 56 }),
  );
  input.registerButton(btn.x, btn.y, btn.w, btn.h, () => {
    world.restartRequested = true;
  });
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#c9a06a';
  ctx.fillText('or press R to run again', VIEW.width / 2, 560 - 6);
  ctx.restore();
}

export function drawCaught(ctx, world, input) {
  const savedMessageTime = world.messageTime;
  world.messageTime = 0;
  drawWorld(ctx, world, input);
  world.messageTime = savedMessageTime;
  endPanel(
    ctx,
    world,
    input,
    'CAUGHT!',
    '#ff5a3c',
    [
      'Farmer Bram got his turkey.',
      'Dinner is served... and it is you.',
      'Next time, hide in the hay — and mind the oven.',
    ],
    '↻  RUN AGAIN',
  );
}

export function drawEscaped(ctx, world, input) {
  const savedMessageTime = world.messageTime;
  world.messageTime = 0;
  drawWorld(ctx, world, input);
  world.messageTime = savedMessageTime;
  endPanel(
    ctx,
    world,
    input,
    'ESCAPED!',
    '#f2a93b',
    [
      'Gobbler slipped the farm, the cornfield and the kitchen.',
      'No oven, no carving knife, no Thanksgiving dinner.',
      'Free as a bird. Well — free as a turkey.',
    ],
    '↻  RUN AGAIN',
  );
}
