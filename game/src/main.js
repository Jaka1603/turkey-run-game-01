// Gobble or Be Gobbled! — entry point. One job: the frame loop and the
// screen state machine (title -> play -> pause -> caught / escaped), plus
// wiring input, sound and the ?shot= staging mode to the world and the
// renderer. No rules live here.

import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import {
  drawCaught,
  drawEscaped,
  drawPause,
  drawTitle,
  drawWorld,
} from './render.js';
import { playthrough, stageShot, stepAttract } from './shots.js';
import {
  EVENT_BELL,
  EVENT_CAUGHT,
  EVENT_CORN,
  EVENT_ESCAPED,
  EVENT_HIT,
  EVENT_SPOTTED,
  createWorld,
  resetWorld,
  stepWorld,
} from './world.js';

const STEP = 1 / 60;
const BEST_KEY = 'gobble-or-be-gobbled-best';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);

const world = createWorld(1);
world.best = readBest();

let screen = 'title';
let accumulator = 0;
let lastTime = performance.now();

// Shot mode (?shot=cover|title|cornfield|caught): stage one real moment
// and hold it still, so a screenshot is a render of the game's own code.
const shotName = params.get('shot');
const shotMode = shotName !== null;
if (shotMode) {
  screen = stageShot(shotName, world);
  world.best = Math.max(world.best, 1240);
}

// Best score, kept in local storage only; a missing or broken store is
// not a failure.
function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch (err) {
    return 0;
  }
}

function saveBest() {
  if (world.score <= world.best) return;
  world.best = world.score;
  try {
    window.localStorage.setItem(BEST_KEY, String(world.best));
  } catch (err) {
    // Offline play without storage still counts.
  }
}

function startRun() {
  audio.ensure();
  audio.startMusic();
  resetWorld(world);
  world.best = readBest();
  screen = 'play';
}

function endRun(escaped) {
  saveBest();
  screen = escaped ? 'escaped' : 'caught';
  audio.stopMusic();
  if (escaped) audio.win();
  else audio.lose();
}

function playStep(dt) {
  const events = stepWorld(world, input.playState(), dt);
  if (events & EVENT_CORN) audio.corn();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_SPOTTED) audio.spotted();
  if (events & EVENT_BELL) audio.bell();
  if (events & EVENT_ESCAPED) endRun(true);
  else if (events & EVENT_CAUGHT) endRun(false);
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (!shotMode) {
    if (input.wasPressed('mute')) {
      audio.ensure();
      audio.setMuted(!audio.muted);
    }

    if (screen === 'title') {
      stepAttract(world, elapsed);
      if (input.wasPressed('confirm') || input.wasPressed('jump') || world.startRequested) {
        world.startRequested = false;
        startRun();
      }
    } else if (screen === 'play') {
      if (input.wasPressed('pause')) {
        screen = 'pause';
        audio.stopMusic();
      } else {
        accumulator += elapsed;
        while (accumulator >= STEP) {
          playStep(STEP);
          accumulator -= STEP;
          if (screen !== 'play') break;
        }
      }
    } else if (screen === 'pause') {
      if (
        input.wasPressed('pause') ||
        input.wasPressed('confirm') ||
        world.resumeRequested
      ) {
        world.resumeRequested = false;
        screen = 'play';
        audio.ensure();
        audio.startMusic();
      } else if (world.restartRequested) {
        world.restartRequested = false;
        startRun();
      }
    } else if (screen === 'caught' || screen === 'escaped') {
      if (input.wasPressed('restart') || world.restartRequested) {
        world.restartRequested = false;
        startRun();
      }
    }
    input.checkClicks();
  }

  // Buttons registered by the draw below replace last frame's: clear here,
  // after the clicks were checked against them.
  input.clearButtons();

  if (screen === 'title') drawTitle(ctx, world, input);
  else if (screen === 'play') drawWorld(ctx, world, input);
  else if (screen === 'pause') drawPause(ctx, world, input);
  else if (screen === 'caught') drawCaught(ctx, world, input);
  else drawEscaped(ctx, world, input);

  input.endFrame();
  window.requestAnimationFrame(frame);
}

// Test hooks: the playtest script drives the game through these, and the
// ?shot= staging reads the same state the player sees.
window.__game = {
  world,
  playthrough: (seconds) => playthrough(world, seconds || 300),
  get screen() {
    return screen;
  },
  start: startRun,
  input,
};

window.requestAnimationFrame(frame);
