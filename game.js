
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startBtn = document.getElementById("startBtn");

const levelDisplay = document.getElementById("level");
const scoreDisplay = document.getElementById("score");
const timerDisplay = document.getElementById("timer");

const W = canvas.width;
const H = canvas.height;

let gameState = "menu";
let level = 1;
let score = 0;
let timeLeft = 60;
let lastTime = 0;
let lightning = 0;
let animationId = null;

const keys = {};
const rain = [];
const particles = [];

const player = {
    x: 65,
    y: 250,
    r: 13,
    speed: 230
};

let shelters = [];
let obstacles = [];
let storms = [];

function random(min, max) {
    return Math.random() * (max - min) + min;
}

function distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
}

function createRain() {
    rain.length = 0;

    for (let i = 0; i < 160; i++) {
        rain.push({
            x: random(0, W),
            y: random(0, H),
            speed: random(300, 650),
            length: random(5, 14)
        });
    }
}

function resetPlayer() {
    player.x = 65;
    player.y = 250;
}

function setupLevel(n) {
    level = n;
    resetPlayer();

    if (n === 1) {
        timeLeft = 60;

        shelters = [
            { x: 820, y: 250, r: 30, reached: false }
        ];

        obstacles = [
            { x: 190, y: 0, w: 30, h: 190 },
            { x: 190, y: 270, w: 30, h: 250 },
            { x: 350, y: 130, w: 30, h: 270 },
            { x: 500, y: 0, w: 30, h: 200 },
            { x: 500, y: 280, w: 30, h: 240 },
            { x: 670, y: 140, w: 30, h: 250 }
        ];

        storms = [
            {
                x: 420, y: 70,
                vx: 0, vy: 140,
                r: 27,
                minX: 260, maxX: 610,
                minY: 50, maxY: 460
            }
        ];

    } else {
        timeLeft = 75;

        shelters = [
            { x: 820, y: 100, r: 28, reached: false },
            { x: 820, y: 420, r: 28, reached: false }
        ];

        obstacles = [
            { x: 160, y: 0, w: 28, h: 160 },
            { x: 160, y: 230, w: 28, h: 290 },
            { x: 300, y: 110, w: 28, h: 280 },
            { x: 430, y: 0, w: 28, h: 170 },
            { x: 430, y: 240, w: 28, h: 280 },
            { x: 570, y: 120, w: 28, h: 280 },
            { x: 700, y: 0, w: 28, h: 170 },
            { x: 700, y: 350, w: 28, h: 170 }
        ];

        storms = [
            {
                x: 250, y: 65,
                vx: 160, vy: 0,
                r: 27,
                minX: 200, maxX: 390,
                minY: 40, maxY: 480
            },
            {
                x: 520, y: 450,
                vx: 0, vy: -190,
                r: 29,
                minX: 480, maxX: 680,
                minY: 50, maxY: 480
            },
            {
                x: 730, y: 250,
                vx: 0, vy: 180,
                r: 23,
                minX: 620, maxX: 780,
                minY: 80, maxY: 450
            }
        ];
    }

    levelDisplay.textContent = level;
    timerDisplay.textContent = timeLeft;
    scoreDisplay.textContent = score;
}

function startGame() {
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    score = 0;
    setupLevel(1);

    gameState = "playing";
    overlay.classList.add("hidden");

    lastTime = performance.now();
    animationId = requestAnimationFrame(gameLoop);
}

function startLevelTwo() {
    setupLevel(2);
    gameState = "playing";
    overlay.classList.add("hidden");

    lastTime = performance.now();
    animationId = requestAnimationFrame(gameLoop);
}

function showOverlay(title, message, buttonText, callback) {
    gameState = "finished";

    overlayTitle.textContent = title;
    overlayText.innerHTML = message;
    startBtn.textContent = buttonText;
    startBtn.onclick = callback;

    overlay.classList.remove("hidden");
}

function winLevel() {
    score += Math.ceil(timeLeft * 10);
    scoreDisplay.textContent = score;

    if (level === 1) {
        showOverlay(
            "LEVEL 1 COMPLETE!",
            "Excellent survival! You reached the first shelter.<br><br>Level 2 has two shelters and faster storms.",
            "PLAY LEVEL 2",
            startLevelTwo
        );
    } else {
        showOverlay(
            "YOU SURVIVED!",
            "Congratulations! You survived both levels!<br><br>Final Score: " + score,
            "PLAY AGAIN",
            startGame
        );
    }
}

function loseGame(reason) {
    showOverlay(
        "GAME OVER!",
        reason + "<br><br>Final Score: " + score,
        "TRY AGAIN",
        startGame
    );
}

function circleRectCollision(cx, cy, radius, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));

    return distance(cx, cy, closestX, closestY) < radius;
}

function update(dt) {
    if (gameState !== "playing") return;

    timeLeft -= dt;

    if (timeLeft <= 0) {
        timeLeft = 0;
        timerDisplay.textContent = 0;
        loseGame("Time is over!");
        return;
    }

    timerDisplay.textContent = Math.ceil(timeLeft);

    let dx = 0;
    let dy = 0;

    if (keys.ArrowUp || keys.w || keys.W) dy--;
    if (keys.ArrowDown || keys.s || keys.S) dy++;
    if (keys.ArrowLeft || keys.a || keys.A) dx--;
    if (keys.ArrowRight || keys.d || keys.D) dx++;

    if (dx && dy) {
        dx *= 0.7071;
        dy *= 0.7071;
    }

    const oldX = player.x;
    const oldY = player.y;

    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;

    player.x = Math.max(player.r, Math.min(W - player.r, player.x));
    player.y = Math.max(player.r, Math.min(H - player.r, player.y));

    for (const obstacle of obstacles) {
        if (circleRectCollision(player.x, player.y, player.r, obstacle)) {
            player.x = oldX;
            player.y = oldY;
            break;
        }
    }

    // Moving storm hazards
    for (const storm of storms) {
        storm.x += storm.vx * dt;
        storm.y += storm.vy * dt;

        if (storm.x < storm.minX || storm.x > storm.maxX) {
            storm.vx *= -1;
        }

        if (storm.y < storm.minY || storm.y > storm.maxY) {
            storm.vy *= -1;
        }

        if (distance(player.x, player.y, storm.x, storm.y) <
            player.r + storm.r - 3) {
            loseGame("You were caught by a storm cell!");
            return;
        }
    }

    // Shelter collision
    for (const shelter of shelters) {
        if (!shelter.reached &&
            distance(player.x, player.y, shelter.x, shelter.y) <
            player.r + shelter.r) {

            shelter.reached = true;
            score += 100;
            scoreDisplay.textContent = score;

            for (let i = 0; i < 25; i++) {
                particles.push({
                    x: shelter.x,
                    y: shelter.y,
                    vx: random(-120, 120),
                    vy: random(-120, 120),
                    life: 1,
                    color: "#52ffab"
                });
            }
        }
    }

    if (shelters.every(s => s.reached)) {
        winLevel();
        return;
    }

    // Rain movement
    for (const drop of rain) {
        drop.x -= 130 * dt;
        drop.y += drop.speed * dt;

        if (drop.y > H) {
            drop.y = -15;
            drop.x = random(0, W);
        }

        if (drop.x < 0) drop.x = W;
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }

    if (Math.random() < 0.002) {
        lightning = 0.2;
    }

    lightning = Math.max(0, lightning - dt);
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, W, H);
    gradient.addColorStop(0, "#102b40");
    gradient.addColorStop(1, "#071524");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#28425744";

    for (let x = 0; x < W; x += 45) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
    }

    for (let y = 0; y < H; y += 45) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
    }

    ctx.strokeStyle = "#81c9ff55";

    for (const drop of rain) {
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 5, drop.y + drop.length);
        ctx.stroke();
    }

    if (lightning > 0) {
        ctx.fillStyle = `rgba(180,220,255,${lightning * 0.5})`;
        ctx.fillRect(0, 0, W, H);
    }
}

function drawObstacles() {
    for (const o of obstacles) {
        ctx.fillStyle = "#42576a";
        ctx.fillRect(o.x, o.y, o.w, o.h);

        ctx.strokeStyle = "#7892a8";
        ctx.lineWidth = 2;
        ctx.strokeRect(o.x, o.y, o.w, o.h);

        ctx.fillStyle = "#283b4b";
        ctx.fillRect(o.x + 5, o.y, 4, o.h);
    }
}

function drawShelters() {
    for (const s of shelters) {
        ctx.save();

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r + 10, 0, Math.PI * 2);
        ctx.fillStyle = "#00ff9d22";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);

        ctx.fillStyle = s.reached ? "#00b879" : "#126e60";
        ctx.fill();

        ctx.strokeStyle = "#4dffb4";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "white";
        ctx.font = "bold 18px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(s.reached ? "✓" : "🏠", s.x, s.y);

        ctx.restore();
    }
}

function drawStorms() {
    for (const s of storms) {
        ctx.save();

        const glow = ctx.createRadialGradient(
            s.x, s.y, 5, s.x, s.y, s.r + 25
        );

        glow.addColorStop(0, "#ff3030bb");
        glow.addColorStop(1, "#ff202000");

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r + 25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#8d2635";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#ff5c65";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#ffb2b2";
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⚡", s.x, s.y);

        ctx.restore();
    }
}

function drawPlayer() {
    ctx.save();

    ctx.shadowColor = "#43ddff";
    ctx.shadowBlur = 20;

    ctx.fillStyle = "#31cfff";
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#082438";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", player.x, player.y);

    ctx.restore();
}

function drawParticles() {
    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalAlpha = 1;
}

function drawLabels() {
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";

    for (const shelter of shelters) {
        ctx.fillStyle = "#8cffe0";
        ctx.fillText("SAFE ZONE", shelter.x, shelter.y - 43);
    }

    for (const storm of storms) {
        ctx.fillStyle = "#ff8888";
        ctx.fillText("STORM HAZARD", storm.x, storm.y - 43);
    }
}

function draw() {
    drawBackground();
    drawObstacles();
    drawShelters();
    drawStorms();
    drawPlayer();
    drawParticles();
    drawLabels();
}

function gameLoop(timestamp) {
    if (gameState !== "playing") {
        animationId = null;
        return;
    }

    const dt = Math.min((timestamp - lastTime) / 1000, 0.035);
    lastTime = timestamp;

    update(dt);
    draw();

    if (gameState === "playing") {
        animationId = requestAnimationFrame(gameLoop);
    } else {
        animationId = null;
    }
}

// Keyboard controls
window.addEventListener("keydown", e => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
    }

    keys[e.key] = true;
});

window.addEventListener("keyup", e => {
    keys[e.key] = false;
});

// Mobile touch controls
document.querySelectorAll(".dpad button").forEach(button => {
    const key = button.dataset.key;

    button.addEventListener("pointerdown", e => {
        e.preventDefault();
        keys[key] = true;
        button.setPointerCapture(e.pointerId);
    });

    const release = () => {
        keys[key] = false;
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
});

window.addEventListener("blur", () => {
    Object.keys(keys).forEach(key => keys[key] = false);
});

// Buttons
startBtn.addEventListener("click", startGame);

document.getElementById("restartBtn").addEventListener("click", startGame);

// Initialize
createRain();
setupLevel(1);
draw();
