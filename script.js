const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const enemyCountEl = document.getElementById('enemyCount');
const overlay = document.getElementById('overlay');
const resultTitle = document.getElementById('resultTitle');
const resultText = document.getElementById('resultText');
const restartBtn = document.getElementById('restartBtn');
const playAgainBtn = document.getElementById('playAgainBtn');

const keys = new Set();
const player = { x: 440, y: 520, w: 28, h: 28, speed: 3.2, dir: 'up', cooldown: 0, alive: true };
let bullets = [];
let enemies = [];
let gameState = 'playing';

function spawnEnemies() {
  enemies = [
    { x: 120, y: 90, w: 28, h: 28, dir: 'down', speed: 1.4, cooldown: 40, hp: 1 },
    { x: 430, y: 100, w: 28, h: 28, dir: 'down', speed: 1.6, cooldown: 80, hp: 1 },
    { x: 760, y: 120, w: 28, h: 28, dir: 'down', speed: 1.5, cooldown: 20, hp: 1 }
  ];
}

function resetGame() {
  player.x = 436;
  player.y = 520;
  player.dir = 'up';
  player.cooldown = 0;
  player.alive = true;
  bullets = [];
  gameState = 'playing';
  overlay.classList.add('hidden');
  spawnEnemies();
  updateEnemyCounter();
}

function updateEnemyCounter() {
  enemyCountEl.textContent = `敌人：${enemies.length}`;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function moveTank(tank, dx, dy) {
  tank.x = clamp(tank.x + dx, 10, canvas.width - tank.w - 10);
  tank.y = clamp(tank.y + dy, 10, canvas.height - tank.h - 10);
}

function shoot(owner, isPlayer) {
  const speed = 6;
  const offset = 8;
  const bullet = { x: owner.x + owner.w / 2 - 3, y: owner.y + owner.h / 2 - 3, w: 6, h: 6, vx: 0, vy: 0, owner: isPlayer ? 'player' : 'enemy' };

  if (owner.dir === 'up') bullet.vy = -speed, bullet.y -= offset;
  if (owner.dir === 'down') bullet.vy = speed, bullet.y += offset;
  if (owner.dir === 'left') bullet.vx = -speed, bullet.x -= offset;
  if (owner.dir === 'right') bullet.vx = speed, bullet.x += offset;

  bullets.push(bullet);
}

function handlePlayerInput() {
  if (!player.alive) return;
  let dx = 0;
  let dy = 0;

  if (keys.has('ArrowUp') || keys.has('w')) { dy -= player.speed; player.dir = 'up'; }
  if (keys.has('ArrowDown') || keys.has('s')) { dy += player.speed; player.dir = 'down'; }
  if (keys.has('ArrowLeft') || keys.has('a')) { dx -= player.speed; player.dir = 'left'; }
  if (keys.has('ArrowRight') || keys.has('d')) { dx += player.speed; player.dir = 'right'; }

  if (dx && dy) {
    dx *= 0.7071;
    dy *= 0.7071;
  }

  moveTank(player, dx, dy);

  if ((keys.has(' ') || keys.has('Spacebar')) && player.cooldown <= 0) {
    shoot(player, true);
    player.cooldown = 18;
  }
}

function updateEnemies() {
  enemies.forEach((enemy, index) => {
    if (enemy.cooldown > 0) enemy.cooldown -= 1;
    const target = player;
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (absX > absY) {
      enemy.dir = dx > 0 ? 'right' : 'left';
      moveTank(enemy, dx > 0 ? enemy.speed : -enemy.speed, 0);
    } else {
      enemy.dir = dy > 0 ? 'down' : 'up';
      moveTank(enemy, 0, dy > 0 ? enemy.speed : -enemy.speed);
    }

    if (Math.random() < 0.01 && enemy.cooldown <= 0) {
      shoot(enemy, false);
      enemy.cooldown = 75;
    }

    if (rectsOverlap(enemy, player)) {
      endGame(false);
    }
  });
}

function updateBullets() {
  bullets = bullets.filter((bullet) => {
    bullet.x += bullet.vx;
    bullet.y += bullet.vy;

    if (bullet.x < -10 || bullet.x > canvas.width + 10 || bullet.y < -10 || bullet.y > canvas.height + 10) {
      return false;
    }

    if (bullet.owner === 'player') {
      const hitIndex = enemies.findIndex((enemy) => rectsOverlap(bullet, enemy));
      if (hitIndex !== -1) {
        enemies.splice(hitIndex, 1);
        updateEnemyCounter();
        return false;
      }
    } else if (player.alive && rectsOverlap(bullet, player)) {
      endGame(false);
      return false;
    }

    return true;
  });
}

function endGame(win) {
  if (gameState !== 'playing') return;
  gameState = 'ended';
  player.alive = false;
  resultTitle.textContent = win ? '胜利' : '失败';
  resultText.textContent = win ? '你消灭了所有敌方坦克。' : '你的坦克被击中了。';
  overlay.classList.remove('hidden');
}

function drawTank(tank, color, turretColor) {
  ctx.fillStyle = color;
  ctx.fillRect(tank.x, tank.y, tank.w, tank.h);
  ctx.fillStyle = turretColor;
  const centerX = tank.x + tank.w / 2;
  const centerY = tank.y + tank.h / 2;
  ctx.fillRect(centerX - 4, centerY - 4, 8, 8);
  ctx.fillRect(centerX - 2, centerY - 12, 4, 16);
}

function drawBullet(bullet) {
  ctx.fillStyle = bullet.owner === 'player' ? '#ffe45e' : '#ff7a7a';
  ctx.fillRect(bullet.x, bullet.y, bullet.w, bullet.h);
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let x = 0; x < canvas.width; x += 40) {
    for (let y = 0; y < canvas.height; y += 40) {
      ctx.fillStyle = (x + y) % 80 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.02)';
      ctx.fillRect(x, y, 40, 40);
    }
  }

  bullets.forEach(drawBullet);
  if (player.alive) drawTank(player, '#6bd66b', '#214e21');
  enemies.forEach((enemy) => drawTank(enemy, '#d95d5d', '#5a1818'));
}

function loop() {
  if (gameState === 'playing') {
    if (player.cooldown > 0) player.cooldown -= 1;
    handlePlayerInput();
    updateEnemies();
    updateBullets();
    if (enemies.length === 0) endGame(true);
  }
  render();
  requestAnimationFrame(loop);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Spacebar'].includes(e.key)) e.preventDefault();
  keys.add(e.key.toLowerCase());
  if (e.key === ' ') keys.add(' ');
  if (e.key === 'Enter' && gameState !== 'playing') resetGame();
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
  if (e.key === ' ') keys.delete(' ');
});

restartBtn.addEventListener('click', resetGame);
playAgainBtn.addEventListener('click', resetGame);

resetGame();
loop();
