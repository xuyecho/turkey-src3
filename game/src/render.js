// All drawing: one canvas, no images, every sprite painted from shapes so the
// game needs no asset files at all. The playfield is a fixed 1280x720 logical
// area scaled to the window.

import { ESCAPE_DISTANCE, FIELD, FONT, PALETTE, ZONES } from './config.js';
import { KIND_FENCE, KIND_HAYBALE, KIND_HAYSTACK, KIND_KNIFE, KIND_OVEN, KIND_PIN, KIND_POT, KIND_PUDDLE, KIND_PUMPKIN, KIND_ROLLER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const GROUND_TOP = FIELD.groundY - 8;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -3, -4, -9, 0, -4);
  ctx.bezierCurveTo(4, -9, 8, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5a3c' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.restore();
}

function drawCorn(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.32, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c99a2e';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * size * 0.16, -size * 0.42);
    ctx.lineTo(i * size * 0.16, size * 0.42);
    ctx.stroke();
  }
  ctx.fillStyle = '#6da33c';
  ctx.beginPath();
  ctx.moveTo(-size * 0.2, size * 0.2);
  ctx.lineTo(-size * 0.55, size * 0.55);
  ctx.lineTo(-size * 0.05, size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(size * 0.2, size * 0.2);
  ctx.lineTo(size * 0.55, size * 0.55);
  ctx.lineTo(size * 0.05, size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTurkey(ctx, x, y, w, h, phase, sliding, dashing) {
  ctx.save();
  ctx.translate(x, y);
  if (sliding) {
    // Low and long: Tom slides under the low danger.
    ctx.translate(w / 2, h - 6);
    ctx.rotate(-0.12);
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 0, 0, w * 0.55, 13);
    ctx.fillStyle = PALETTE.turkeyBelly;
    ellipse(ctx, 4, 3, w * 0.4, 8);
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, w * 0.48, -6, 11, 10);
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(w * 0.48 + 8, -8);
    ctx.lineTo(w * 0.48 + 20, -4);
    ctx.lineTo(w * 0.48 + 8, -1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  const bob = Math.sin(phase * 2) * 2;
  const legSwing = Math.sin(phase) * 10;
  // Tail fan, fanned behind Tom: sized to the turkey so it reads at any scale.
  for (let i = 0; i < 5; i += 1) {
    const angle = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(w * 0.12, h * 0.45 + bob);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.turkeyTail[i];
    ellipse(ctx, -w * 0.24, 0, w * 0.17, h * 0.13);
    ctx.restore();
  }
  // Legs, pumping.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h - 12);
  ctx.lineTo(w * 0.42 + legSwing, h);
  ctx.moveTo(w * 0.58, h - 12);
  ctx.lineTo(w * 0.58 - legSwing, h);
  ctx.stroke();
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, w * 0.5, h * 0.55 + bob, w * 0.48, h * 0.42);
  ctx.fillStyle = PALETTE.turkeyBelly;
  ellipse(ctx, w * 0.56, h * 0.62 + bob, w * 0.3, h * 0.26);
  // Wing, flapping a little faster when dashing.
  const flap = Math.sin(phase * (dashing ? 3 : 1.6)) * 0.25;
  ctx.save();
  ctx.translate(w * 0.45, h * 0.5 + bob);
  ctx.rotate(-0.5 + flap);
  ctx.fillStyle = '#6e4520';
  ellipse(ctx, -6, 0, 18, 8);
  ctx.restore();
  // Head, beak, wattle, eye — sized to the turkey so they read at any scale.
  ctx.fillStyle = PALETTE.turkeyHead;
  ellipse(ctx, w * 0.86, h * 0.16 + bob, w * 0.11, h * 0.22);
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(w * 0.86 + w * 0.08, h * 0.16 + bob - h * 0.05);
  ctx.lineTo(w * 0.86 + w * 0.2, h * 0.16 + bob + h * 0.04);
  ctx.lineTo(w * 0.86 + w * 0.08, h * 0.16 + bob + h * 0.11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ellipse(ctx, w * 0.86 + w * 0.07, h * 0.16 + bob + h * 0.18, w * 0.035, h * 0.13);
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, w * 0.86 + w * 0.03, h * 0.16 + bob - h * 0.05, w * 0.02, h * 0.045);
  ctx.restore();
}

function drawFarmer(ctx, x, y, phase, searching, lunging) {
  ctx.save();
  ctx.translate(x, y);
  const legSwing = Math.sin(phase) * 12;
  const lean = lunging ? 0.18 : 0.08;
  ctx.rotate(lean);
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, 66);
  ctx.lineTo(18 + legSwing, 96);
  ctx.moveTo(38, 66);
  ctx.lineTo(38 - legSwing, 96);
  ctx.stroke();
  // Overalls + shirt.
  ctx.fillStyle = PALETTE.farmerOveralls;
  roundRect(ctx, 8, 30, 44, 42, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, 8, 30, 44, 20, 8);
  ctx.fill();
  // Arms pumping (or poking, while searching).
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  if (searching) {
    ctx.moveTo(48, 40);
    ctx.lineTo(72, 52);
  } else {
    ctx.moveTo(48, 36);
    ctx.lineTo(66, 44 + legSwing * 0.5);
    ctx.moveTo(10, 36);
    ctx.lineTo(-6, 44 - legSwing * 0.5);
  }
  ctx.stroke();
  // Head, beard, hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 30, 18, 15, 14);
  ctx.fillStyle = PALETTE.farmerBeard;
  ellipse(ctx, 32, 28, 12, 7);
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 36, 15, 2.2, 2.2);
  ellipse(ctx, 44, 15, 2.2, 2.2);
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.moveTo(12, 10);
  ctx.lineTo(48, 10);
  ctx.lineTo(44, -4);
  ctx.lineTo(16, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(8, 8, 44, 5);
  ctx.restore();
}

function drawObstacle(ctx, o, time) {
  const { x, y, w, h } = o;
  ctx.save();
  switch (o.kind) {
    case KIND_FENCE: {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x, y + 8, w, 10);
      ctx.fillRect(x, y + h - 18, w, 10);
      ctx.fillRect(x + 4, y, 8, h);
      ctx.fillRect(x + w - 12, y, 8, h);
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(x + 4, y - 4, 8, 8);
      ctx.fillRect(x + w - 12, y - 4, 8, 8);
      break;
    }
    case KIND_HAYBALE: {
      ctx.fillStyle = PALETTE.hay;
      ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 8, h / 2 - 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case KIND_HAYSTACK: {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.quadraticCurveTo(x + w / 2, y - 26, x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 14 + i * 16, y + h - 8);
        ctx.lineTo(x + 10 + i * 16, y + 22);
        ctx.stroke();
      }
      break;
    }
    case KIND_PUDDLE: {
      ctx.fillStyle = '#5a3a1a';
      ellipse(ctx, x + w / 2, y + h / 2 + 4, w / 2, 7);
      ctx.fillStyle = '#7a5230';
      ellipse(ctx, x + w / 2, y + h / 2 + 2, w / 2 - 8, 5);
      ctx.fillStyle = '#c98f3f';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('MUD', x + w / 2, y - 6);
      break;
    }
    case KIND_PUMPKIN: {
      ctx.fillStyle = PALETTE.pumpkin;
      ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
      ctx.strokeStyle = PALETTE.pumpkinDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 4, h / 2 - 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#4d7a2e';
      ctx.fillRect(x + w / 2 - 3, y - 8, 6, 10);
      break;
    }
    case KIND_ROLLER: {
      const spin = time * 6 + x * 0.02;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(spin);
      ctx.fillStyle = PALETTE.pumpkin;
      ellipse(ctx, 0, 0, w / 2, h / 2);
      ctx.strokeStyle = PALETTE.pumpkinDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4, 0);
      ctx.lineTo(w / 2 - 4, 0);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case KIND_OVEN: {
      ctx.fillStyle = PALETTE.oven;
      roundRect(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenDoor;
      roundRect(ctx, x + 12, y + 26, w - 24, h - 44, 6);
      ctx.fill();
      const flicker = 0.6 + Math.sin(time * 9 + x) * 0.4;
      ctx.fillStyle = PALETTE.fire;
      ctx.globalAlpha = flicker;
      ellipse(ctx, x + w / 2, y + h - 26, w / 2 - 22, 16);
      ctx.fillStyle = PALETTE.fireCore;
      ellipse(ctx, x + w / 2, y + h - 22, w / 4, 9);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(x + 14, y + 8, w - 28, 8);
      ctx.fillStyle = '#ff5a3c';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', x + w / 2, y - 8);
      break;
    }
    case KIND_KNIFE: {
      if (!o.stuck) {
        // Telegraph: a red warning on the ground where it will land.
        ctx.fillStyle = 'rgba(255, 90, 60, 0.5)';
        ctx.fillRect(x - 6, GROUND_TOP - 4, w + 12, 6);
        ctx.fillStyle = '#ff5a3c';
        ctx.font = `bold 20px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('!', x + w / 2, GROUND_TOP - 12);
      }
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(o.stuck ? 0.5 : Math.sin(time * 3 + x) * 0.15);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-8, -h / 2);
      ctx.lineTo(8, -h / 2);
      ctx.lineTo(0, -h / 2 - 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-8, -h / 2 + 2, 16, h / 2);
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-6, h / 2 - 14, 12, 18);
      ctx.restore();
      break;
    }
    case KIND_PIN: {
      ctx.fillStyle = '#c9a06a';
      roundRect(ctx, x, y + 4, w, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(x - 6, y + 7, 8, 6);
      ctx.fillRect(x + w - 2, y + 7, 8, 6);
      break;
    }
    case KIND_POT: {
      ctx.fillStyle = '#3d3a45';
      roundRect(ctx, x, y + 8, w, h - 8, 8);
      ctx.fill();
      ctx.fillStyle = '#ff7a1a';
      ellipse(ctx, x + w / 2, y + 10, w / 2 - 6, 6);
      ctx.fillStyle = '#ffd23d';
      ctx.font = 'bold 12px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('~ ~', x + w / 2, y + 2);
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  function drawBackground(state) {
    const zone = state.zone;
    // Autumn dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low sun.
    ctx.fillStyle = PALETTE.sun;
    ellipse(ctx, 1060, 150, 58, 58);
    ctx.fillStyle = 'rgba(255, 217, 122, 0.25)';
    ellipse(ctx, 1060, 150, 92, 92);
    // Drifting clouds.
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 - state.distance * 6 - state.time * 8) % 1400 + 1400) % 1400 - 60;
      const cy = 70 + i * 46;
      ellipse(ctx, cx, cy, 52, 14);
      ellipse(ctx, cx + 34, cy + 6, 40, 12);
    }
    if (zone === 2) {
      // Kitchen interior: tiled wall, a window onto the dusk, hanging pots.
      ctx.fillStyle = '#4a2c1c';
      ctx.fillRect(0, 0, FIELD.width, 330);
      ctx.strokeStyle = 'rgba(255, 243, 221, 0.14)';
      ctx.lineWidth = 2;
      for (let x = 0; x < FIELD.width; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 330); ctx.stroke();
      }
      for (let y = 0; y < 330; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke();
      }
      ctx.fillStyle = '#1b1f2a';
      roundRect(ctx, 120, 60, 220, 160, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.skyLow;
      ellipse(ctx, 230, 150, 60, 46);
      ctx.strokeStyle = '#2b1608';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(230, 60); ctx.lineTo(230, 220); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(120, 140); ctx.lineTo(340, 140); ctx.stroke();
      ctx.fillStyle = '#3d3a45';
      for (let i = 0; i < 3; i += 1) {
        ellipse(ctx, 560 + i * 120, 110, 34, 26);
      }
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(0, 330, FIELD.width, 14);
    } else {
      // Rolling hills and the old red barn.
      ctx.fillStyle = PALETTE.hillFar;
      ctx.beginPath();
      ctx.moveTo(0, 470);
      for (let x = 0; x <= FIELD.width; x += 80) {
        ctx.lineTo(x, 470 - Math.sin((x + state.distance * 8) * 0.004) * 34 - 20);
      }
      ctx.lineTo(FIELD.width, FIELD.height);
      ctx.lineTo(0, FIELD.height);
      ctx.closePath();
      ctx.fill();
      const barnX = 980 - ((state.distance * 12) % 1600);
      ctx.fillStyle = PALETTE.barn;
      ctx.fillRect(barnX, 330, 150, 140);
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.beginPath();
      ctx.moveTo(barnX - 12, 332);
      ctx.lineTo(barnX + 75, 268);
      ctx.lineTo(barnX + 162, 332);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2b1608';
      ctx.fillRect(barnX + 55, 400, 40, 70);
      ctx.fillStyle = PALETTE.hillNear;
      ctx.beginPath();
      ctx.moveTo(0, 540);
      for (let x = 0; x <= FIELD.width; x += 80) {
        ctx.lineTo(x, 540 - Math.sin((x + state.distance * 14) * 0.005) * 22 - 8);
      }
      ctx.lineTo(FIELD.width, FIELD.height);
      ctx.lineTo(0, FIELD.height);
      ctx.closePath();
      ctx.fill();
      if (zone === 1) {
        // Cornfield: tall stalks marching past in two rows.
        for (let row = 0; row < 2; row += 1) {
          const spacing = 74;
          const speed = row === 0 ? 18 : 26;
          const baseY = row === 0 ? 560 : 600;
          const height = row === 0 ? 90 : 120;
          for (let i = -1; i < FIELD.width / spacing + 1; i += 1) {
            const sx = i * spacing - ((state.distance * speed) % spacing);
            ctx.strokeStyle = row === 0 ? PALETTE.cornStalk : '#3d5c22';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(sx, baseY);
            ctx.lineTo(sx + 4, baseY - height);
            ctx.stroke();
            ctx.fillStyle = row === 0 ? PALETTE.cornLeaf : '#5a7a2e';
            ellipse(ctx, sx - 8, baseY - height * 0.6, 14, 6);
            ellipse(ctx, sx + 12, baseY - height * 0.8, 14, 6);
            ctx.fillStyle = '#f2c94c';
            ellipse(ctx, sx + 4, baseY - height * 0.55, 6, 12);
          }
        }
      }
    }
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Scrub and straw scrolling past on the ground.
    ctx.fillStyle = PALETTE.grass;
    const spacing = 46;
    for (let i = -1; i < FIELD.width / spacing + 1; i += 1) {
      const gx = i * spacing - ((state.distance * 25) % spacing);
      ctx.beginPath();
      ctx.moveTo(gx, FIELD.groundY + 26);
      ctx.lineTo(gx + 4, FIELD.groundY + 12);
      ctx.lineTo(gx + 8, FIELD.groundY + 26);
      ctx.closePath();
      ctx.fill();
    }
    if (zone === 0) {
      // Fence posts trotting past in the farmyard.
      ctx.fillStyle = PALETTE.fence;
      const fenceSpacing = 130;
      for (let i = -1; i < FIELD.width / fenceSpacing + 1; i += 1) {
        const fx = i * fenceSpacing - ((state.distance * 25) % fenceSpacing);
        ctx.fillRect(fx, FIELD.groundY - 52, 8, 52);
        ctx.fillRect(fx, FIELD.groundY - 44, 130, 6);
        ctx.fillRect(fx, FIELD.groundY - 24, 130, 6);
      }
    }
  }

  function drawHud(state, best, muted) {
    const p = state.player;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, 14, 560, 86, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 34, 48);
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${Math.max(best, Math.floor(state.score))}`, 34, 76);
    // Distance progress to freedom.
    const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 300, 30, 240, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.good;
    roundRect(ctx, 300, 30, 240 * progress, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m  ·  ${ZONES[state.zone].name}`, 300, 68);
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('FREEDOM FOREST →', 300, 88);
    // Hearts, fanned out so each one shows.
    for (let i = 0; i < 3; i += 1) drawHeart(ctx, 606 + i * 34, 44, 30, i < state.hearts);
    // Combo badge, clear of the score panel's edge.
    if (state.multiplier > 1) {
      ctx.fillStyle = '#ffd23d';
      roundRect(ctx, 604, 62, 74, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#2b1608';
      ctx.font = `bold 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`COMBO x${state.multiplier}`, 641, 80);
      ctx.textAlign = 'left';
    }
    // Farmer gap bar: how close Hank is.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 700, 14, 300, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ff5a3c';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('HANK', 716, 40);
    const gapRatio = Math.min(1, state.farmer.gap / 300);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 780, 24, 200, 14, 7);
    ctx.fill();
    ctx.fillStyle = gapRatio > 0.5 ? PALETTE.good : gapRatio > 0.25 ? '#ffd23d' : '#ff5a3c';
    roundRect(ctx, 780, 24, 200 * gapRatio, 14, 7);
    ctx.fill();
    // Dash cooldown.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 1016, 14, 248, 40, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('DASH [SHIFT]', 1030, 40);
    const dashRatio = p.dashCooldown <= 0 ? 1 : 1 - p.dashCooldown / 2.6;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 1140, 24, 108, 14, 7);
    ctx.fill();
    ctx.fillStyle = dashRatio >= 1 ? '#7ddc5a' : '#ffd23d';
    roundRect(ctx, 1140, 24, 108 * dashRatio, 14, 7);
    ctx.fill();
    // Controls hint, bottom right.
    ctx.fillStyle = 'rgba(24, 12, 6, 0.6)';
    roundRect(ctx, 880, 676, 384, 30, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SPACE jump ×2 · ↓ slide / hide · SHIFT dash · P pause · M sound', 1072, 695);
    ctx.textAlign = 'left';
    if (muted) {
      ctx.fillStyle = '#ffd23d';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText('MUTED (M)', 16, 690);
    }
    // Warning when Hank is about to grab Tom.
    if (state.farmer.gap < 95 && !state.over) {
      const blink = Math.sin(state.time * 10) > 0;
      if (blink) {
        ctx.fillStyle = 'rgba(255, 90, 60, 0.85)';
        roundRect(ctx, 440, 120, 400, 44, 10);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = `bold 24px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('HANK IS RIGHT BEHIND YOU!', 640, 150);
        ctx.textAlign = 'left';
      }
    }
    // Hiding hint.
    if (p.hiding) {
      ctx.fillStyle = 'rgba(24, 12, 6, 0.8)';
      roundRect(ctx, 430, 560, 420, 40, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.farmer.searching ? 'HANK IS POKING THE HAY — JUMP OUT!' : 'HIDDEN! Jump out before Hank finds you…', 640, 586);
      ctx.textAlign = 'left';
    }
  }

  function drawPanel(x, y, w, h, title, lines, accent) {
    ctx.fillStyle = 'rgba(20, 10, 5, 0.82)';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = `bold 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, x + w / 2, y + 66);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    lines.forEach((line, index) => {
      ctx.fillText(line, x + w / 2, y + 116 + index * 34);
    });
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, options = {}) {
    resize();
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.fillStyle = '#2b1608';
    ctx.fillRect(-offsetX / scale, -offsetY / scale, FIELD.width + (offsetX * 2) / scale, FIELD.height + (offsetY * 2) / scale);
    drawBackground(state);

    // Pickups.
    for (const pk of state.pickups) {
      const bobY = pk.y + Math.sin(pk.bob) * 4;
      if (pk.kind === 'corn') drawCorn(ctx, pk.x, bobY, 30);
      else if (pk.kind === 'pie') {
        ctx.save();
        ctx.translate(pk.x, bobY);
        ctx.fillStyle = '#e8a33c';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 20, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#8c2f26';
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // Golden feather: spins and glows.
        ctx.save();
        ctx.translate(pk.x, bobY);
        ctx.rotate(Math.sin(pk.bob) * 0.4);
        ctx.fillStyle = 'rgba(255, 210, 61, 0.35)';
        ellipse(ctx, 0, 0, 26, 26);
        ctx.fillStyle = '#ffd23d';
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.quadraticCurveTo(14, 0, 0, 18);
        ctx.quadraticCurveTo(-14, 0, 0, -18);
        ctx.fill();
        ctx.restore();
      }
    }

    // Obstacles.
    for (const o of state.obstacles) drawObstacle(ctx, o, state.time);

    // Farmer Hank, chasing from the left.
    const farmerX = state.player.x - state.farmer.gap - 58;
    if (farmerX > -120) {
      drawFarmer(ctx, farmerX, GROUND_TOP - 96, state.player.runPhase, state.farmer.searching, state.farmer.lunge > 0);
    }

    // Tom, unless he is hiding in the hay (or blinking through invulnerability).
    const p = state.player;
    const blinkOff = p.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0 && screen === SCREEN_PLAY;
    if (!p.hiding && !blinkOff) {
      const dashStretch = p.dashTimer > 0 ? 1.15 : 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(dashStretch, 1);
      ctx.translate(-p.x, -p.y);
      drawTurkey(ctx, p.x, p.y, 62, 54, p.runPhase, p.sliding, p.dashTimer > 0);
      ctx.restore();
    } else if (p.hiding) {
      // Just the tip of the tail fan poking out of the haystack.
      ctx.fillStyle = PALETTE.turkeyTail[2];
      ellipse(ctx, p.x + 8, GROUND_TOP - 66, 12, 5);
    }

    // Particles and floating score text.
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ellipse(ctx, pt.x, pt.y, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    for (const fl of state.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life));
      ctx.fillStyle = fl.color;
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(state, best, options.muted);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(20, 10, 5, 0.6)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        drawPanel(390, 220, 500, 220, 'PAUSED', ['Take a breath. Hank waits for no turkey.', '', 'SPACE / CLICK — keep running'], '#f2a03d');
      }
      return;
    }

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(20, 10, 5, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      // Big Tom, centre stage.
      drawTurkey(ctx, 150, 420, 190, 160, state.time * 2, false, false);
      drawFarmer(ctx, 1060, 480, state.time * 2, false, false);
      ctx.fillStyle = '#ffd97a';
      ctx.font = `bold 76px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText("TOM'S GREAT", 640, 150);
      ctx.fillText('ESCAPE', 640, 232);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `24px ${FONT}`;
      ctx.fillText('One turkey. One farmer. One very hot oven. Run 3,000 m to freedom!', 640, 282);
      ctx.font = `19px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('SPACE / CLICK — jump (twice for a double jump)    ↓ — slide, or hide in a haystack', 640, 330);
      ctx.fillText('SHIFT — dash    Grab corn, pie & golden feathers to build a combo up to x5', 640, 360);
      ctx.fillText('Dodge fences, pumpkins, the oven & falling carving knives — and stay ahead of Hank!', 640, 390);
      ctx.fillStyle = '#ffd23d';
      ctx.font = `bold 26px ${FONT}`;
      // Pulse by fading, never by vanishing, so the call to start is always readable.
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.time * 2.5);
      ctx.fillText('PRESS SPACE OR CLICK TO START', 640, 470);
      ctx.globalAlpha = 1;
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `17px ${FONT}`;
      if (best > 0) ctx.fillText(`Best score: ${best}`, 640, 510);
      ctx.fillText('Farmyard → Cornfield → Kitchen — the oven is waiting. Don’t be dinner.', 640, 544);
      ctx.textAlign = 'left';
      return;
    }

    if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(40, 8, 4, 0.62)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawFarmer(ctx, 560, 430, 0, false, true);
      drawTurkey(ctx, 640, 520, 90, 76, 0, false, false);
      drawPanel(
        340, 130, 600, 330,
        'CAUGHT!',
        [
          'Hank got Tom — Thanksgiving dinner is served.',
          '',
          `Score ${Math.floor(state.score)}   ·   Distance ${Math.floor(state.distance)} m`,
          `Best ${Math.max(best, Math.floor(state.score))}`,
          '',
          'SPACE / CLICK — run again',
        ],
        '#ff5a3c',
      );
      return;
    }

    if (screen === SCREEN_ESCAPED) {
      ctx.fillStyle = 'rgba(10, 30, 10, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawTurkey(ctx, 560, 420, 170, 145, state.time * 2, false, false);
      drawPanel(
        340, 130, 600, 330,
        'ESCAPED!',
        [
          'Tom reached the Freedom Forest — no dinner today!',
          '',
          `Score ${Math.floor(state.score)}   ·   Distance ${ESCAPE_DISTANCE} m`,
          `Best ${Math.max(best, Math.floor(state.score))}`,
          '',
          'SPACE / CLICK — run again',
        ],
        '#7ddc5a',
      );
    }
  }

  return { draw, resize };
}
