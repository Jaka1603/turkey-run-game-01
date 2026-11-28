// Farmer Bram, the pursuer. One job: the AI that chases the turkey, loses
// it, searches for it, throws carving knives at it, and enrages when the
// dinner bell rings. The gap between farmer and turkey is the game's
// second health bar: when it closes, the run ends.

import { FARMER, TURKEY } from './config.js';

export const FARMER_STATE = {
  CHASE: 'chase',
  SEARCH: 'search',
  THROW: 'throw',
};

export function createFarmer() {
  return {
    // World x, always behind the turkey. The turkey's x minus this is the gap.
    x: -260,
    state: FARMER_STATE.CHASE,
    stateTime: 0,
    throwTimer: 2.2,
    searchTimer: 0,
    runPhase: 0,
    enraged: false,
    // Last seen turkey position, for the search walk.
    lastSeenX: 0,
    spottedFlash: 0,
  };
}

// Reset for a new run: Bram starts a little behind the gate — far enough
// back that the opening seconds are a run, not a hiding spot.
export function resetFarmer(farmer, turkeyX) {
  farmer.x = turkeyX - 420;
  farmer.state = FARMER_STATE.CHASE;
  farmer.stateTime = 0;
  farmer.throwTimer = 2.2;
  farmer.searchTimer = 0;
  farmer.runPhase = 0;
  farmer.enraged = false;
  farmer.lastSeenX = turkeyX;
  farmer.spottedFlash = 0;
}

// How fast Bram runs right now: as fast as the turkey when the gap sits
// at the zone's even gap (400 / 330 / 260 px), faster when he is further
// behind, slower when he is on the turkey's tail — so the chase stays
// tense for the whole run instead of ending in the first minute. The gap
// hovers in knife range, close enough that one bad hit is real danger.
export function farmerSpeed(farmer, zoneIndex, gap) {
  const evenGap = 400 - zoneIndex * 70;
  let speed = TURKEY.maxRun + (gap - evenGap) * 0.12;
  if (farmer.enraged) speed += FARMER.enrageBonus;
  if (farmer.state === FARMER_STATE.SEARCH) speed *= 0.45;
  return Math.max(280, Math.min(560, speed));
}

// Step the farmer. Returns events the world should react to:
// { threwKnife: bool, caught: bool, spotted: bool }.
export function stepFarmer(farmer, world, dt) {
  const events = { threwKnife: false, caught: false, spotted: false };
  const turkey = world.turkey;
  const gap = turkey.x - farmer.x;
  const zoneIndex = world.zoneIndex;

  farmer.stateTime += dt;
  if (farmer.spottedFlash > 0) farmer.spottedFlash -= dt;

  if (farmer.state === FARMER_STATE.SEARCH) {
    // Bram lost the turkey: he shuffles toward where he last saw it,
    // scratches his head, and gives up after a while. He stops well short
    // of the hiding spot — close enough to be scary, far enough that the
    // turkey can slip away when he gives up.
    farmer.searchTimer -= dt;
    const stopAt = farmer.lastSeenX - 180;
    if (farmer.x < stopAt) {
      farmer.x += farmerSpeed(farmer, zoneIndex, gap) * dt;
      if (farmer.x > stopAt) farmer.x = stopAt;
    }
    farmer.runPhase += dt * 4;
    if (farmer.searchTimer <= 0) {
      farmer.state = FARMER_STATE.CHASE;
      farmer.stateTime = 0;
      farmer.throwTimer = 1.2;
      // Bram gives up and trudges back toward the farm, muttering — the
      // turkey earns its breather.
      farmer.x -= 120;
    }
    return events;
  }

  // Chase: run at the turkey. He is a little slower than the turkey's top
  // speed, so a clean run pulls away — but every hit hands him metres.
  farmer.x += farmerSpeed(farmer, zoneIndex, gap) * dt;
  farmer.runPhase += dt * 9;

  // The turkey hid: Bram stops, looks, and starts searching.
  if (turkey.hidden) {
    farmer.state = FARMER_STATE.SEARCH;
    farmer.stateTime = 0;
    farmer.searchTimer = FARMER.searchTime;
    farmer.lastSeenX = turkey.x;
    return events;
  }

  // Spotted! The turkey just came out of hiding in Bram's sight.
  if (turkey.justUnhid) {
    farmer.spottedFlash = 0.7;
    events.spotted = true;
    turkey.justUnhid = false;
  }

  // Throw a carving knife when the gap is a fair throwing distance: close
  // enough that the blade can reach the turkey before it lands.
  farmer.throwTimer -= dt;
  if (farmer.throwTimer <= 0 && gap > 120 && gap < 320) {
    farmer.state = FARMER_STATE.THROW;
    farmer.stateTime = 0;
    farmer.throwTimer =
      zoneIndex === 2 ? FARMER.throwEveryKitchen : FARMER.throwEvery;
    events.threwKnife = true;
  }
  if (farmer.state === FARMER_STATE.THROW && farmer.stateTime > 0.45) {
    farmer.state = FARMER_STATE.CHASE;
    farmer.stateTime = 0;
  }

  // Caught: Bram's hands are on the turkey.
  if (gap <= FARMER.catchGap) events.caught = true;

  return events;
}

// The turkey took a hit: Bram surges forward, closing the gap.
export function farmerSurge(farmer) {
  farmer.x += FARMER.hitGain;
}

// The turkey ate corn: a small breather — Bram loses a step. Golden corn
// costs him a bigger one. (Tuned down from 25: at 250+ corn a run, a big
// stumble pushed Bram back faster than he could ever close, and the chase
// went slack.)
export function farmerStumble(farmer, amount) {
  farmer.x -= amount === undefined ? FARMER.cornLoss : amount;
}
