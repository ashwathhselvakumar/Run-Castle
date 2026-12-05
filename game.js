const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const CELL = 40;
const COLS = 20;
const ROWS = 12;

let level = 1;
let score = 0;
let lives = 3;
let timeLeft = 60;
let collected = 0;

let player = { x: 1, y: 1 };
let shelters = [];
let obstacles = [];
let storms = [];

let running = false;
let gameStarted = false;
let gameEnded = false;

let lastTimer = 0;
let lastStormMove = 0;
let animationId = null;

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");
const mainButton = document.getElementById("mainButton");
const nextButton = document.getElementById("nextButton");

function createLevel() {
    player = { x: 1, y: 1 };
    collected = 0;
    lives = 3;
    timeLeft = level === 1 ? 60 : 90;

    shelters = level === 1
        ? [{ x: 18, y: 10 }]
        : [
            { x: 17, y: 2 },
            { x: 18, y: 10 }
        ];

    obstacles = [
        { x: 4, y: 1 }, { x: 4, y: 2 },
        { x: 4, y: 3 }, { x: 4, y: 4 },
        { x: 8, y: 6 }, { x: 9, y: 6 },
        { x: 10, y: 6 }, { x: 11, y: 6 },
        { x: 14, y: 2 }, { x: 14, y: 3 },
        { x: 14, y: 4 }, { x: 14, y: 5 },
        { x: 6, y: 9 }, { x: 7, y: 9 }
    ];

    storms = level === 1
        ? [
            { x: 8, y: 2, dx: 1, dy: 0, min: 6, max: 12 }
        ]
        : [
            { x: 7, y: 2, dx: 1, dy: 0, min: 5, max: 12 },
            { x: 15, y: 8, dx: 0, dy: 1, min: 6, max: 10 },
            { x: 3, y: 7, dx: 1, dy: 0, min: 2, max: 9 }
        ];

    updateHUD();
    drawGame();
}

function updateHUD() {
    document.getElementById("lives").textContent =
        "❤️ ".repeat(lives) || "💔";

    document.getElementById("level").textContent = level;
    document.getElementById("score").textContent = score;
    document.getElementById("timer").textContent = timeLeft;

    document.getElementById("shelters").textContent =
        `${collected} / ${shelters.length}`;

    document.getElementById("instructions").textContent =
        level === 1
        ? "Level 1: Reach the glowing safe shelter. Avoid storms and obstacles!"
        : "Level 2: Reach BOTH safe shelters while avoiding multiple moving storms!";
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = "#0b1728";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid
    ctx.strokeStyle = "rgba(100,160,210,0.10)";
    ctx.lineWidth = 1;

    for (let x = 0; x <= canvas.width; x += CELL) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y <= canvas.height; y += CELL) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Obstacles
    obstacles.forEach(obstacle => {
        ctx.fillStyle = "#536477";
        ctx.fillRect(
            obstacle.x * CELL + 3,
            obstacle.y * CELL + 3,
            CELL - 6,
            CELL - 6
        );

        ctx.fillStyle = "#8194a9";
        ctx.fillRect(
            obstacle.x * CELL + 7,
            obstacle.y * CELL + 7,
            CELL - 14,
            CELL - 14
        );
    });

    // Safe shelters
    shelters.forEach((shelter, index) => {
        if (shelter.collected) return;

        ctx.save();

        ctx.shadowColor = "#00ff9d";
        ctx.shadowBlur = 20;

        ctx.fillStyle = "#00b878";
        ctx.beginPath();
        ctx.arc(
            shelter.x * CELL + CELL / 2,
            shelter.y * CELL + CELL / 2,
            15,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.restore();

        ctx.fillStyle = "white";
        ctx.font = "18px Arial";
        ctx.textAlign = "center";
        ctx.fillText(
            "🏠",
            shelter.x * CELL + CELL / 2,
            shelter.y * CELL + 27
        );
    });

    // Storm cells
    storms.forEach(storm => {
        ctx.save();

        ctx.shadowColor = "#ff3d70";
        ctx.shadowBlur = 20;

        ctx.fillStyle = "#9b315b";
        ctx.beginPath();
        ctx.arc(
            storm.x * CELL + 20,
            storm.y * CELL + 20,
            17,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.restore();

        ctx.fillStyle = "#ffffff";
        ctx.font = "22px Arial";
        ctx.textAlign = "center";
        ctx.fillText(
            "⚡",
            storm.x * CELL + 20,
            storm.y * CELL + 28
        );
    });

    // Player
    ctx.save();

    ctx.shadowColor = "#45d9ff";
    ctx.shadowBlur = 20;

    ctx.fillStyle = "#20bfff";
    ctx.beginPath();
    ctx.arc(
        player.x * CELL + 20,
        player.y * CELL + 20,
        15,
        0,
        Math.PI * 2
    );
    ctx.fill();

    ctx.restore();

    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
        "🧍",
        player.x * CELL + 20,
        player.y * CELL + 27
    );
}

// Check obstacle collision
function isObstacle(x, y) {
    return obstacles.some(
        obstacle => obstacle.x === x && obstacle.y === y
    );
}

// Check storm collision
function checkStormCollision() {
    return storms.some(
        storm => storm.x === player.x && storm.y === player.y
    );
}

// Player movement
function movePlayer(dx, dy) {
    if (!running || gameEnded) return;

    const newX = player.x + dx;
    const newY = player.y + dy;

    // Boundary check
    if (
        newX < 0 ||
        newX >= COLS ||
        newY < 0 ||
        newY >= ROWS
    ) return;

    // Obstacle check
    if (isObstacle(newX, newY)) return;

    player.x = newX;
    player.y = newY;

    score += 5;

    // Storm collision
    if (checkStormCollision()) {
        hitStorm();
        return;
    }

    // Shelter collection
    shelters.forEach(shelter => {
        if (
            !shelter.collected &&
            player.x === shelter.x &&
            player.y === shelter.y
        ) {
            shelter.collected = true;
            collected++;
            score += 100;

            updateHUD();

            if (collected === shelters.length) {
                levelComplete();
            }
        }
    });

    updateHUD();
    drawGame();
}

function hitStorm() {
    lives--;

    updateHUD();

    if (lives <= 0) {
        endGame(false, "A storm caught you! You ran out of lives.");
        return;
    }

    // Return player to starting point
    player = { x: 1, y: 1 };

    document.getElementById("instructions").textContent =
        "⚠ Storm collision! You lost one life. Be careful!";

    drawGame();
}

// Move storms automatically
function moveStorms() {
    storms.forEach(storm => {
        let nextX = storm.x + storm.dx;
        let nextY = storm.y + storm.dy;

        if (
            nextX < 1 ||
            nextX >= COLS - 1 ||
            nextY < 1 ||
            nextY >= ROWS - 1 ||
            isObstacle(nextX, nextY)
        ) {
            storm.dx *= -1;
            storm.dy *= -1;

            nextX = storm.x + storm.dx;
            nextY = storm.y + storm.dy;
        }

        if (
            !isObstacle(nextX, nextY) &&
            nextX >= 0 && nextX < COLS &&
            nextY >= 0 && nextY < ROWS
        ) {
            storm.x = nextX;
            storm.y = nextY;
        }
    });

    if (checkStormCollision()) {
        hitStorm();
    }

    drawGame();
}

// Start game
function startGame() {
    if (gameStarted && !gameEnded) return;

    gameStarted = true;
    gameEnded = false;
    running = true;

    overlay.style.display = "none";

    lastTimer = Date.now();
    lastStormMove = Date.now();

    gameLoop();
}

// Main game loop
function gameLoop() {
    if (!running || gameEnded) return;

    const now = Date.now();

    // Countdown timer
    if (now - lastTimer >= 1000) {
        timeLeft--;
        lastTimer = now;
        updateHUD();

        if (timeLeft <= 0) {
            endGame(false, "Time is over! You couldn't reach safety.");
            return;
        }
    }

    // Storm movement
    if (now - lastStormMove >= 700) {
        moveStorms();
        lastStormMove = now;
    }

    drawGame();

    animationId = requestAnimationFrame(gameLoop);
}

// Pause
function pauseGame() {
    if (!running) return;

    running = false;

    if (animationId) {
        cancelAnimationFrame(animationId);
    }

    showOverlay(
        "⏸ GAME PAUSED",
        "Take a break. Resume when you are ready.",
        "RESUME",
        resumeGame
    );
}

// Resume
function resumeGame() {
    if (gameEnded || !gameStarted) return;

    running = true;
    overlay.style.display = "none";

    lastTimer = Date.now();
    lastStormMove = Date.now();

    gameLoop();
}

// Restart
function restartGame() {
    if (animationId) {
        cancelAnimationFrame(animationId);
    }

    score = 0;
    gameStarted = false;
    gameEnded = false;
    running = false;

    createLevel();

    showOverlay(
        "STORM CHASER",
        "Get ready! Reach the safe shelters.",
        "START GAME",
        startGame
    );
}

// Level completed
function levelComplete() {
    running = false;

    if (animationId) {
        cancelAnimationFrame(animationId);
    }

    gameStarted = false;

    if (level === 1) {
//         difficulty = "Hard";
// document.getElementById("difficulty").textContent = difficulty;
        showOverlay(
            "🎉 LEVEL 1 COMPLETED!",
            "Excellent! You reached the safe shelter. Get ready for Level 2!",
            "NEXT LEVEL",
            nextLevel
        );
    } else {
        endGame(true, "Amazing! You survived both levels and reached all shelters!");
    }
}

// Next level
function nextLevel() {
    if (level === 1) {
        level = 2;
        createLevel();

        gameStarted = false;
        gameEnded = false;
        running = false;

        showOverlay(
            "LEVEL 2 - ADVANCED",
            "Two shelters! Multiple storms! Reach both shelters safely.",
            "START LEVEL 2",
            startGame
        );
    }
}

// Game Over / Victory
function endGame(won, message) {
    running = false;
    gameEnded = true;
    gameStarted = false;

    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    if (won) {
    document.getElementById("overlayTitle").textContent =
        "🎉 VICTORY!";

    document.getElementById("overlayMessage").textContent =
        "You survived the storm and reached safety!";
}

    
    showOverlay(
        won ? "🏆 VICTORY!" : "💀 GAME OVER",
        message + " Final Score: " + score,
        "PLAY AGAIN",
        restartGame
    );
}
let highScore = localStorage.getItem("highScore") || 0;

document.getElementById("highScore").textContent = highScore;
if (score > highScore) {
    highScore = score;
    localStorage.setItem("highScore", highScore);
    document.getElementById("highScore").textContent = highScore;
}
// Overlay helper
function showOverlay(title, message, buttonText, action) {
    overlay.style.display = "flex";

    overlayTitle.textContent = title;
    overlayMessage.textContent = message;

    mainButton.textContent = buttonText;
    mainButton.hidden = false;
    mainButton.onclick = action;

    nextButton.hidden = true;
}

function startGame() {
    timeLeft = 60;

    if (level === 2) {
        timeLeft = 45;
    }

    document.getElementById("timer").textContent = timeLeft;
}
// Keyboard controls
document.addEventListener("keydown", function(event) {
    const key = event.key.toLowerCase();

    const controls = [
        "arrowup", "arrowdown",
        "arrowleft", "arrowright",
        "w", "a", "s", "d",
        " "
    ];

    if (controls.includes(key)) {
        event.preventDefault();
    }

    if (key === "arrowup" || key === "w") {
        movePlayer(0, -1);
    }

    if (key === "arrowdown" || key === "s") {
        movePlayer(0, 1);
    }

    if (key === "arrowleft" || key === "a") {
        movePlayer(-1, 0);
    }

    if (key === "arrowright" || key === "d") {
        movePlayer(1, 0);
    }

    if (key === "p" || key === "escape") {
        if (running) pauseGame();
        else if (gameStarted && !gameEnded) resumeGame();
    }

    if (key === "r") {
        restartGame();
    }
});
function showLevelComplete() {
    document.getElementById("levelComplete").style.display = "block";
}
// Initial setup
createLevel();
showVictoryScreen();
function showVictoryScreen() {
    document.getElementById("victoryScreen").style.display = "block";
}
let playerSpeed = 5;

document.getElementById("speed").textContent =
    "Speed: " + playerSpeed;
// updateScore(100);
function updateScore(points) {
    score += points;
    document.getElementById("score").textContent =
        "Score: " + score;
}
// let difficulty = "Hard";
// document.getElementById("difficulty").textContent = difficulty;
// let weather = "Stormy ⛈";
// document.getElementById("weather").textContent = weather;
if (level === 2) {
    document.getElementById("weather").textContent = "Extreme Storm 🌪";
}
setInterval(() => {
    timeLeft--;
    document.getElementById("timer").textContent = "Time: " + timeLeft;

    if (timeLeft <= 0) {
        alert("Game Over!");
    }
}, 1000);
showOverlay(
    "⛈ STORM CHASER",
    "Survive the storms. Find the safe shelters. Good luck!",
    "START GAME",
    startGame
);