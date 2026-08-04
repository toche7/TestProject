const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const restartButton = document.getElementById('restartButton');
const musicButton = document.getElementById('musicButton');

const gridSize = 20;
const tileCount = canvas.width / gridSize;

let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = { x: 0, y: 0 };
const obstacleCount = 4;
let obstacles = [];
let score = 0;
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

function resetGame() {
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
  gameOver = false;
  gameOverSoundPlayed = false;
  scoreEl.textContent = '0';
  spawnObstacles();
  spawnFood();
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

function spawnFood() {
  food = {
    x: Math.floor(Math.random() * tileCount),
    y: Math.floor(Math.random() * tileCount),
  };

  while (
    snake.some((segment) => segment.x === food.x && segment.y === food.y) ||
    obstacles.some((obstacle) => obstacle.x === food.x && obstacle.y === food.y)
  ) {
    food = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };
  }
}

function loop() {
  if (gameOver) return;

  direction = nextDirection;
  const head = { ...snake[0] };
  head.x += direction.x;
  head.y += direction.y;

  if (
    head.x < 0 ||
    head.x >= tileCount ||
    head.y < 0 ||
    head.y >= tileCount ||
    snake.some((segment) => segment.x === head.x && segment.y === head.y) ||
    obstacles.some((obstacle) => obstacle.x === head.x && obstacle.y === head.y)
  ) {
    gameOver = true;
    if (!gameOverSoundPlayed) {
      playGameOverSfx();
      gameOverSoundPlayed = true;
    }
    draw();
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 1;
    scoreEl.textContent = score;
    playEatSfx();
    spawnFood();
  } else {
    snake.pop();
  }

  draw();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#78716c';
  obstacles.forEach((obstacle) => {
    ctx.fillRect(obstacle.x * gridSize, obstacle.y * gridSize, gridSize - 1, gridSize - 1);
  });

  ctx.fillStyle = '#ec4899';
  snake.forEach((segment, index) => {
    ctx.fillRect(segment.x * gridSize, segment.y * gridSize, gridSize - 1, gridSize - 1);
    if (index === 0) {
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(segment.x * gridSize, segment.y * gridSize, gridSize - 1, gridSize - 1);
      ctx.fillStyle = '#ec4899';
    }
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
