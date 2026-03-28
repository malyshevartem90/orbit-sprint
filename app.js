const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startButton = document.getElementById("start-button");
const restartButton = document.getElementById("restart-button");
const leftButton = document.getElementById("left-button");
const rightButton = document.getElementById("right-button");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("best-score");
const speedEl = document.getElementById("speed");

const lanes = [100, 210, 320];
const player = {
    lane: 1,
    x: lanes[1],
    y: 536,
    width: 58,
    height: 84
};

let score = 0;
let bestScore = Number(localStorage.getItem("orbit-sprint-best") || "0");
let speed = 4.8;
let running = false;
let animationFrameId = 0;
let spawnTimer = 0;
let pulse = 0;
let collectibles = [];
let obstacles = [];
let stars = [];

function buildStars() {
    stars = Array.from({ length: 42 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.8,
        speed: Math.random() * 0.8 + 0.3
    }));
}

function resetState() {
    score = 0;
    speed = 4.8;
    spawnTimer = 0;
    pulse = 0;
    player.lane = 1;
    player.x = lanes[1];
    collectibles = [];
    obstacles = [];
    buildStars();
    updateHud();
}

function updateHud() {
    scoreEl.textContent = String(score);
    bestScoreEl.textContent = String(bestScore);
    speedEl.textContent = `${(speed / 4.8).toFixed(1)}x`;
}

function movePlayer(delta) {
    const nextLane = Math.max(0, Math.min(lanes.length - 1, player.lane + delta));
    player.lane = nextLane;
}

function spawnEntity() {
    const lane = Math.floor(Math.random() * lanes.length);
    const roll = Math.random();

    if (roll < 0.72) {
        obstacles.push({
            lane,
            x: lanes[lane],
            y: -100,
            width: 60,
            height: 76,
            hue: Math.random() > 0.5 ? "#f97316" : "#22d3ee"
        });
        return;
    }

    collectibles.push({
        lane,
        x: lanes[lane],
        y: -60,
        radius: 16
    });
}

function intersects(a, b) {
    return !(
        a.x + a.width / 2 < b.x - b.width / 2 ||
        a.x - a.width / 2 > b.x + b.width / 2 ||
        a.y + a.height / 2 < b.y - b.height / 2 ||
        a.y - a.height / 2 > b.y + b.height / 2
    );
}

function update() {
    pulse += 0.05;
    player.x += (lanes[player.lane] - player.x) * 0.18;

    stars.forEach((star) => {
        star.y += star.speed + speed * 0.12;
        if (star.y > canvas.height + 8) {
            star.y = -8;
            star.x = Math.random() * canvas.width;
        }
    });

    spawnTimer += 1;
    const threshold = Math.max(28, 64 - Math.floor(score / 4));
    if (spawnTimer >= threshold) {
        spawnEntity();
        spawnTimer = 0;
    }

    obstacles.forEach((obstacle) => {
        obstacle.y += speed;
    });

    collectibles.forEach((item) => {
        item.y += speed * 0.95;
    });

    const playerBox = { x: player.x, y: player.y, width: 44, height: 68 };

    for (const obstacle of obstacles) {
        const obstacleBox = {
            x: obstacle.x,
            y: obstacle.y,
            width: obstacle.width,
            height: obstacle.height
        };

        if (intersects(playerBox, obstacleBox)) {
            endGame();
            return;
        }
    }

    collectibles = collectibles.filter((item) => {
        const box = {
            x: item.x,
            y: item.y,
            width: item.radius * 2,
            height: item.radius * 2
        };

        if (intersects(playerBox, box)) {
            score += 3;
            speed += 0.08;
            updateHud();
            return false;
        }

        return item.y < canvas.height + 40;
    });

    let passedCount = 0;
    obstacles = obstacles.filter((obstacle) => {
        if (obstacle.y > canvas.height + 80) {
            passedCount += 1;
            return false;
        }
        return true;
    });

    if (passedCount > 0) {
        score += passedCount;
        speed += passedCount * 0.035;
        updateHud();
    }
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "#081321");
    gradient.addColorStop(1, "#04070d");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    stars.forEach((star) => {
        ctx.fillStyle = `rgba(190, 242, 100, ${0.45 + Math.sin(pulse + star.x) * 0.25})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    });

    lanes.forEach((laneX) => {
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 16]);
        ctx.beginPath();
        ctx.moveTo(laneX, 0);
        ctx.lineTo(laneX, canvas.height);
        ctx.stroke();
    });
    ctx.setLineDash([]);
}

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    const glow = ctx.createRadialGradient(0, 18, 6, 0, 18, 60);
    glow.addColorStop(0, "rgba(34, 211, 238, 0.8)");
    glow.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 20, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(24, 26);
    ctx.lineTo(0, 14);
    ctx.lineTo(-24, 26);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fb7185";
    ctx.fillRect(-8, -2, 16, 26);

    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.moveTo(-12, 28);
    ctx.lineTo(-4, 54);
    ctx.lineTo(0, 28);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(12, 28);
    ctx.lineTo(4, 54);
    ctx.lineTo(0, 28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawObstacle(obstacle) {
    ctx.save();
    ctx.translate(obstacle.x, obstacle.y);
    ctx.fillStyle = obstacle.hue;
    ctx.beginPath();
    ctx.roundRect(-obstacle.width / 2, -obstacle.height / 2, obstacle.width, obstacle.height, 18);
    ctx.fill();
    ctx.fillStyle = "rgba(3, 7, 13, 0.55)";
    ctx.fillRect(-11, -20, 22, 40);
    ctx.restore();
}

function drawCollectible(item) {
    ctx.save();
    ctx.translate(item.x, item.y);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 24);
    glow.addColorStop(0, "rgba(190, 242, 100, 0.95)");
    glow.addColorStop(1, "rgba(190, 242, 100, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#bef264";
    ctx.beginPath();
    ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawScene() {
    drawBackground();
    obstacles.forEach(drawObstacle);
    collectibles.forEach(drawCollectible);
    drawPlayer();
}

function loop() {
    update();
    drawScene();
    if (running) {
        animationFrameId = requestAnimationFrame(loop);
    }
}

function showOverlay(title, text, buttonText) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    startButton.textContent = buttonText;
    overlay.classList.remove("hidden");
}

function hideOverlay() {
    overlay.classList.add("hidden");
}

function startGame() {
    resetState();
    running = true;
    hideOverlay();
    cancelAnimationFrame(animationFrameId);
    loop();
}

function endGame() {
    running = false;
    cancelAnimationFrame(animationFrameId);

    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("orbit-sprint-best", String(bestScore));
        updateHud();
    }

    showOverlay(
        "Миссия завершена",
        `Ты набрал ${score} очков. Нажми кнопку и попробуй улучшить траекторию.`,
        "Try Again"
    );
}

function handleKeydown(event) {
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        movePlayer(-1);
    }

    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        movePlayer(1);
    }

    if (!running && event.key === "Enter") {
        startGame();
    }
}

function bindPress(button, direction) {
    const handler = () => movePlayer(direction);
    button.addEventListener("click", handler);
    button.addEventListener("touchstart", (event) => {
        event.preventDefault();
        handler();
    }, { passive: false });
}

window.addEventListener("keydown", handleKeydown);
startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
bindPress(leftButton, -1);
bindPress(rightButton, 1);

bestScoreEl.textContent = String(bestScore);
buildStars();
drawScene();
