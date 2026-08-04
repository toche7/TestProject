const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const restartButton = document.getElementById('restartButton');

const gridSize = 20;
const tileCount = canvas.width / gridSize;

let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = { x: 0, y: 0 };
const obstacleCount = 4;
let obstacles = [];
let score = 0;
const maxLives = 3;
let lives = maxLives;
let gameOver = false;
let gameInterval;

function resetGame(resetScore = true) {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };

  if (resetScore) {
    score = 0;
    lives = maxLives;
  }

  gameOver = false;
  scoreEl.textContent = score;
  livesEl.textContent = lives;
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

  if (head.x === food.x && head.y === food.y) {
    score += 1;
    scoreEl.textContent = score;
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

  ctx.fillStyle = '#f59e0b';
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

function handleRestart() {
  resetGame();
}

function changeDirection(event) {
  if (gameOver) return;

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
restartButton.addEventListener('click', handleRestart);

resetGame();
draw();
