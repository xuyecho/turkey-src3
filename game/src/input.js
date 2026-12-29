// Keyboard, mouse and touch input. Keys are edge-triggered for actions
// (jump, dash, confirm, pause) and level-triggered for slide/hide, so holding
// Down slides or hides and tapping Space jumps.

export const ACTION_JUMP = 1;
export const ACTION_DASH = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let jumpQueued = false;
  let dashQueued = false;

  function press(code) {
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      jumpQueued = true;
      queued |= ACTION_CONFIRM;
    } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX') {
      dashQueued = true;
    } else if (code === 'KeyP' || code === 'Escape') {
      queued |= ACTION_PAUSE;
    } else if (code === 'Enter') {
      queued |= ACTION_CONFIRM;
    }
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    held.add(event.code);
    press(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    event.preventDefault();
    jumpQueued = true;
    queued |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Edge actions since the last call, plus whether slide/hide keys are held. */
    take() {
      const actions = {
        jump: jumpQueued,
        dash: dashQueued,
        confirm: Boolean(queued & ACTION_CONFIRM),
        pause: Boolean(queued & ACTION_PAUSE),
        slide: held.has('ArrowDown') || held.has('KeyS'),
        hide: held.has('ArrowDown') || held.has('KeyS'),
      };
      jumpQueued = false;
      dashQueued = false;
      queued = 0;
      return actions;
    },
    /** Held-down direction, for menus: -1 left, 0 none, 1 right. */
    direction() {
      const left = held.has('ArrowLeft') || held.has('KeyA');
      const right = held.has('ArrowRight') || held.has('KeyD');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** True while the Down/S key is held (slide and haystack hiding). */
    get downHeld() {
      return held.has('ArrowDown') || held.has('KeyS');
    },
  };
}
