// The world: the turkey, the ground it runs on, and everything trying to
// end the run. One job: state + rules (physics, hazards, pickups, zones,
// lives, the dinner bell). Rendering lives in render.js, the farmer's brain
// in farmer.js.

import {
  DINNER_BELL_SECONDS,
  ESCAPE_DISTANCE,
  FARMER,
  LIVES,
  METRE,
  SCORE_CORN,
  SCORE_GOLDEN_CORN,
  SCORE_METRE,
  TURKEY,
  VIEW,
  ZONES,
} from './config.js';
import { makeRng, range, rangeInt } from './random.js';
import {
  createFarmer,
  farmerStumble,
  farmerSurge,
  resetFarmer,
  stepFarmer,
} from './farmer.js';

export const EVENT_NONE = 0;
export const EVENT_CAUGHT = 1;
export const EVENT_ESCAPED = 2;
export const EVENT_HIT = 4;
export const EVENT_CORN = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_BELL = 32;

export function createWorld(seed) {
  const world = {
    seed,
    rng: makeRng(seed),
    time: 0,
    state: 'title',
    turkey: null,
    farmer: createFarmer(),
    knives: [],
    hazards: [],
    pickups: [],
    leaves: [],
    birds: [],
    score: 0,
    distance: 0,
    lives: LIVES,
    best: 0,
    bell: DINNER_BELL_SECONDS,
    bellRang: false,
    zoneIndex: 0,
    spawnX: 0,
    shield: false,
    shake: 0,
    flash: 0,
    message: '',
    messageTime: 0,
    runPhase: 0,
    endReason: '',
    stats: { corn: 0, jumps: 0, hides: 0, timePlayed: 0 },
  };
  resetWorld(world);
  return world;
}

export function resetWorld(world) {
  world.rng = makeRng(world.seed);
  world.time = 0;
  world.turkey = {
    x: TURKEY.startX,
    y: VIEW.groundY,
    vx: 0,
    vy: 0,
    onGround: true,
    airJumps: 0,
    hidden: false,
    hideTimer: 0,
    sliding: false,
    invulnerable: 0,
    facing: 1,
  };
  resetFarmer(world.farmer, world.turkey.x);
  world.knives = [];
  world.hazards = [];
  world.pickups = [];
  world.leaves = [];
  world.birds = [];
  world.score = 0;
  world.distance = 0;
  world.lives = LIVES;
  world.bell = DINNER_BELL_SECONDS;
  world.bellRang = false;
  world.zoneIndex = 0;
  world.spawnX = world.turkey.x + 700;
  world.shield = false;
  world.shake = 0;
  world.flash = 0;
  world.message = '';
  world.messageTime = 0;
  world.runPhase = 0;
  world.endReason = '';
  world.stats = { corn: 0, jumps: 0, hides: 0, timePlayed: 0 };
  seedAmbience(world);
  // Pre-populate the road ahead so the first seconds are already busy.
  for (let i = 0; i < 6; i += 1) spawnAhead(world);
}

// Falling leaves and crossing birds: the life pass, seeded so a replay
// shows the same sky.
function seedAmbience(world) {
  const colors = ['#e07830', '#b03a2e', '#f2a93b', '#d9a441'];
  for (let i = 0; i < 14; i += 1) {
    world.leaves.push({
      x: world.rng() * VIEW.width,
      y: world.rng() * VIEW.height * 0.6,
      angle: world.rng() * Math.PI * 2,
      spin: range(world.rng, -1.2, 1.2),
      fall: range(world.rng, 24, 60),
      sway: range(world.rng, 10, 34),
      color: colors[i % colors.length],
    });
  }
  for (let i = 0; i < 3; i += 1) {
    world.birds.push({
      x: world.rng() * VIEW.width,
      y: 60 + world.rng() * 120,
      speed: range(world.rng, 30, 60),
      flap: 0,
    });
  }
}

// ---- spawning --------------------------------------------------------------

// What can appear ahead, per zone. The kitchen swaps fences for oven
// vents and adds the great oven itself as a set piece.
function spawnAhead(world) {
  const rng = world.rng;
  const x = world.spawnX;
  const zone = world.zoneIndex;
  const roll = rng();

  if (zone === 2 && roll < 0.16) {
    world.hazards.push({ kind: 'oven', x, w: 150, passed: false });
    world.spawnX = x + rangeInt(rng, 420, 560);
    return;
  }
  if (roll < 0.22) {
    world.hazards.push({ kind: 'fence', x, w: 70, passed: false });
  } else if (roll < 0.36) {
    world.hazards.push({ kind: 'hay', x, w: 92, passed: false });
  } else if (roll < 0.48) {
    world.hazards.push({ kind: 'mud', x, w: 104, passed: false });
  } else if (roll < 0.6 && zone >= 1) {
    world.hazards.push({
      kind: 'pumpkin',
      x,
      w: 44,
      vx: -range(rng, 90, 140),
      angle: 0,
      passed: false,
    });
  } else if (roll < 0.72 && zone === 2) {
    world.hazards.push({ kind: 'vent', x, w: 68, passed: false });
  } else {
    // A breather stretch with a corn trail instead of a hazard.
    const n = rangeInt(rng, 3, 5);
    for (let i = 0; i < n; i += 1) {
      world.pickups.push({
        x: x + i * 46,
        y: VIEW.groundY - (i % 2 === 0 ? 46 : 110),
        golden: rng() < 0.12,
        taken: false,
      });
    }
  }
  // Corn often trails a hazard, rewarding the jump over it.
  if (rng() < 0.55) {
    world.pickups.push({
      x: x + 90,
      y: VIEW.groundY - 120,
      golden: rng() < 0.1,
      taken: false,
    });
  }
  world.spawnX = x + rangeInt(rng, 360, 520) - zone * 20;
}

function zoneFor(distance) {
  if (distance >= ZONES[2].from) return 2;
  if (distance >= ZONES[1].from) return 1;
  return 0;
}

// ---- the step --------------------------------------------------------------

// Advance the world one fixed step. `input` is {left, right, jump, hide}.
// Returns an event bitmask for sounds and screens.
export function stepWorld(world, input, dt) {
  let events = EVENT_NONE;
  const turkey = world.turkey;
  world.time += dt;
  world.stats.timePlayed += dt;

  // The dinner bell: when it rings, Bram enrages.
  if (!world.bellRang) {
    world.bell -= dt;
    if (world.bell <= 0) {
      world.bell = 0;
      world.bellRang = true;
      world.farmer.enraged = true;
      events |= EVENT_BELL;
      showMessage(world, 'THE DINNER BELL! Bram is FURIOUS!');
    }
  }

  // --- the turkey -----------------------------------------------------------
  const wasHidden = turkey.hidden;
  if (turkey.hideTimer > 0) turkey.hideTimer -= dt;
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

  // Hiding: only beside a hay bale, only on the ground. While hidden the
  // farmer cannot see the turkey and starts searching.
  const nearHay = world.hazards.some(
    (h) => h.kind === 'hay' && Math.abs(h.x - turkey.x) < 110,
  );
  if (input.hide && turkey.onGround && nearHay && turkey.hideTimer <= 0) {
    if (!turkey.hidden) {
      turkey.hidden = true;
      turkey.hideTimer = TURKEY.hideTime;
      world.stats.hides += 1;
    }
  } else if (turkey.hidden && (!input.hide || turkey.hideTimer <= 0)) {
    turkey.hidden = false;
    turkey.justUnhid = true;
  }
  if (turkey.hidden) {
    turkey.vx *= 0.8;
  } else if (input.left) {
    turkey.vx = Math.max(turkey.vx - TURKEY.runAccel * dt, -TURKEY.backSpeed);
  } else if (input.right) {
    turkey.vx = Math.min(turkey.vx + TURKEY.runAccel * dt, TURKEY.maxRun);
  } else {
    // No input: the turkey keeps a steady escape trot on its own — slower
    // than Bram, so standing still is still a losing plan.
    const target = 300;
    turkey.vx += (target - turkey.vx) * Math.min(1, dt * 3);
  }
  if (input.jump && !turkey.hidden) {
    if (turkey.onGround) {
      turkey.vy = -TURKEY.jumpSpeed;
      turkey.onGround = false;
      turkey.airJumps = 0;
      world.stats.jumps += 1;
    } else if (turkey.airJumps < 1) {
      // Second flap: one mid-air jump per leap.
      turkey.vy = -TURKEY.flapSpeed;
      turkey.airJumps = 1;
      world.stats.jumps += 1;
    }
  }
  turkey.vy += TURKEY.gravity * dt;
  turkey.x += turkey.vx * dt;
  turkey.y += turkey.vy * dt;
  if (turkey.y >= VIEW.groundY) {
    turkey.y = VIEW.groundY;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.airJumps = 0;
  }
  if (turkey.x < 60) turkey.x = 60;
  turkey.sliding = input.hide && turkey.onGround && !nearHay;
  world.runPhase += dt * (4 + Math.abs(turkey.vx) / 60);

  // Distance and score: every metre run is a point.
  const metres = Math.max(0, (turkey.x - TURKEY.startX) / METRE);
  const newDistance = Math.max(world.distance, metres);
  world.score += Math.floor((newDistance - world.distance) * SCORE_METRE);
  world.distance = newDistance;
  const newZone = zoneFor(world.distance);
  if (newZone !== world.zoneIndex) {
    world.zoneIndex = newZone;
    showMessage(
      world,
      newZone === 1
        ? 'Into the CORNFIELD — stay low, stay quiet!'
        : 'THE KITCHEN! The oven is waiting!',
    );
  }
  if (world.distance >= ESCAPE_DISTANCE) {
    world.endReason = 'escaped';
    return events | EVENT_ESCAPED;
  }

  // --- the farmer -----------------------------------------------------------
  const farmerEvents = stepFarmer(world.farmer, world, dt);
  if (farmerEvents.threwKnife) {
    // A flat, skimming throw: the blade stays low, so a standing turkey
    // is hit and a jumping turkey is safe — jump is the one true dodge,
    // the same move that clears fences. (An arcing throw punished jumping
    // instead, because the blade met the turkey mid-air.)
    world.knives.push({
      x: world.farmer.x + 40,
      y: VIEW.groundY - 40,
      vx: 820 + world.zoneIndex * 30,
      vy: -60,
      angle: 0.6,
      spin: 9,
    });
  }
  if (farmerEvents.spotted) events |= EVENT_SPOTTED;
  if (farmerEvents.caught) {
    world.endReason = 'caught';
    return events | EVENT_CAUGHT;
  }

  // --- thrown knives --------------------------------------------------------
  // Knives are light: they fall slower than the turkey, so a flat throw
  // skims the ground instead of dropping out of the air.
  for (const knife of world.knives) {
    knife.vy += 500 * dt;
    knife.x += knife.vx * dt;
    knife.y += knife.vy * dt;
    knife.angle += knife.spin * dt;
    if (knife.y > VIEW.groundY + 30) knife.dead = true;
    if (
      !knife.dead &&
      !turkey.hidden &&
      turkey.invulnerable <= 0 &&
      Math.abs(knife.x - turkey.x) < 36 &&
      Math.abs(knife.y - (turkey.y - 36)) < 40
    ) {
      knife.dead = true;
      events |= hurtTurkey(world, 'carving knife');
    }
  }
  world.knives = world.knives.filter((k) => !k.dead && k.x < turkey.x + 900);

  // --- hazards --------------------------------------------------------------
  for (const hazard of world.hazards) {
    if (hazard.kind === 'pumpkin') {
      hazard.x += hazard.vx * dt;
      hazard.angle += dt * 4;
    }
    const overlap =
      Math.abs(hazard.x - turkey.x) < hazard.w / 2 + 22 &&
      turkey.y > VIEW.groundY - 70;
    if (hazard.kind === 'hay') {
      // Hay is soft: it never hurts, it hides.
      continue;
    }
    if (hazard.kind === 'mud') {
      if (overlap) turkey.vx *= 1 - Math.min(1, dt * 2.2);
      continue;
    }
    if (overlap && !hazard.passed && turkey.invulnerable <= 0 && !turkey.hidden) {
      hazard.passed = true;
      const name =
        hazard.kind === 'fence'
          ? 'fence'
          : hazard.kind === 'pumpkin'
            ? 'rolling pumpkin'
            : hazard.kind === 'vent'
              ? 'oven vent'
              : 'the great oven';
      events |= hurtTurkey(world, name);
    }
    if (turkey.x > hazard.x + hazard.w) hazard.passed = true;
  }
  world.hazards = world.hazards.filter((h) => h.x > turkey.x - 500);

  // --- pickups --------------------------------------------------------------
  for (const pickup of world.pickups) {
    if (
      !pickup.taken &&
      Math.abs(pickup.x - turkey.x) < 40 &&
      Math.abs(pickup.y - (turkey.y - 36)) < 56
    ) {
      pickup.taken = true;
      world.score += pickup.golden ? SCORE_GOLDEN_CORN : SCORE_CORN;
      world.stats.corn += 1;
      farmerStumble(world.farmer, pickup.golden ? FARMER.goldenCornLoss : undefined);
      events |= EVENT_CORN;
      if (pickup.golden) {
        world.shield = true;
        showMessage(world, 'GOLDEN CORN! A pumpkin shield protects you once.');
      }
    }
  }
  world.pickups = world.pickups.filter((p) => !p.taken && p.x > turkey.x - 400);

  // --- spawning -------------------------------------------------------------
  while (world.spawnX < turkey.x + 1100) spawnAhead(world);

  // --- ambience -------------------------------------------------------------
  for (const leaf of world.leaves) {
    leaf.y += leaf.fall * dt;
    leaf.x += Math.sin(world.time * 1.5 + leaf.y * 0.02) * leaf.sway * dt;
    leaf.angle += leaf.spin * dt;
    if (leaf.y > VIEW.height) {
      leaf.y = -12;
      leaf.x = world.rng() * VIEW.width;
    }
  }
  for (const bird of world.birds) {
    bird.x += bird.speed * dt;
    bird.flap = Math.sin(world.time * 8 + bird.x * 0.05) * 4;
    if (bird.x > VIEW.width + 20) {
      bird.x = -20;
      bird.y = 60 + world.rng() * 120;
    }
  }

  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 2.5);
  if (world.messageTime > 0) world.messageTime -= dt;

  return events;
}

// A hit: the shield eats it once, otherwise a heart, a surge for Bram,
// and a shake. Returns EVENT_HIT, or EVENT_CAUGHT when the last heart goes.
function hurtTurkey(world, what) {
  world.lastHit = what;
  if (world.shield) {
    world.shield = false;
    showMessage(world, 'The pumpkin shield shattered! Run!');
    world.shake = 0.5;
    return EVENT_HIT;
  }
  world.lives -= 1;
  world.shake = 1;
  world.flash = 0.7;
  world.turkey.invulnerable = 1.4;
  world.turkey.vx = Math.max(120, world.turkey.vx * 0.4);
  farmerSurge(world.farmer);
  showMessage(world, `Ouch! The ${what} got you!`);
  if (world.lives <= 0) {
    world.endReason = 'caught';
    return EVENT_HIT | EVENT_CAUGHT;
  }
  return EVENT_HIT;
}

function showMessage(world, text) {
  world.message = text;
  world.messageTime = 2.6;
}

// The camera: the turkey sits left of centre; the world scrolls under it.
export function cameraX(world) {
  return Math.max(0, world.turkey.x - TURKEY.startX);
}

export function zoneOf(world) {
  return ZONES[world.zoneIndex];
}
