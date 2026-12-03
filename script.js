// ================= HERO ROLE TYPEWRITER =================
const roles = [
  '2D & 3D Unity Games',
  'Animated Business Websites',
  'Full-Stack & SQL Systems',
  'Interactive Browser Experiences'
];
const typedEl = document.getElementById('typedRole');
let roleIdx = 0;
let charIdx = 0;
let deleting = false;

function typeLoop() {
  const current = roles[roleIdx];
  if (!deleting) {
    typedEl.textContent = current.slice(0, ++charIdx);
    if (charIdx === current.length) {
      deleting = true;
      setTimeout(typeLoop, 1700);
      return;
    }
  } else {
    typedEl.textContent = current.slice(0, --charIdx);
    if (charIdx === 0) {
      deleting = false;
      roleIdx = (roleIdx + 1) % roles.length;
    }
  }
  setTimeout(typeLoop, deleting ? 45 : 85);
}
if (typedEl) typeLoop();

// ================= SCROLL REVEAL OBSERVER =================
const revealEls = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
revealEls.forEach((el) => observer.observe(el));

// ================= STARLIGHT DEFENDER (HTML5 CANVAS GAME) =================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('scoreVal');
const waveEl = document.getElementById('waveVal');
const comboEl = document.getElementById('comboVal');
const bestEl = document.getElementById('bestVal');
const hullFill = document.getElementById('hullFill');
const overlay = document.getElementById('gameOverlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayDesc = document.getElementById('overlayDesc');
const startBtn = document.getElementById('startBtn');

// Lightweight Web Audio API synthesizer for laser, explosion, and pickup sound effects
let audioCtx = null;
function playTone(freq, type, duration, vol = 0.07) {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + duration);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

// Persistent high score stored locally in the visitor's browser
let bestScore = Number(localStorage.getItem('liezelStarlightBest') || 0);
if (bestEl) bestEl.textContent = bestScore;

let gameRunning = false;
let score = 0;
let wave = 1;
let combo = 1;
let comboTimer = 0;
let screenShake = 0;

// Parallax background starfield
const stars = Array.from({ length: 80 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height,
  size: Math.random() * 2.2 + 0.5,
  speed: Math.random() * 1.6 + 0.5
}));

// Player spacecraft state
const player = {
  x: canvas.width / 2,
  y: canvas.height - 70,
  w: 42,
  h: 46,
  speed: 5.5,
  hp: 100,
  maxHp: 100,
  fireCooldown: 0,
  tripleTimer: 0,
  shield: false
};

let bullets = [];
let enemyBullets = [];
let enemies = [];
let particles = [];
let powerUps = [];
let keys = {};
let isTouching = false;

// Keyboard input listeners (prevents page scrolling while playing)
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (gameRunning && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => (keys[e.code] = false));

// Touch controls for mobile and tablet play
function movePlayerToTouch(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  player.x = Math.max(26, Math.min(canvas.width - 26, (clientX - rect.left) * scaleX));
  player.y = Math.max(60, Math.min(canvas.height - 30, (clientY - rect.top) * scaleY - 35));
}

canvas.addEventListener('touchstart', (e) => {
  isTouching = true;
  movePlayerToTouch(e.touches[0].clientX, e.touches[0].clientY);
});
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (isTouching) movePlayerToTouch(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });
canvas.addEventListener('touchend', () => (isTouching = false));

// Spawn standard enemy formations or a boss ship every 3rd wave
function spawnWave(waveNum) {
  enemies = [];
  if (waveNum % 3 === 0) {
    const bossTier = Math.floor(waveNum / 3);
    enemies.push({
      x: canvas.width / 2,
      y: 105,
      w: 140,
      h: 76,
      hp: 24 + waveNum * 8,
      maxHp: 24 + waveNum * 8,
      vx: 1.7,
      type: 'boss',
      bossTier: bossTier,
      shootTimer: 65
    });
  } else {
    const count = Math.min(14, 5 + waveNum * 2);
    for (let i = 0; i < count; i++) {
      const isFast = waveNum >= 2 && i % 3 === 0;
      enemies.push({
        x: 70 + ((i * 115) % (canvas.width - 140)),
        y: -40 - Math.floor(i / 5) * 68,
        w: isFast ? 34 : 40,
        h: isFast ? 34 : 38,
        hp: isFast ? 1 : 2 + Math.floor(waveNum / 3),
        maxHp: isFast ? 1 : 2 + Math.floor(waveNum / 3),
        vx: (isFast ? 2.1 : 1.15) * (i % 2 === 0 ? 1 : -1),
        vy: isFast ? 1.05 : 0.6 + waveNum * 0.05,
        type: isFast ? 'interceptor' : 'drone',
        shootTimer: 95 + Math.random() * 90
      });
    }
  }
}

// Spawn radial explosion particles on impact or destruction
function createExplosion(x, y, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4.2 + 1;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 28 + Math.random() * 14,
      color,
      size: Math.random() * 3.5 + 1.5
    });
  }
}

// Fire single or triple spread player lasers
function fireLaser() {
  playTone(580, 'sawtooth', 0.11, 0.05);
  bullets.push({ x: player.x, y: player.y - 24, vx: 0, vy: -9.5 });
  if (player.tripleTimer > 0) {
    bullets.push({ x: player.x - 14, y: player.y - 16, vx: -1.6, vy: -9.0 });
    bullets.push({ x: player.x + 14, y: player.y - 16, vx: 1.6, vy: -9.0 });
  }
}

// Sync HUD counters and hull health bar
function updateHUD() {
  scoreEl.textContent = score;
  waveEl.textContent = wave;
  comboEl.textContent = 'x' + combo;
  const pct = Math.max(0, (player.hp / player.maxHp) * 100);
  hullFill.style.width = pct + '%';
  hullFill.style.background =
    pct > 50 ? 'linear-gradient(90deg, #10b981, #38bdf8)' :
    pct > 25 ? '#fbbf24' : '#f43f5e';
}

// Apply hull damage or absorb hit with active energy shield
function damagePlayer(amount) {
  if (player.shield) {
    player.shield = false;
    playTone(260, 'triangle', 0.25, 0.1);
    createExplosion(player.x, player.y, '#38bdf8', 24);
    return;
  }
  player.hp -= amount;
  combo = 1;
  screenShake = 10;
  playTone(130, 'sawtooth', 0.28, 0.12);
  createExplosion(player.x, player.y, '#f43f5e', 20);
  updateHUD();

  if (player.hp <= 0) {
    gameRunning = false;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('liezelStarlightBest', bestScore);
      bestEl.textContent = bestScore;
    }
    overlayTitle.innerHTML = 'MISSION <span>FAILED</span>';
    overlayDesc.innerHTML = 'You reached <strong>Wave ' + wave + '</strong> with a score of <strong>' + score + '</strong>!';
    startBtn.innerHTML = '<span>PLAY AGAIN</span>';
    overlay.classList.add('active');
  }
}
// Reset game state and launch wave 1
function startGame() {
  score = 0;
  wave = 1;
  combo = 1;
  player.x = canvas.width / 2;
  player.y = canvas.height - 70;
  player.hp = 100;
  player.tripleTimer = 0;
  player.shield = false;
  bullets = [];
  enemyBullets = [];
  particles = [];
  powerUps = [];
  updateHUD();
  spawnWave(wave);
  overlay.classList.remove('active');
  gameRunning = true;
}

if (startBtn) {
  startBtn.addEventListener('click', startGame);
}

// Fixed-timestep game logic update
function update() {
  stars.forEach((s) => {
    s.y += s.speed;
    if (s.y > canvas.height) {
      s.y = 0;
      s.x = Math.random() * canvas.width;
    }
  });

  if (!gameRunning) return;

  if (screenShake > 0) screenShake--;
  if (player.tripleTimer > 0) player.tripleTimer--;
  if (comboTimer > 0) {
    comboTimer--;
    if (comboTimer === 0) {
      combo = 1;
      updateHUD();
    }
  }

  // Player movement
  if (keys['ArrowLeft'] || keys['KeyA']) player.x -= player.speed;
  if (keys['ArrowRight'] || keys['KeyD']) player.x += player.speed;
  if (keys['ArrowUp'] || keys['KeyW']) player.y -= player.speed;
  if (keys['ArrowDown'] || keys['KeyS']) player.y += player.speed;
  player.x = Math.max(26, Math.min(canvas.width - 26, player.x));
  player.y = Math.max(60, Math.min(canvas.height - 30, player.y));

  // Player weapon cooldown
  if (player.fireCooldown > 0) player.fireCooldown--;
  if ((keys['Space'] || isTouching) && player.fireCooldown === 0) {
    fireLaser();
    player.fireCooldown = 12;
  }

  // Update player lasers
  bullets.forEach((b) => { b.x += b.vx; b.y += b.vy; });
  bullets = bullets.filter((b) => b.y > -20);

  // Update enemy projectiles and check player collision
  enemyBullets.forEach((eb) => {
    eb.x += eb.vx;
    eb.y += eb.vy;
    if (Math.hypot(eb.x - player.x, eb.y - player.y) < 22) {
      eb.hit = true;
      damagePlayer(15);
    }
  });
  enemyBullets = enemyBullets.filter((eb) => !eb.hit && eb.y < canvas.height + 20);

  // Update enemy AI, firing, and collision detection
  enemies.forEach((en) => {
    if (en.type === 'boss') {
      en.x += en.vx;
      if (en.x < 95 || en.x > canvas.width - 95) en.vx *= -1;
      en.shootTimer--;
      if (en.shootTimer <= 0) {
        [-1.7, 0, 1.7].forEach((vx) => enemyBullets.push({ x: en.x, y: en.y + 30, vx, vy: 3.2 }));
        en.shootTimer = 70;
      }
    } else {
      en.x += en.vx;
      en.y += en.vy;
      if (en.x < 30 || en.x > canvas.width - 30) en.vx *= -1;
      en.shootTimer--;
      if (en.shootTimer <= 0 && en.y > 20) {
        enemyBullets.push({ x: en.x, y: en.y + 18, vx: 0, vy: 3.0 });
        en.shootTimer = 135 + Math.random() * 90;
      }
      if (en.y > canvas.height + 30) {
        en.y = -30;
        en.x = Math.random() * (canvas.width - 80) + 40;
      }
    }

    if (Math.abs(en.x - player.x) < (en.w + player.w) * 0.42 &&
        Math.abs(en.y - player.y) < (en.h + player.h) * 0.42) {
      if (en.type !== 'boss') en.hp = 0;
      damagePlayer(25);
    }

    bullets.forEach((b) => {
      if (!b.hit && Math.abs(b.x - en.x) < en.w * 0.52 && Math.abs(b.y - en.y) < en.h * 0.52) {
        b.hit = true;
        en.hp--;
        createExplosion(b.x, b.y, '#38bdf8', 5);
        if (en.hp <= 0) {
          playTone(190, 'square', 0.22, 0.09);
          createExplosion(en.x, en.y, en.type === 'boss' ? '#fbbf24' : '#f43f5e', en.type === 'boss' ? 50 : 20);
          score += (en.type === 'boss' ? 500 : 100) * combo;
          combo = Math.min(8, combo + 1);
          comboTimer = 170;
          updateHUD();

          if (Math.random() < 0.22 || en.type === 'boss') {
            const kind = Math.random() < 0.5 ? 'triple' : 'shield';
            powerUps.push({ x: en.x, y: en.y, kind, vy: 1.8 });
          }
        }
      }
    });
  });

  bullets = bullets.filter((b) => !b.hit);
  enemies = enemies.filter((en) => en.hp > 0);

  if (enemies.length === 0) {
    wave++;
    updateHUD();
    spawnWave(wave);
  }

  // Update power-up orbs
  powerUps.forEach((p) => {
    p.y += p.vy;
    if (Math.hypot(p.x - player.x, p.y - player.y) < 32) {
      p.collected = true;
      playTone(760, 'sine', 0.22, 0.09);
      if (p.kind === 'triple') player.tripleTimer = 540;
      if (p.kind === 'shield') {
        player.shield = true;
        player.hp = Math.min(player.maxHp, player.hp + 20);
        updateHUD();
      }
    }
  });
  powerUps = powerUps.filter((p) => !p.collected && p.y < canvas.height + 30);

  // Update explosion particles
  particles.forEach((pt) => { pt.x += pt.vx; pt.y += pt.vy; pt.life--; });
  particles = particles.filter((pt) => pt.life > 0);
}

// Render player ship with animated thruster and optional shield ring
function drawShip(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = Math.random() > 0.5 ? '#fbbf24' : '#f43f5e';
  ctx.beginPath();
  ctx.moveTo(-8, 18);
  ctx.lineTo(0, 30 + Math.random() * 10);
  ctx.lineTo(8, 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(22, 18);
  ctx.lineTo(0, 10);
  ctx.lineTo(-22, 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.ellipse(0, -3, 5, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (player.shield) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// Render full game frame
function draw() {
  ctx.save();
  if (screenShake > 0) {
    ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
  }
  ctx.fillStyle = '#03050c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ffffff';
  stars.forEach((s) => {
    ctx.globalAlpha = s.speed / 2.2;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  });
  ctx.globalAlpha = 1;

  bullets.forEach((b) => {
    ctx.fillStyle = player.tripleTimer > 0 ? '#fbbf24' : '#38bdf8';
    ctx.fillRect(b.x - 2.5, b.y - 10, 5, 16);
  });

  enemyBullets.forEach((eb) => {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Render enemies and rotating boss ship classes
  enemies.forEach((en) => {
    ctx.save();
    ctx.translate(en.x, en.y);
    if (en.type === 'boss') {
      const variant = ((en.bossTier || 1) - 1) % 3;
      const pulse = 0.75 + Math.sin(Date.now() * 0.008) * 0.25;

      // Upper thruster flames
      ctx.fillStyle = variant === 1 ? '#38bdf8' : '#fbbf24';
      [-32, 32].forEach((tx) => {
        ctx.beginPath();
        ctx.moveTo(tx - 8, -22);
        ctx.lineTo(tx, -34 - Math.random() * 8);
        ctx.lineTo(tx + 8, -22);
        ctx.closePath();
        ctx.fill();
      });

      if (variant === 0) {
        // Boss Class 1 (Wave 3): Crimson Swept-Wing Dreadnought
        ctx.fillStyle = '#881337';
        ctx.beginPath();
        ctx.moveTo(-78, -10);
        ctx.lineTo(-42, -26);
        ctx.lineTo(42, -26);
        ctx.lineTo(78, -10);
        ctx.lineTo(62, 24);
        ctx.lineTo(-62, 24);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.moveTo(-48, -22);
        ctx.lineTo(48, -22);
        ctx.lineTo(34, 34);
        ctx.lineTo(0, 42);
        ctx.lineTo(-34, 34);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-66, 6, 8, 22);
        ctx.fillRect(58, 6, 8, 22);

        ctx.fillStyle = 'rgba(251, 191, 36, ' + pulse + ')';
        ctx.beginPath();
        ctx.arc(0, 8, 12, 0, Math.PI * 2);
        ctx.fill();
      } else if (variant === 1) {
        // Boss Class 2 (Wave 6): Cyber Violet Trident Mothership
        ctx.fillStyle = '#581c87';
        ctx.beginPath();
        ctx.moveTo(-82, -16);
        ctx.lineTo(82, -16);
        ctx.lineTo(68, 20);
        ctx.lineTo(-68, 20);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#9333ea';
        ctx.beginPath();
        ctx.moveTo(-64, 14);
        ctx.lineTo(-50, 40);
        ctx.lineTo(-36, 14);
        ctx.moveTo(-16, 16);
        ctx.lineTo(0, 46);
        ctx.lineTo(16, 16);
        ctx.moveTo(36, 14);
        ctx.lineTo(50, 40);
        ctx.lineTo(64, 14);
        ctx.fill();

        ctx.fillStyle = 'rgba(56, 189, 248, ' + pulse + ')';
        ctx.beginPath();
        ctx.ellipse(0, 2, 18, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-72, -4, 10, 18);
        ctx.fillRect(62, -4, 10, 18);
      } else {
        // Boss Class 3 (Wave 9+): Obsidian & Gold Command Cruiser
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-84, -6);
        ctx.lineTo(-46, -28);
        ctx.lineTo(46, -28);
        ctx.lineTo(84, -6);
        ctx.lineTo(54, 34);
        ctx.lineTo(0, 44);
        ctx.lineTo(-54, 34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(244, 63, 94, ' + pulse + ')';
        ctx.beginPath();
        ctx.arc(-22, 8, 9, 0, Math.PI * 2);
        ctx.arc(22, 8, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-8, -12, 16, 30);
      }

      // Boss health bar
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(-60, -48, 120, 7);
      ctx.fillStyle = variant === 1 ? '#38bdf8' : '#fbbf24';
      ctx.fillRect(-60, -48, 120 * (en.hp / en.maxHp), 7);
    } else {
      ctx.fillStyle = en.type === 'interceptor' ? '#a855f7' : '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.lineTo(20, -14);
      ctx.lineTo(0, -6);
      ctx.lineTo(-20, -14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });

   powerUps.forEach((p) => {
    ctx.fillStyle = p.kind === 'triple' ? '#fbbf24' : '#10b981';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#060913';
    ctx.font = 'bold 12px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.kind === 'triple' ? '3X' : 'S', p.x, p.y + 4);
  });

  particles.forEach((pt) => {
    ctx.globalAlpha = pt.life / 40;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  });
  ctx.globalAlpha = 1;

  if (gameRunning) drawShip(player.x, player.y);
  ctx.restore();
}

// 60 FPS frame-locked animation loop for consistent speed across all refresh rates
let lastFrameTime = 0;
const FRAME_INTERVAL = 1000 / 60;

function loop(timestamp = 0) {
  if (timestamp - lastFrameTime >= FRAME_INTERVAL) {
    lastFrameTime = timestamp - ((timestamp - lastFrameTime) % FRAME_INTERVAL);
    update();
    draw();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

