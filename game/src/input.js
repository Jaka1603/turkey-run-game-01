// Input: keyboard and mouse. One job: turn raw events into the small
// state the game loop reads (held keys, pressed edges, clicks), and keep
// the click targets the screens register in one list.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
    clicked: false,
    clickTargets: [],
    anyKey: false,
  };

  const KEYMAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'jump',
    KeyW: 'jump',
    Space: 'jump',
    ArrowDown: 'hide',
    KeyS: 'hide',
    KeyP: 'pause',
    KeyR: 'restart',
    KeyM: 'mute',
    Enter: 'confirm',
  };

  function down(event) {
    const name = KEYMAP[event.code];
    if (!name) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!input.keys.has(name)) input.pressed.add(name);
    input.keys.add(name);
    input.anyKey = true;
  }

  function up(event) {
    const name = KEYMAP[event.code];
    if (!name) return;
    input.keys.delete(name);
  }

  function mouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  function mouseDown(event) {
    mouseMove(event);
    input.clicked = true;
    input.anyKey = true;
  }

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', mouseMove);
  canvas.addEventListener('mousedown', mouseDown);

  // Call at the end of each frame: edges live for exactly one frame.
  input.endFrame = function endFrame() {
    input.pressed.clear();
    input.clicked = false;
    input.anyKey = false;
  };

  input.held = function held(name) {
    return input.keys.has(name);
  };

  input.wasPressed = function wasPressed(name) {
    return input.pressed.has(name);
  };

  // The current play input, as world.stepWorld expects it.
  input.playState = function playState() {
    return {
      left: input.held('left'),
      right: input.held('right'),
      jump: input.wasPressed('jump') || input.held('jump'),
      hide: input.held('hide'),
    };
  };

  // A screen registers its buttons each frame; a click inside one runs it.
  input.registerButton = function registerButton(x, y, w, h, action) {
    input.clickTargets.push({ x, y, w, h, action });
  };

  input.checkClicks = function checkClicks() {
    if (!input.clicked) return false;
    for (const target of input.clickTargets) {
      if (
        input.mouseX >= target.x &&
        input.mouseX <= target.x + target.w &&
        input.mouseY >= target.y &&
        input.mouseY <= target.y + target.h
      ) {
        target.action();
        return true;
      }
    }
    return false;
  };

  input.clearButtons = function clearButtons() {
    input.clickTargets.length = 0;
  };

  return input;
}
