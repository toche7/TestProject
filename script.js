const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const restartButton = document.getElementById('restartButton');
const musicButton = document.getElementById('musicButton');

const gridSize = 20;
const tileCount = canvas.width / gridSize;

let audioContext = null;

function getAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
}

function playTone(frequency, duration = 0.1, type = 'sine', volume = 0.1) {
  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.value = volume;

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = { x: 0, y: 0 };
const obstacleCount = 4;
let obstacles = [];
let blinkItem = null;
let nextBlinkSpawnAt = 0;
const blinkEffectDuration = 10000;
const blinkItemRespawnDelay = 5000;
let blinkEffectActive = false;
let blinkEffectEndTime = 0;
let multiplierItem = null;
let nextMultiplierSpawnAt = 0;
const multiplierRespawnDelay = 15000;
let scoreMultiplier = 1;
let multiplierActive = false;
let multiplierEndTime = 0;
let score = 0;
const maxLives = 3;
let lives = maxLives;
let gameOver = false;
let gameInterval;
let gameOverSoundPlayed = false;

let audioContext;
let musicInterval;
let musicStep = 0;
let musicEnabled = true;

const melody = [
  261.63, 329.63, 392.0, 329.63,
  293.66, 349.23, 440.0, 349.23,
];

// test 

function ensureAudioContext() {
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioContext = new AudioCtx();
  }

  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }

  return audioContext;
}

function playTone(frequency, durationMs, type = 'triangle', volume = 0.05, startDelay = 0) {
  const audio = ensureAudioContext();
  if (!audio) return;

  const now = audio.currentTime + startDelay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

  oscillator.connect(gain);
  gain.connect(audio.destination);

  oscillator.start(now);
  oscillator.stop(now + durationMs / 1000 + 0.02);
}

function startMusic() {
  if (!musicEnabled || musicInterval) return;

  playTone(melody[musicStep % melody.length], 180, 'sine', 0.03);
  musicStep += 1;

  musicInterval = setInterval(() => {
    playTone(melody[musicStep % melody.length], 180, 'sine', 0.03);
    musicStep += 1;
  }, 240);
}

function stopMusic() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
}

function playEatSfx() {
  playTone(523.25, 90, 'square', 0.06, 0);
  playTone(659.25, 100, 'square', 0.06, 0.05);
}

function playGameOverSfx() {
  playTone(440.0, 180, 'sawtooth', 0.05, 0);
  playTone(329.63, 220, 'sawtooth', 0.05, 0.12);
  playTone(220.0, 280, 'sawtooth', 0.05, 0.26);
}

function updateMusicButtonLabel() {
  musicButton.textContent = `Music: ${musicEnabled ? 'On' : 'Off'}`;
}

function toggleMusic() {
  musicEnabled = !musicEnabled;
  updateMusicButtonLabel();

  if (musicEnabled) {
    ensureAudioContext();
    startMusic();
  } else {
    stopMusic();
  }
}

function resetGame(resetScore = true) {
  ensureAudioContext();
  startMusic();
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  scoreMultiplier = 1;
  multiplierActive = false;
  multiplierEndTime = 0;
  blinkEffectActive = false;
  blinkEffectEndTime = 0;
  nextBlinkSpawnAt = Date.now();
  nextMultiplierSpawnAt = Date.now();
  blinkItem = null;
  multiplierItem = null;
  gameOver = false;
  gameOverSoundPlayed = false;
  scoreEl.textContent = '0';
  livesEl.textContent = lives;
  spawnObstacles();
  spawnFood();
  spawnBlinkItem();
  spawnMultiplierItem();
  if (gameInterval) clearInterval(gameInterval);
  gameInterval = setInterval(loop, 120);
}

function spawnObstacles() {
  obstacles = [];

  while (obstacles.length < obstacleCount) {
    const obstacle = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };

    const collidesWithSnake = snake.some((segment) => segment.x === obstacle.x && segment.y === obstacle.y);
    const collidesWithObstacle = obstacles.some((item) => item.x === obstacle.x && item.y === obstacle.y);

    if (!collidesWithSnake && !collidesWithObstacle) {
      obstacles.push(obstacle);
    }
  }
}

function getRandomPosition() {
  let position;

  do {
    position = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };
  } while (
    snake.some((segment) => segment.x === position.x && segment.y === position.y) ||
    obstacles.some((obstacle) => obstacle.x === position.x && obstacle.y === position.y) ||
    (food && position.x === food.x && position.y === food.y) ||
    (blinkItem && position.x === blinkItem.x && position.y === blinkItem.y) ||
    (multiplierItem && position.x === multiplierItem.x && position.y === multiplierItem.y)
  );

  return position;
}

function spawnFood() {
  food = getRandomPosition();
}

function spawnBlinkItem() {
  blinkItem = getRandomPosition();
  nextBlinkSpawnAt = Date.now() + blinkItemRespawnDelay;
}

function spawnMultiplierItem() {
  if (multiplierActive) {
    return;
  }

  multiplierItem = getRandomPosition();
  nextMultiplierSpawnAt = Date.now() + multiplierRespawnDelay;
}

function loop() {
  if (gameOver) return;

  direction = nextDirection;
  const head = { ...snake[0] };
  head.x += direction.x;
  head.y += direction.y;

  const hitObstacle = obstacles.some((obstacle) => obstacle.x === head.x && obstacle.y === head.y);

  if (
    head.x < 0 ||
    head.x >= tileCount ||
    head.y < 0 ||
    head.y >= tileCount ||
    snake.some((segment) => segment.x === head.x && segment.y === head.y) ||
    (hitObstacle && !blinkEffectActive)
  ) {
    gameOver = true;
    if (!gameOverSoundPlayed) {
      playGameOverSfx();
      gameOverSoundPlayed = true;
    }
    // draw();
    lives -= 1;
    livesEl.textContent = lives;

    if (lives <= 0) {
      gameOver = true;
      draw();
      return;
    }

    resetGame(false);
    return;
  }

  snake.unshift(head);

  if (blinkItem && head.x === blinkItem.x && head.y === blinkItem.y) {
    score += 1;
    scoreEl.textContent = score;
    playEatSfx();
    blinkEffectActive = true;
    blinkEffectEndTime = Date.now() + blinkEffectDuration;
    blinkItem = null;
    playTone(880, 0.08, 'triangle', 0.12);
  }

  if (multiplierItem && head.x === multiplierItem.x && head.y === multiplierItem.y) {
    multiplierActive = true;
    scoreMultiplier = 2;
    multiplierEndTime = Date.now() + 10000;
    multiplierItem = null;
    playTone(440, 0.18, 'square', 0.14);
  }

  if (head.x === food.x && head.y === food.y) {
    score += scoreMultiplier;
    scoreEl.textContent = score;
    spawnFood();
  } else {
    snake.pop();
  }

  const now = Date.now();

  if (blinkEffectActive && now >= blinkEffectEndTime) {
    blinkEffectActive = false;
  }

  if (!blinkItem && now >= nextBlinkSpawnAt) {
    spawnBlinkItem();
  }

  if (multiplierActive && now >= multiplierEndTime) {
    multiplierActive = false;
    scoreMultiplier = 1;
    nextMultiplierSpawnAt = now + multiplierRespawnDelay;
  }

  if (!multiplierItem && !multiplierActive && now >= nextMultiplierSpawnAt) {
    spawnMultiplierItem();
  }

  draw();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#94a3b8';
  obstacles.forEach((obstacle) => {
    ctx.fillRect(obstacle.x * gridSize, obstacle.y * gridSize, gridSize - 1, gridSize - 1);
  });

  ctx.fillStyle = '#ec4899';
  if (blinkItem) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(blinkItem.x * gridSize, blinkItem.y * gridSize, gridSize - 1, gridSize - 1);
  }

  if (multiplierItem) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(multiplierItem.x * gridSize, multiplierItem.y * gridSize, gridSize - 1, gridSize - 1);
  }

  const blinkAlpha = blinkEffectActive
    ? 0.6 + 0.4 * Math.abs(Math.sin(Date.now() / 100))
    : 1;
  const snakeBodyColor = blinkEffectActive ? `rgba(56, 189, 248, ${blinkAlpha})` : '#10b981';
  const snakeHeadColor = blinkEffectActive ? 'rgba(37, 99, 235, 1)' : '#22c55e';

  ctx.lineWidth = 1;
  snake.forEach((segment, index) => {
    const x = segment.x * gridSize;
    const y = segment.y * gridSize;
    ctx.fillStyle = index === 0 ? snakeHeadColor : snakeBodyColor;
    ctx.fillRect(x, y, gridSize - 1, gridSize - 1);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.strokeRect(x + 0.5, y + 0.5, gridSize - 2, gridSize - 2);
  });

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize - 1, gridSize - 1);

  if (gameOver) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 8);
    ctx.font = '16px Arial';
    ctx.fillText('Press Restart to play again', canvas.width / 2, canvas.height / 2 + 20);
  }
}

function handleRestart() {
  resetGame();
}

function changeDirection(event) {
  if (gameOver) return;

  ensureAudioContext();
  startMusic();

  const keyMap = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
  };

  const newDirection = keyMap[event.key];
  if (!newDirection) return;

  const isOpposite =
    newDirection.x === -direction.x && newDirection.y === -direction.y;

  if (!isOpposite) {
    nextDirection = newDirection;
  }
}

document.addEventListener('keydown', changeDirection);
restartButton.addEventListener('click', resetGame);
musicButton.addEventListener('click', toggleMusic);

updateMusicButtonLabel();
resetGame();
draw();
