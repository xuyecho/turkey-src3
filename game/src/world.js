// The whole simulation: Tom runs, Farmer Hank chases, the farm scrolls past.
// Pure logic — no DOM, no canvas, no audio — so Node can import it and replay
// a seeded run step by step for the determinism check.

import { COMBO, DASH, ESCAPE_DISTANCE, FARMER, FIELD, LIVES, PICKUP, PLAYER, SPAWN, ZONES } from './config.js';
import { createRandom } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_MILESTONE = 16;
export const EVENT_HIDE = 32;
export const EVENT_DASH = 64;

/** Pixels of scroll that make one metre of distance. */
export const PX_PER_METRE = 25;

export const KIND_FENCE = 'fence';
export const KIND_HAYBALE = 'haybale';
export const KIND_HAYSTACK = 'haystack';
export const KIND_PUDDLE = 'puddle';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_ROLLER = 'roller';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_PIN = 'rollingpin';
export const KIND_POT = 'pot';

const GROUND_TOP = FIELD.groundY - 8;

function zoneIndex(distance) {
  for (let index = 0; index < ZONES.length; index += 1) {
    if (distance < ZONES[index].until) return index;
  }
  return ZONES.length - 1;
}

function obstacleSize(kind) {
  switch (kind) {
    case KIND_FENCE: return { w: 44, h: 62 };
    case KIND_HAYBALE: return { w: 72, h: 52 };
    case KIND_HAYSTACK: return { w: 96, h: 74 };
    case KIND_PUDDLE: return { w: 96, h: 12 };
    case KIND_PUMPKIN: return { w: 56, h: 46 };
    case KIND_ROLLER: return { w: 58, h: 48 };
    case KIND_OVEN: return { w: 116, h: 128 };
    case KIND_KNIFE: return { w: 26, h: 74 };
    case KIND_PIN: return { w: 64, h: 20 };
    case KIND_POT: return { w: 62, h: 52 };
    default: return { w: 50, h: 50 };
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  let state = null;

  function reset() {
    state = {
      time: 0,
      distance: 0,
      score: 0,
      hearts: LIVES,
      streak: 0,
      multiplier: 1,
      speed: PLAYER.baseSpeed,
      zone: 0,
      milestone: 0,
      spawnTimer: SPAWN.firstDelay,
      obstacles: [],
      pickups: [],
      particles: [],
      floaters: [],
      player: {
        x: PLAYER.x,
        y: GROUND_TOP - PLAYER.height,
        vy: 0,
        jumpsUsed: 0,
        onGround: true,
        sliding: false,
        slideTimer: 0,
        hiding: false,
        hideTimer: 0,
        invulnerable: 0,
        dashTimer: 0,
        dashCooldown: 0,
        runPhase: 0,
        slowTimer: 0,
      },
      farmer: { gap: FARMER.startGap, searching: false, searchTimer: 0, lunge: 0 },
      over: false,
      escaped: false,
      caught: false,
    };
  }

  function playerBox() {
    const p = state.player;
    const height = p.sliding ? PLAYER.slideHeight : PLAYER.height;
    return { x: p.x + 6, y: p.y + (PLAYER.height - height), w: PLAYER.width - 12, h: height };
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1 });
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: rng.range(-160, 160),
        vy: rng.range(-260, -40),
        life: rng.range(0.4, 0.9),
        maxLife: 0.9,
        color,
        size: rng.range(3, 7),
      });
    }
  }

  function spawnPickup(kind, x, y) {
    state.pickups.push({ kind, x, y, taken: false, bob: rng.range(0, Math.PI * 2) });
  }

  function spawnCornLine(x, y, count) {
    for (let i = 0; i < count; i += 1) spawnPickup('corn', x + i * 44, y);
  }

  function spawnWave() {
    const zone = state.zone;
    const x = FIELD.width + 60;
    const roll = rng.next();
    if (zone === 0) {
      if (roll < 0.22) spawnObstacle(KIND_FENCE, x);
      else if (roll < 0.42) spawnObstacle(KIND_HAYBALE, x);
      else if (roll < 0.55) spawnObstacle(KIND_HAYSTACK, x);
      else if (roll < 0.7) spawnObstacle(KIND_PUDDLE, x);
      else if (roll < 0.85) { spawnObstacle(KIND_FENCE, x); spawnObstacle(KIND_HAYBALE, x + 190); }
      else spawnCornLine(x, GROUND_TOP - 34, 4);
      if (rng.chance(0.45)) spawnCornLine(x + rng.range(0, 120), GROUND_TOP - 150, 3);
    } else if (zone === 1) {
      if (roll < 0.2) spawnObstacle(KIND_PUMPKIN, x);
      else if (roll < 0.38) spawnObstacle(KIND_FENCE, x);
      else if (roll < 0.52) spawnObstacle(KIND_ROLLER, x);
      else if (roll < 0.64) spawnObstacle(KIND_HAYSTACK, x);
      else if (roll < 0.78) { spawnObstacle(KIND_PUMPKIN, x); spawnObstacle(KIND_FENCE, x + 200); }
      else if (roll < 0.9) spawnObstacle(KIND_PUDDLE, x);
      else spawnCornLine(x, GROUND_TOP - 34, 4);
      if (rng.chance(0.5)) spawnCornLine(x + rng.range(0, 140), GROUND_TOP - 170, 3);
      if (rng.chance(0.16)) spawnPickup('feather', x + 120, GROUND_TOP - 260);
    } else {
      if (roll < 0.2) spawnObstacle(KIND_OVEN, x);
      else if (roll < 0.32) spawnObstacle(KIND_KNIFE, x);
      else if (roll < 0.5) spawnObstacle(KIND_PIN, x);
      else if (roll < 0.64) spawnObstacle(KIND_POT, x);
      else if (roll < 0.78) { spawnObstacle(KIND_KNIFE, x); spawnObstacle(KIND_POT, x + 210); }
      else if (roll < 0.9) spawnObstacle(KIND_OVEN, x);
      else spawnPickup('pie', x + 40, GROUND_TOP - 170);
      if (rng.chance(0.45)) spawnCornLine(x + rng.range(0, 120), GROUND_TOP - 150, 3);
      if (rng.chance(0.2)) spawnPickup('feather', x + 140, GROUND_TOP - 270);
      if (rng.chance(0.3)) spawnPickup('pie', x + 260, GROUND_TOP - 40);
    }
  }

  function spawnObstacle(kind, x) {
    const size = obstacleSize(kind);
    const obstacle = {
      kind, x,
      y: kind === KIND_KNIFE ? -90 : GROUND_TOP - size.h,
      w: size.w, h: size.h,
      vy: kind === KIND_KNIFE ? 0 : 0,
      stuck: false,
      stickTimer: 0,
      warned: false,
      penalized: false,
      scored: false,
    };
    state.obstacles.push(obstacle);
    return obstacle;
  }

  /** One fixed step. `input` is { jump, slide, dash, hide } edge/level flags. Returns an event bitmask. */
  function step(dt, input) {
    if (state.over || state.escaped) return 0;
    let events = 0;
    const p = state.player;
    const f = state.farmer;
    state.time += dt;

    // --- hiding: the world holds its breath while Tom crouches in the hay ---
    if (p.hiding) {
      p.hideTimer += dt;
      f.gap = Math.max(0, f.gap - 30 * dt);
      if (f.gap <= 95) {
        f.searching = true;
        f.searchTimer += dt;
        if (f.searchTimer >= FARMER.searchTime) {
          // Hank pokes the haystack and finds Tom.
          p.hiding = false;
          f.searching = false;
          f.searchTimer = 0;
          events |= hitPlayer('found');
        }
      }
      if (input.jump && !p.hiding) return events;
      if (input.jump) {
        // Slip out of the haystack just in time.
        p.hiding = false;
        f.searching = false;
        f.searchTimer = 0;
        f.gap += FARMER.hideBonus;
        events |= EVENT_HIDE;
        p.vy = -PLAYER.jumpSpeed * 0.9;
        p.onGround = false;
        p.jumpsUsed = 1;
      }
      updateParticles(dt);
      updateFloaters(dt);
      return events;
    }

    // --- dash ---
    if (input.dash && p.dashCooldown <= 0 && !p.sliding) {
      p.dashTimer = DASH.time;
      p.dashCooldown = DASH.cooldown;
      p.invulnerable = Math.max(p.invulnerable, DASH.time + 0.1);
      f.gap += FARMER.dashBonus;
      events |= EVENT_DASH;
    }
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.dashTimer > 0) p.dashTimer -= dt;

    // --- jump / double jump ---
    if (input.jump) {
      if (p.onGround) {
        p.vy = -PLAYER.jumpSpeed;
        p.onGround = false;
        p.jumpsUsed = 1;
      } else if (p.jumpsUsed < 2) {
        p.vy = -PLAYER.doubleJumpSpeed;
        p.jumpsUsed = 2;
      }
    }

    // --- slide ---
    if (input.slide && p.onGround && !p.sliding) {
      p.sliding = true;
      p.slideTimer = 0.55;
    }
    if (p.sliding) {
      p.slideTimer -= dt;
      if (p.slideTimer <= 0 || !p.onGround) p.sliding = false;
    }

    // --- vertical physics ---
    if (!p.onGround) {
      p.vy += PLAYER.gravity * dt;
      p.y += p.vy * dt;
      if (p.y >= GROUND_TOP - PLAYER.height) {
        p.y = GROUND_TOP - PLAYER.height;
        p.vy = 0;
        p.onGround = true;
        p.jumpsUsed = 0;
      }
    }

    // --- speed, distance, score ---
    const targetSpeed = Math.min(PLAYER.maxSpeed, PLAYER.baseSpeed + state.distance * PLAYER.speedPerMetre);
    let speed = targetSpeed;
    if (p.dashTimer > 0) speed += DASH.speedBonus;
    if (p.slowTimer > 0) {
      speed *= 0.55;
      p.slowTimer -= dt;
    }
    state.speed = speed;
    const metres = (speed * dt) / PX_PER_METRE;
    state.distance += metres;
    state.score += metres;
    p.runPhase += dt * (speed / 28);
    if (p.invulnerable > 0) p.invulnerable -= dt;

    // --- zone + milestones ---
    const zone = zoneIndex(state.distance);
    if (zone !== state.zone) {
      state.zone = zone;
      addFloater(640, 200, zone === 1 ? 'THE CORNFIELD' : 'THE KITCHEN!', '#ffd97a');
    }
    const milestone = Math.floor(state.distance / 500);
    if (milestone > state.milestone) {
      state.milestone = milestone;
      f.gap += FARMER.milestoneBonus;
      events |= EVENT_MILESTONE;
      addFloater(640, 240, `${milestone * 500} m — KEEP RUNNING!`, '#7ddc5a');
    }

    // --- Hank closes in, slowly but always ---
    f.gap = Math.max(0, f.gap - 1.2 * dt);
    f.lunge = Math.max(0, f.lunge - dt);
    if (f.gap <= 0) {
      state.over = true;
      state.caught = true;
      return events | EVENT_OVER;
    }

    // --- spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnWave();
      const shrink = Math.max(SPAWN.min, SPAWN.base - state.distance * SPAWN.shrinkPerMetre);
      state.spawnTimer = rng.range(shrink * 0.85, shrink * 1.25);
    }

    // --- move obstacles, knives fall ---
    const box = playerBox();
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const o = state.obstacles[i];
      if (o.kind === KIND_KNIFE) {
        if (!o.stuck) {
          o.vy += 2400 * dt;
          o.y += o.vy * dt;
          if (o.y >= GROUND_TOP - o.h) {
            o.y = GROUND_TOP - o.h;
            o.stuck = true;
            o.stickTimer = 0.7;
            burst(o.x + o.w / 2, GROUND_TOP, '#dfe6ee', 6);
          }
        } else {
          o.stickTimer -= dt;
          o.x -= speed * dt;
          if (o.stickTimer <= 0) {
            state.obstacles.splice(i, 1);
            continue;
          }
        }
      } else if (o.kind === KIND_ROLLER) {
        o.x -= (speed + 130) * dt;
      } else {
        o.x -= speed * dt;
      }
      if (o.x + o.w < -80) {
        state.obstacles.splice(i, 1);
        continue;
      }
      // Puddle: wading slows Tom and lets Hank gain.
      if (o.kind === KIND_PUDDLE && p.onGround && overlaps(box, o)) {
        if (!o.penalized) {
          o.penalized = true;
          f.gap = Math.max(0, f.gap - FARMER.puddlePenalty);
          p.slowTimer = 0.8;
          events |= EVENT_HIT;
          addFloater(p.x + 20, p.y - 10, 'MUD!', '#c98f3f');
        }
        continue;
      }
      // Haystack: hide if Tom ducks into it, jump over it otherwise.
      if (o.kind === KIND_HAYSTACK && input.hide && p.onGround && overlaps(box, { x: o.x - 10, y: o.y, w: o.w + 20, h: o.h })) {
        p.hiding = true;
        p.hideTimer = 0;
        p.sliding = false;
        events |= EVENT_HIDE;
        continue;
      }
      // Solid hit, unless Tom is dashing through or briefly invulnerable.
      if (p.invulnerable <= 0 && overlaps(box, o)) {
        events |= hitPlayer('bump');
        if (state.over) return events | EVENT_OVER;
        // Knock the obstacle aside so one hit cannot chain into two.
        state.obstacles.splice(i, 1);
        burst(p.x + 30, p.y + 20, '#e5534b', 10);
      } else if (!o.scored && o.x + o.w < p.x && o.kind !== KIND_PUDDLE && o.kind !== KIND_HAYSTACK) {
        o.scored = true;
        state.score += 5;
        addFloater(o.x, GROUND_TOP - 120, '+5', '#fff3dd');
      }
    }

    // --- pickups ---
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pk = state.pickups[i];
      pk.x -= speed * dt;
      pk.bob += dt * 4;
      if (pk.x < -40) {
        state.pickups.splice(i, 1);
        continue;
      }
      if (!pk.taken) {
        const size = pk.kind === 'corn' ? 26 : pk.kind === 'pie' ? 34 : 30;
        const cy = pk.y + Math.sin(pk.bob) * 4;
        if (overlaps(box, { x: pk.x - size / 2, y: cy - size / 2, w: size, h: size })) {
          pk.taken = true;
          state.pickups.splice(i, 1);
          state.streak += 1;
          state.multiplier = Math.min(COMBO.max, 1 + Math.floor(state.streak / COMBO.perStreak));
          const value = PICKUP[pk.kind] * state.multiplier;
          state.score += value;
          addFloater(pk.x, pk.y - 16, `+${value}${state.multiplier > 1 ? ` x${state.multiplier}` : ''}`, '#ffd23d');
          burst(pk.x, pk.y, '#f2c94c', 8);
          events |= EVENT_PICKUP;
        }
      }
    }

    updateParticles(dt);
    updateFloaters(dt);

    // --- escape! ---
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      state.over = true;
      return events | EVENT_ESCAPED;
    }
    return events;
  }

  function hitPlayer() {
    const p = state.player;
    const f = state.farmer;
    state.hearts -= 1;
    state.streak = 0;
    state.multiplier = 1;
    p.invulnerable = PLAYER.invulnerable;
    p.vy = -560;
    p.onGround = false;
    p.jumpsUsed = 1;
    f.gap = Math.max(0, f.gap - FARMER.hitPenalty);
    f.lunge = 0.45;
    addFloater(p.x + 20, p.y - 16, 'OUCH!', '#ff5a3c');
    if (state.hearts <= 0 || f.gap <= 0) {
      state.over = true;
      state.caught = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 900 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  function updateFloaters(dt) {
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const fl = state.floaters[i];
      fl.life -= dt * 0.8;
      fl.y -= 34 * dt;
      if (fl.life <= 0) state.floaters.splice(i, 1);
    }
  }

  reset();

  return {
    get state() {
      return state;
    },
    reset,
    step,
    zoneIndex,
    playerBox,
    /** An exact deep copy of the live state, for lookahead clones. */
    snapshotState() {
      return structuredClone(state);
    },
    /** Replace the live state with a copy made by snapshotState. */
    restoreState(copied) {
      state = structuredClone(copied);
    },
    /** Deterministic snapshot for the self-test: rounds floats so two runs compare exactly. */
    snapshot() {
      return JSON.stringify({
        d: Math.round(state.distance * 1000) / 1000,
        s: Math.round(state.score * 1000) / 1000,
        h: state.hearts,
        z: state.zone,
        g: Math.round(state.farmer.gap * 100) / 100,
        px: Math.round(state.player.x),
        py: Math.round(state.player.y * 10) / 10,
        o: state.obstacles.map((o) => [o.kind, Math.round(o.x), Math.round(o.y)]),
        p: state.pickups.map((pk) => [pk.kind, Math.round(pk.x), Math.round(pk.y)]),
      });
    },
  };
}
