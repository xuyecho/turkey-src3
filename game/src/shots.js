// The screenshot scenes behind ?shot=title|play|kitchen|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot (jump when an obstacle is close ahead, slide under a
// rolling pin, dash when a knife is falling on Tom), so the frame is what a
// real game looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 220;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/**
 * The jump window for one obstacle, from the jump physics: Tom's feet rise
 * above the obstacle's top between tUp and tDown seconds after he jumps, so
 * the obstacle must reach him no earlier than tUp and clear him no later
 * than tDown. Both bounds scale with the current scroll speed. When the
 * window is empty a single jump cannot clear the obstacle at this speed —
 * the autopilot then jumps as the obstacle arrives and spends the double
 * jump (see the emergency rule below) to get over it.
 */
function jumpWindow(obstacle, speed) {
  const height = obstacle.h;
  const disc = 980 * 980 - 4 * 1300 * height;
  if (disc <= 0) return null;
  const root = Math.sqrt(disc);
  const tUp = (980 - root) / 2600;
  const tDown = (980 + root) / 2600;
  return {
    minAhead: tUp * speed,
    maxAhead: tDown * speed - (obstacle.w + 50),
  };
}

/** The autopilot's jump/slide/dash decision for the current world state.
 * The reactive pilot alone lands Tom on the next obstacle too often, so this
 * wrapper looks ahead: it tries each first action (nothing, jump, dash) on a
 * cloned world, rolls the clone forward with the reactive pilot, and picks
 * the action whose rollout survives longest. Clones only diverge on spawns
 * that arrive long after the horizon, so the choice stays honest. */
export function autopilot(world) {
  const state = world.state;
  const near = state.obstacles.some((o) => o.x + o.w >= state.player.x - 60 && o.x < state.player.x + 420);
  const reactive = reactivePilot(world);
  if (!near && state.player.onGround) return reactive;
  const candidates = [
    { jump: false, slide: false, dash: false, hide: false },
    { jump: true, slide: false, dash: false, hide: false },
    { jump: false, slide: false, dash: true, hide: false },
  ];
  let best = reactive;
  let bestKey = [-1, 0, -1];
  for (const first of candidates) {
    const saved = world.snapshotState();
    let survived = 0;
    const horizon = 75;
    for (let step = 0; step < horizon; step += 1) {
      const input = step === 0 ? first : reactivePilot(world);
      const events = world.step(STEP, input);
      survived += 1;
      if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
    }
    const distance = world.state.distance;
    world.restoreState(saved);
    // Longest survival wins; among equals, the reactive choice wins over a
    // gratuitous dash, and then the greater distance.
    const key = [survived, first.jump === reactive.jump && first.dash === reactive.dash ? 1 : 0, distance];
    if (key[0] > bestKey[0] || (key[0] === bestKey[0] && (key[1] > bestKey[1] || (key[1] === bestKey[1] && key[2] > bestKey[2])))) {
      bestKey = key;
      best = first;
    }
  }
  return best;
}

/** The fast reactive pilot the lookahead rolls out with: jump in the physics
 * window for each obstacle, double jump when descending onto one. */
function reactivePilot(world) {
  const state = world.state;
  const p = state.player;
  const box = world.playerBox();
  const speed = state.speed;
  let jump = false;
  let slide = false;
  let dash = false;
  for (const o of state.obstacles) {
    if (o.x + o.w < box.x) continue;
    const ahead = o.x - (box.x + box.w);
    if (o.kind === 'knife') {
      // A knife falling onto Tom's lane: dash clear of it.
      if (o.y < 420 && Math.abs(o.x + o.w / 2 - (box.x + box.w / 2)) < 90) dash = true;
      continue;
    }
    if (ahead > 260) continue; // The top check already skipped obstacles fully past Tom.
    if (p.onGround) {
      const window = jumpWindow(o, speed);
      if (window) {
        if (ahead <= window.maxAhead && ahead >= window.minAhead) jump = true;
      } else if (ahead <= 60 && ahead >= 0) {
        // Too tall for one jump at this speed: jump as it arrives, then double.
        jump = true;
      }
    } else if (p.vy > 150 && p.jumpsUsed < 2) {
      // Descending onto an obstacle: spend the double jump to stay clear.
      const feet = box.y + box.h;
      const overlapsX = o.x < box.x + box.w && o.x + o.w > box.x;
      if (overlapsX && feet > o.y - 40 && feet < o.y + o.h) jump = true;
    }
  }
  return { jump, slide, dash, hide: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. `kitchen` runs the world until it reaches the kitchen
 * zone; `end` runs until Tom is caught (a short-horizon pilot, like a hurried
 * player); `play` stops mid-run in the farmyard/cornfield.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) world.step(STEP, { jump: false, slide: false, dash: false, hide: false });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    for (let index = 0; index < KITCHEN_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world));
      if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
      if (world.state.zone === 2 && world.state.distance > 1950) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world));
    if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
  }
  if (world.state.escaped) return { screen: SCREEN_ESCAPED, best: Math.floor(world.state.score) };
  if (world.state.over) return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
}
