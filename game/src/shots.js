// Screenshot staging: each shot plays the real rules forward from a fresh
// seeded world, steered by a simple autopilot, so the frame is what a real
// game looks like and the same seed always gives the same frame. Nothing
// here poses a scene by hand — the autopilot just plays, and the shot is
// taken when the moment the scene needs has actually happened.

import { METRE, VIEW } from './config.js';
import {
  EVENT_CAUGHT,
  EVENT_ESCAPED,
  resetWorld,
  stepWorld,
} from './world.js';

const STEP = 1 / 60;
const MAX_STEPS = 60 * 600;

// Look at the road ahead: jump for anything solid, hide in the hay when
// Bram is close, otherwise keep running right. Jump timing is measured
// from the jump itself: at top speed the turkey is airborne ~0.68 s and
// travels ~285 px, so a jump started ~140 px out clears a fence and lands
// past it — jumping at 260 px lands inside the fence.
// `hideGap` is how close Bram must be before the turkey bothers hiding:
// the careful player hides at every bale, the hurried one only when he
// is breathing down its neck. Staging a scene may play it careful.
export function autopilot(world, horizon, hideGap) {
  const hideAt = hideGap === undefined ? 320 : hideGap;
  const turkey = world.turkey;
  const input = { left: false, right: true, jump: false, hide: false };
  if (turkey.hidden) {
    // Stay hidden while Bram is still near, then slip out.
    const gap = turkey.x - world.farmer.x;
    if (gap > 320 || turkey.hideTimer <= 0.2) input.hide = false;
    else input.hide = true;
    return input;
  }
  // Dodge a carving knife: knives come from BEHIND (Bram throws them),
  // so look back, not ahead. If the blade will be at the turkey's height
  // when it arrives (within ~0.45 s), jump — the blade passes underneath.
  for (const knife of world.knives) {
    const relVx = knife.vx - turkey.vx;
    if (relVx <= 0) continue;
    const behind = turkey.x - knife.x;
    if (behind < -40 || behind > 420) continue;
    const t = behind / relVx;
    if (t < 0 || t > 0.45) continue;
    // Knives fall at 500 px/s^2 (see world.js), so the 1/2 g t^2 term is 250.
    const yAt = knife.y + knife.vy * t + 250 * t * t;
    if (yAt > turkey.y - 82 && yAt < turkey.y + 10) {
      // Jump from the ground, or flap once more while falling mid-air.
      // (Never flap while still rising: it would cut the first jump short.)
      if (turkey.onGround || (turkey.airJumps < 1 && turkey.vy > 0)) {
        input.jump = true;
        return input;
      }
    }
  }
  // Hide first: a hay bale ahead while Bram is close is worth more than
  // the next jump. Scan every hazard in reach for hay before choosing.
  for (const hazard of world.hazards) {
    const ahead = hazard.x - turkey.x;
    if (ahead < 0 || ahead > horizon) continue;
    if (hazard.kind === 'hay' && turkey.x - world.farmer.x < hideAt) {
      input.hide = true;
      return input;
    }
  }
  for (const hazard of world.hazards) {
    const ahead = hazard.x - turkey.x;
    if (ahead < 0 || ahead > horizon) continue;
    if (hazard.kind === 'pumpkin') {
      // Pumpkins roll toward the turkey, so jump early: they close the
      // gap while the turkey is in the air. Falling mid-air, flap again.
      if (
        ahead < 260 &&
        (turkey.onGround || (turkey.airJumps < 1 && turkey.vy > 0))
      ) {
        input.jump = true;
      }
      return input;
    }
    if (
      hazard.kind === 'fence' ||
      hazard.kind === 'vent' ||
      hazard.kind === 'oven'
    ) {
      if (
        ahead < 140 &&
        (turkey.onGround || (turkey.airJumps < 1 && turkey.vy > 0))
      ) {
        input.jump = true;
      }
      return input;
    }
  }
  return input;
}

// Play forward until `stopWhen` says the moment has arrived (or the run
// ends, or the step cap hits). Returns whether the moment arrived.
function playUntil(world, stopWhen, horizon, hideGap) {
  let events = 0;
  for (let i = 0; i < MAX_STEPS; i += 1) {
    events = stepWorld(world, autopilot(world, horizon, hideGap), STEP);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) return { events, fired: false };
    if (stopWhen(world)) return { events, fired: true };
  }
  return { events, fired: false };
}

// Try seeds in order until the moment arrives: each seed is a different
// road, but every frame is still real play, never posed by hand.
function playUntilSeed(world, seeds, stopWhen, horizon, hideGap) {
  for (const seed of seeds) {
    world.seed = seed;
    resetWorld(world);
    const result = playUntil(world, stopWhen, horizon, hideGap);
    if (result.fired) return result;
  }
  return { events: 0, fired: false };
}

// The cover: a kitchen chase at full drama — the oven glowing, Bram close
// behind, a knife in the air, the turkey mid-jump, HUD complete.
function stageCover(world) {
  playUntilSeed(
    world,
    [7, 8, 9, 13, 21, 27, 33, 39],
    (w) =>
      w.zoneIndex === 2 &&
      w.turkey.x - w.farmer.x < 340 &&
      w.knives.length > 0,
    260,
  );
  return 'play';
}

// The title screen, alive behind its panel: the run already in motion.
function stageTitle(world) {
  world.seed = 3;
  resetWorld(world);
  playUntil(world, (w) => w.time > 6, 260);
  return 'title';
}

// The cornfield: the turkey hidden in the hay while Bram searches,
// question mark over his head — the hide layer, shown, not described.
function stageCornfield(world) {
  // A careful player hides at the first bale of the cornfield; the
  // staging plays it that way (hideGap 380) so the scene shows the hide
  // layer in the zone it belongs to — with Bram close enough (gap < 380)
  // that he and his "?" stay on screen. The rules are the same — only
  // the player's caution differs.
  playUntilSeed(
    world,
    [11, 12, 17, 23, 31, 37, 41, 43, 47, 53],
    (w) =>
      w.zoneIndex === 1 && w.turkey.hidden && w.farmer.state === 'search',
    260,
    380,
  );
  return 'play';
}

// The end screen: a hurried pilot that never jumps, caught out as the
// knives speed up — the CAUGHT panel with the real run behind it.
function stageCaught(world) {
  world.seed = 5;
  resetWorld(world);
  playUntil(world, () => false, 0);
  return 'caught';
}

// The ESCAPED panel: a good pilot that runs the whole road. Used to check
// the win screen renders; not one of the four submitted screenshots.
function stageEscaped(world) {
  world.seed = 2;
  resetWorld(world);
  playUntil(world, () => false, 260);
  return 'escaped';
}

// Set `world` to the named scene and return the screen to draw over it.
export function stageShot(name, world) {
  if (name === 'cover') return stageCover(world);
  if (name === 'cornfield') return stageCornfield(world);
  if (name === 'caught') return stageCaught(world);
  if (name === 'escaped') return stageEscaped(world);
  return stageTitle(world);
}

// The attract mode behind the title screen: the same autopilot plays,
// and a caught turkey simply starts a new run.
export function stepAttract(world, dt) {
  const events = stepWorld(world, autopilot(world, 260), dt);
  if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) {
    const seed = world.seed + 1;
    world.seed = seed;
    resetWorld(world);
  }
}

// A scripted playthrough for testing: play with the good autopilot until
// the run ends, and report what happened.
export function playthrough(world, maxSeconds) {
  resetWorld(world);
  let events = 0;
  let steps = 0;
  const limit = Math.floor(maxSeconds * 60);
  while (steps < limit) {
    events = stepWorld(world, autopilot(world, 260), STEP);
    steps += 1;
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
  return {
    events,
    steps,
    seconds: steps * STEP,
    score: world.score,
    distance: world.distance,
    lives: world.lives,
    zone: world.zoneIndex,
    endReason: world.endReason,
    stats: { ...world.stats },
  };
}

export { VIEW, METRE };
