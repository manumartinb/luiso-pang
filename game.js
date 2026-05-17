// =============================================================================
// AINHOA PANG - vanilla JS Canvas game
// =============================================================================

// ---------- Constants ----------
const W = 960, H = 600;
const FLOOR_Y = 60;                                  // visible floor strip height
const PLAY_FLOOR = H - FLOOR_Y;                      // y coord where balls bounce
const GRAVITY = 600;                                 // px/s^2
const PLAYER_SPEED = 320;                            // px/s
const HARPOON_SPEED = 750;                           // px/s
const BALL_HORIZ_SPEED = 130;
const SPLIT_VY = -360;
const INVULN_TIME = 1.6;
const BOUNCE_VY = { large: -540, medium: -460, small: -380 };
const SIZES_R   = { large: 50,   medium: 32,  small: 18  };
const COLOR_BY  = { large: '#ff5252', medium: '#ffb142', small: '#ffe600' };
const SCORES    = { large: 10, medium: 25, small: 50 };

const LEVELS = [
  [{ size: 'large', x: 200 }],
  [{ size: 'large', x: 200 }, { size: 'large', x: 760 }],
  [{ size: 'large', x: 300 }, { size: 'medium', x: 600 }],
  [{ size: 'large', x: 150 }, { size: 'large', x: 480 }, { size: 'large', x: 810 }],
  [{ size: 'large', x: 200 }, { size: 'medium', x: 500 }, { size: 'medium', x: 750 }],
];

const STATES = { LOADING:'LOADING', MENU:'MENU', PLAYING:'PLAYING', LEVEL_TRANSITION:'LEVEL_TRANSITION', GAME_OVER:'GAME_OVER', WIN:'WIN' };

// ---------- Personality / friends easter eggs ----------
const FRIEND_LINES = [
  'Bien hecho! - Chencho',
  'Otra mas, que invitas! - Alberto',
  'Eres un crack mi capitan - Manu',
  'Vamos hermano Moron! - Carlos',
  'Esa era para Coco',
  'Nos vemos en el bar - Fran',
  'Toma ya - Alberto (otro)',
  'Asi se hace, soldado',
  'Vamos a tomar una caña',
  'Que viene el coronel!',
];

const GAMEOVER_LINES = [
  'Caido en combate. Toca cervecita.',
  'Ainhoa necesita un viaje a la playa.',
  'Mision fallida, soldado. Reportate al cuartel.',
  'Esto solo se cura con tapas.',
  'Que viene el coronel... y te ha visto.',
];

const WIN_LINES = [
  'Mision cumplida, capitana Ainhoa!',
  'Toda la peña te invita a una caña.',
  'Esto hay que celebrarlo en el bar.',
];

// ---------- Globals ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = true;

const assets = {};
let assetsLoaded = false;

const keys = { left: false, right: false, shoot: false };
let lastShootKey = false;       // edge-detection for spacebar
let gameState = STATES.LOADING;

let player = createPlayer();
let harpoon = null;
let balls = [];
let popups = [];                // floating speech bubbles + text
let currentLevel = 0;
let score = 0;
let bestScore = parseInt(localStorage.getItem('ainhoa-pang-best') || '0', 10) || 0;
let levelTransitionTimer = 0;
let currentGameOverLine = '';
let currentWinLine = '';

// Time tracking
let lastTs = 0;

// ---------- Asset loading ----------
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load ' + src));
    img.src = src;
  });
}

async function loadAssets() {
  const sources = {
    ainhoa: 'assets/ainhoa.png',
    campo: 'assets/campo.jpg',
    vamos: ['assets/vamos1.png','assets/vamos2.png','assets/vamos3.png',
            'assets/vamos4.png','assets/vamos5.png','assets/vamos6.png',
            'assets/vamos7.png','assets/vamos8.png'],
  };
  // Cache-busting: fuerza al navegador a bajar los assets nuevos (evita que
  // se queden bocadillos/sprite antiguos en cache). Subir V al cambiar assets.
  const V = '?v=20260517b';
  assets.ainhoa = await loadImage(sources.ainhoa + V);
  assets.campo = await loadImage(sources.campo + V);
  assets.vamos = await Promise.all(sources.vamos.map(s => loadImage(s + V)));
  assetsLoaded = true;
}

// ---------- Player ----------
function createPlayer() {
  // Ainhoa sprite. Render at logical 90x94 to fit gameplay.
  const w = 90, h = 94;
  return {
    x: W / 2 - w / 2,
    y: PLAY_FLOOR - h,
    w, h,
    vx: 0,
    facing: 1,            // 1 right, -1 left
    moving: false,
    bobTimer: 0,
    lives: 3,
    invulnTimer: 0,
  };
}

function updatePlayer(dt) {
  let dir = 0;
  if (keys.left)  dir -= 1;
  if (keys.right) dir += 1;
  player.vx = dir * PLAYER_SPEED;
  player.x += player.vx * dt;
  if (player.x < 0) player.x = 0;
  if (player.x + player.w > W) player.x = W - player.w;
  player.moving = dir !== 0;
  if (dir !== 0) player.facing = dir;
  if (player.moving) player.bobTimer += dt;
  if (player.invulnTimer > 0) player.invulnTimer -= dt;
}

function drawPlayer() {
  // Blink during invuln
  if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 12) % 2 === 0) return;

  const bobY = player.moving ? Math.sin(player.bobTimer * 14) * 3 : 0;

  ctx.save();
  ctx.translate(player.x + player.w / 2, player.y + player.h / 2 + bobY);
  ctx.scale(player.facing, 1);
  ctx.drawImage(assets.ainhoa, -player.w / 2, -player.h / 2, player.w, player.h);
  ctx.restore();
}

// ---------- Harpoon ----------
function fireHarpoon() {
  if (gameState !== STATES.PLAYING) return;
  if (harpoon) return;
  harpoon = {
    x: player.x + player.w / 2 - 2,
    yTop: player.y,                   // grows upward
    yBottom: player.y + player.h - 10,
  };
}

function updateHarpoon(dt) {
  if (!harpoon) return;
  harpoon.yTop -= HARPOON_SPEED * dt;
  if (harpoon.yTop <= 0) harpoon = null;
}

function drawHarpoon() {
  if (!harpoon) return;
  ctx.save();
  // gradient harpoon: yellow center, orange edges
  const grad = ctx.createLinearGradient(harpoon.x, 0, harpoon.x + 4, 0);
  grad.addColorStop(0, '#ff8800');
  grad.addColorStop(0.5, '#ffee00');
  grad.addColorStop(1, '#ff8800');
  ctx.fillStyle = grad;
  ctx.fillRect(harpoon.x, harpoon.yTop, 4, harpoon.yBottom - harpoon.yTop);
  // arrow tip
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(harpoon.x + 2, harpoon.yTop - 8);
  ctx.lineTo(harpoon.x - 4, harpoon.yTop);
  ctx.lineTo(harpoon.x + 8, harpoon.yTop);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- Balls ----------
function createBall(size, x, y, vx, vy) {
  return { size, x, y, vx, vy, r: SIZES_R[size], rotation: Math.random() * Math.PI * 2 };
}

function spawnLevel(idx) {
  balls = [];
  for (const cfg of LEVELS[idx]) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    balls.push(createBall(cfg.size, cfg.x, 140, BALL_HORIZ_SPEED * dir, 0));
  }
}

function updateBalls(dt) {
  for (const b of balls) {
    b.vy += GRAVITY * dt;
    b.x  += b.vx * dt;
    b.y  += b.vy * dt;
    b.rotation += b.vx * dt * 0.01;

    // Wall bounce
    if (b.x - b.r < 0)      { b.x = b.r;     b.vx = Math.abs(b.vx); }
    if (b.x + b.r > W)      { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
    if (b.y - b.r < 0)      { b.y = b.r;     b.vy = Math.abs(b.vy); }

    // Floor bounce -> constant apex per size (PANG classic)
    if (b.y + b.r > PLAY_FLOOR) {
      b.y = PLAY_FLOOR - b.r;
      b.vy = BOUNCE_VY[b.size];
    }
  }
}

function drawBall(b) {
  ctx.save();
  ctx.translate(b.x, b.y);

  // Radial gradient for 3D sphere look
  const grad = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.4, b.r * 0.1, 0, 0, b.r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.18, COLOR_BY[b.size]);
  grad.addColorStop(1, shadeColor(COLOR_BY[b.size], -50));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fill();

  // Outline
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.stroke();

  // Decorative ring (rotates) to give it spinning feel
  ctx.rotate(b.rotation);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, b.r * 0.85, b.r * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

// Helper: shade a hex color
function shadeColor(hex, percent) {
  hex = hex.replace('#', '');
  const num = parseInt(hex, 16);
  let r = (num >> 16) + percent;
  let g = ((num >> 8) & 0xff) + percent;
  let b = (num & 0xff) + percent;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ---------- Splitting ----------
function splitBall(ball) {
  const idx = balls.indexOf(ball);
  if (idx >= 0) balls.splice(idx, 1);
  score += SCORES[ball.size];

  // Spawn vamos popup at ball position with random bocadillo
  spawnVamosPopup(ball.x, ball.y - 20);

  if (ball.size === 'small') return;
  const nextSize = ball.size === 'large' ? 'medium' : 'small';
  balls.push(createBall(nextSize, ball.x, ball.y, -BALL_HORIZ_SPEED, SPLIT_VY));
  balls.push(createBall(nextSize, ball.x, ball.y,  BALL_HORIZ_SPEED, SPLIT_VY));
}

// ---------- Collisions ----------
function circleRect(cx, cy, r, rx, ry, rw, rh) {
  const nx = Math.max(rx, Math.min(cx, rx + rw));
  const ny = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nx, dy = cy - ny;
  return (dx * dx + dy * dy) <= r * r;
}

function checkCollisions() {
  // Harpoon vs balls
  if (harpoon) {
    for (const b of balls.slice()) {
      if (circleRect(b.x, b.y, b.r, harpoon.x, harpoon.yTop, 4, harpoon.yBottom - harpoon.yTop)) {
        splitBall(b);
        harpoon = null;
        break;
      }
    }
  }

  // Player vs balls
  if (player.invulnTimer <= 0) {
    for (const b of balls) {
      if (circleRect(b.x, b.y, b.r, player.x + 12, player.y + 12, player.w - 24, player.h - 18)) {
        player.lives -= 1;
        player.invulnTimer = INVULN_TIME;
        spawnTextPopup('Ay!', player.x + player.w / 2, player.y - 10, '#ff4040');
        if (player.lives <= 0) {
          gameState = STATES.GAME_OVER;
          currentGameOverLine = GAMEOVER_LINES[Math.floor(Math.random() * GAMEOVER_LINES.length)];
          if (score > bestScore) {
            bestScore = score;
            localStorage.setItem('ainhoa-pang-best', String(bestScore));
          }
        }
        break;
      }
    }
  }
}

// ---------- Popups (vamos bubbles + text) ----------
function spawnVamosPopup(x, y) {
  const sprite = assets.vamos[Math.floor(Math.random() * assets.vamos.length)];
  popups.push({
    type: 'vamos',
    sprite,
    x, y,
    vy: -90,
    age: 0,
    life: 1.4,
    scale: 0.7 + Math.random() * 0.3,
  });
}

function spawnTextPopup(text, x, y, color = '#fff') {
  popups.push({
    type: 'text',
    text, x, y,
    vy: -55,
    age: 0,
    life: 0.9,
    color,
  });
}

function spawnFriendShout(x, y) {
  const line = FRIEND_LINES[Math.floor(Math.random() * FRIEND_LINES.length)];
  popups.push({
    type: 'text',
    text: line,
    x, y,
    vy: -40,
    age: 0,
    life: 2.2,
    color: '#ffe066',
    fontSize: 22,
    bold: true,
  });
}

function updatePopups(dt) {
  for (const p of popups) {
    p.age += dt;
    p.y += p.vy * dt;
    p.vy *= 0.96;
  }
  popups = popups.filter(p => p.age < p.life);
}

function drawPopups() {
  for (const p of popups) {
    const alpha = 1 - (p.age / p.life);
    ctx.globalAlpha = Math.max(0, alpha);
    if (p.type === 'vamos') {
      const w = p.sprite.width * p.scale;
      const h = p.sprite.height * p.scale;
      ctx.drawImage(p.sprite, p.x - w / 2, p.y - h / 2, w, h);
    } else if (p.type === 'text') {
      const fs = p.fontSize || 26;
      ctx.font = `${p.bold ? 'bold ' : ''}${fs}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color || '#fff';
      ctx.fillText(p.text, p.x, p.y);
    }
  }
  ctx.globalAlpha = 1;
}

// ---------- Level flow ----------
function checkLevelComplete(dt) {
  if (gameState !== STATES.PLAYING) return;
  if (balls.length === 0) {
    spawnFriendShout(W / 2, H / 2 - 40);
    currentLevel += 1;
    if (currentLevel >= LEVELS.length) {
      gameState = STATES.WIN;
      currentWinLine = WIN_LINES[Math.floor(Math.random() * WIN_LINES.length)];
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('ainhoa-pang-best', String(bestScore));
      }
    } else {
      gameState = STATES.LEVEL_TRANSITION;
      levelTransitionTimer = 1.8;
    }
  }
}

function updateLevelTransition(dt) {
  levelTransitionTimer -= dt;
  if (levelTransitionTimer <= 0) {
    spawnLevel(currentLevel);
    gameState = STATES.PLAYING;
  }
}

// ---------- Reset ----------
function resetGame() {
  player = createPlayer();
  harpoon = null;
  balls = [];
  popups = [];
  currentLevel = 0;
  score = 0;
  spawnLevel(0);
  gameState = STATES.PLAYING;
}

// ---------- Background ----------
function drawBackground() {
  // Background image, cover-fit
  const img = assets.campo;
  if (img) {
    const ar = img.width / img.height;
    const targetAr = W / H;
    let dw, dh, dx, dy;
    if (ar > targetAr) {
      dh = H; dw = H * ar; dx = (W - dw) / 2; dy = 0;
    } else {
      dw = W; dh = W / ar; dx = 0; dy = (H - dh) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
    // Slight dark overlay for contrast
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = '#1a3d2a';
    ctx.fillRect(0, 0, W, H);
  }
  // Floor band
  ctx.fillStyle = 'rgba(15,30,15,0.55)';
  ctx.fillRect(0, PLAY_FLOOR, W, FLOOR_Y);
  ctx.strokeStyle = 'rgba(255,200,80,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, PLAY_FLOOR);
  ctx.lineTo(W, PLAY_FLOOR);
  ctx.stroke();
}

// ---------- HUD ----------
function drawHUD() {
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';

  // Score
  drawTextWithStroke(`SCORE  ${score}`, 18, 32, '#fff');
  drawTextWithStroke(`BEST   ${bestScore}`, 18, 58, '#ffd866');

  // Lives (right)
  ctx.textAlign = 'right';
  drawTextWithStroke(`VIDAS  ${'♥'.repeat(Math.max(0, player.lives))}`, W - 18, 32, '#ff5252');
  drawTextWithStroke(`NIVEL  ${currentLevel + 1}/${LEVELS.length}`, W - 18, 58, '#fff');
  ctx.textAlign = 'left';
}

function drawTextWithStroke(text, x, y, color, font) {
  if (font) ctx.font = font;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// ---------- Overlay screens ----------
function drawOverlay(title, lines, ctaLine) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';

  // Big Ainhoa sprite as mascot, centered. Cap at 1.9x of player size to avoid blur.
  if (assets.ainhoa) {
    const lw = player.w * 1.9;
    const lh = player.h * 1.9;
    ctx.save();
    ctx.translate(W / 2, H / 2 - 70);
    ctx.drawImage(assets.ainhoa, -lw / 2, -lh / 2, lw, lh);
    ctx.restore();
  }

  // Title
  ctx.font = 'bold 54px system-ui, sans-serif';
  drawCenteredStroke(title, W / 2, H / 2 + 80, '#ffe066', 6);

  // Lines
  ctx.font = 'bold 22px system-ui, sans-serif';
  let ly = H / 2 + 120;
  for (const line of lines) {
    drawCenteredStroke(line, W / 2, ly, '#fff', 4);
    ly += 28;
  }

  // CTA
  if (ctaLine) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    const blink = Math.sin(performance.now() / 300) > 0;
    if (blink) drawCenteredStroke(ctaLine, W / 2, H - 40, '#fff', 4);
  }

  ctx.textAlign = 'left';
}

function drawCenteredStroke(text, x, y, color, lineW) {
  ctx.lineWidth = lineW || 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// ---------- Game loop ----------
function update(dt) {
  if (!assetsLoaded) return;

  // Edge-detect shoot key
  if (keys.shoot && !lastShootKey) fireHarpoon();
  lastShootKey = keys.shoot;

  if (gameState === STATES.PLAYING) {
    updatePlayer(dt);
    updateHarpoon(dt);
    updateBalls(dt);
    checkCollisions();
    checkLevelComplete(dt);
  } else if (gameState === STATES.LEVEL_TRANSITION) {
    updatePlayer(dt);
    updateHarpoon(dt);
    updateBalls(dt);
    updateLevelTransition(dt);
  }
  updatePopups(dt);
}

function render() {
  drawBackground();

  if (!assetsLoaded) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Cargando...', W / 2, H / 2);
    ctx.textAlign = 'left';
    return;
  }

  // Draw entities (always visible during gameplay states)
  for (const b of balls) drawBall(b);
  drawHarpoon();
  drawPlayer();
  drawPopups();
  drawHUD();

  switch (gameState) {
    case STATES.MENU:
      drawOverlay('AINHOA PANG', [
        'Reventa todas las pelotas antes de que te toquen.',
        'Una pelota grande se divide en dos. Y otra vez.',
      ], 'Pulsa ESPACIO o toca pantalla para empezar');
      break;
    case STATES.LEVEL_TRANSITION:
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, H / 2 - 60, W, 120);
      ctx.font = 'bold 56px system-ui, sans-serif';
      ctx.textAlign = 'center';
      drawCenteredStroke(`NIVEL ${currentLevel + 1}`, W / 2, H / 2 + 12, '#ffe066', 6);
      ctx.textAlign = 'left';
      break;
    case STATES.GAME_OVER:
      drawOverlay('GAME OVER', [
        currentGameOverLine,
        `Score: ${score}    Best: ${bestScore}`,
      ], 'Pulsa ESPACIO o toca para reintentar');
      break;
    case STATES.WIN:
      drawOverlay('VICTORIA!', [
        currentWinLine,
        `Score: ${score}    Best: ${bestScore}`,
      ], 'Pulsa ESPACIO o toca para jugar de nuevo');
      break;
  }
}

function loop(ts) {
  if (!lastTs) lastTs = ts;
  let dt = (ts - lastTs) / 1000;
  lastTs = ts;
  if (dt > 0.05) dt = 0.05;       // cap dt to avoid huge jumps after tab switch
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// ---------- Input ----------
function handleAction() {
  // Universal "primary action": start, restart, shoot
  if (gameState === STATES.MENU || gameState === STATES.GAME_OVER || gameState === STATES.WIN) {
    resetGame();
  } else if (gameState === STATES.PLAYING) {
    fireHarpoon();
  }
}

function setupInput() {
  // Keyboard
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'Space') {
      keys.shoot = true;
      e.preventDefault();
      if (gameState !== STATES.PLAYING) handleAction();
    }
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'Space') keys.shoot = false;
  });

  // Touch detection + buttons
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (isTouch) document.body.classList.add('touch');

  const bind = (id, prop, isShoot) => {
    const el = document.getElementById(id);
    const set = (v, ev) => {
      ev && ev.preventDefault();
      keys[prop] = v;
      if (v && isShoot && gameState !== STATES.PLAYING) handleAction();
    };
    el.addEventListener('touchstart', e => set(true, e), { passive: false });
    el.addEventListener('touchend',   e => set(false, e), { passive: false });
    el.addEventListener('touchcancel',e => set(false, e), { passive: false });
    el.addEventListener('mousedown',  e => set(true, e));
    el.addEventListener('mouseup',    e => set(false, e));
    el.addEventListener('mouseleave', e => set(false, e));
  };
  bind('btn-left',  'left',  false);
  bind('btn-right', 'right', false);
  bind('btn-shoot', 'shoot', true);

  // Tap on canvas in menu/game-over/win = restart/start
  canvas.addEventListener('touchstart', e => {
    if (gameState !== STATES.PLAYING) {
      e.preventDefault();
      handleAction();
    }
  }, { passive: false });
  canvas.addEventListener('mousedown', e => {
    if (gameState !== STATES.PLAYING) handleAction();
  });
}

// ---------- Bootstrap ----------
async function init() {
  setupInput();
  try {
    await loadAssets();
    gameState = STATES.MENU;
  } catch (err) {
    console.error('Asset load failed:', err);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Error cargando assets: ' + err.message, 20, 40);
    return;
  }
  requestAnimationFrame(loop);
}

init();
