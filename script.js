// === DOM References ===
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const mainMenu = document.getElementById("main-menu");
const instructionsPanel = document.getElementById("instructions-panel");
const levelSelectPanel = document.getElementById("level-select-panel");

const btnStart = document.getElementById("btn-start");
const btnInstructions = document.getElementById("btn-instructions");
const btnLevels = document.getElementById("btn-levels");
const btnSound = document.getElementById("btn-sound");
const btnInstructionsBack = document.getElementById("btn-instructions-back");
const btnLevelsBack = document.getElementById("btn-levels-back");
const levelButtons = document.querySelectorAll(".level-btn");

const pausePanel = document.getElementById("pause-panel");
const levelCompletePanel = document.getElementById("level-complete-panel");
const victoryPanel = document.getElementById("victory-panel");
const gameoverPanel = document.getElementById("gameover-panel");

const levelCompleteStats = document.getElementById("level-complete-stats");
const victoryStats = document.getElementById("victory-stats");
const gameoverStats = document.getElementById("gameover-stats");

const btnResume = document.getElementById("btn-resume");
const btnPauseRestart = document.getElementById("btn-pause-restart");
const btnPauseMenu = document.getElementById("btn-pause-menu");
const btnNextLevel = document.getElementById("btn-next-level");
const btnCompleteRestart = document.getElementById("btn-complete-restart");
const btnCompleteMenu = document.getElementById("btn-complete-menu");
const btnVictoryRestart = document.getElementById("btn-victory-restart");
const btnVictoryMenu = document.getElementById("btn-victory-menu");
const btnGameoverRestart = document.getElementById("btn-gameover-restart");
const btnGameoverMenu = document.getElementById("btn-gameover-menu");

// === Game State & Configuration ===
const state = {
    soundEnabled: true,
    currentLevel: 1,
    wingName: "Conservatory Wing A",
    specimenIndex: 0,
    inGame: false,
    gameStatus: "menu", // menu | playing | paused | level_complete | victory | gameover
    maxIncorrect: 5,
    activeSpecimens: [],
    lastSpawnTime: 0,
    animationId: null,
    score: 0,
    correctCount: 0,
    incorrectCount: 0,
    sortedCount: 0,
    targetSpecimens: 10,
    toleranceMm: 1.0,
    graceSpecimens: 3,
    sporeContamination: false,
    tideCycleMs: 18000,
    tideStartTime: 0,
    tidePhase: 0,
    feedback: { text: "", color: "#a8d5a2", timer: 0 }
};

const SPECIMENS = [
    { name: "Adiantum", targetMm: 24.5, color: "#4da668", shape: "fern" },
    { name: "Acer", targetMm: 52.0, color: "#c95b3c", shape: "maple" },
    { name: "Ginkgo", targetMm: 38.5, color: "#d4b44a", shape: "fan" },
    { name: "Paphiopedilum", targetMm: 45.0, color: "#b36b9e", shape: "orchid" },
    { name: "Cerrus", targetMm: 61.5, color: "#3b7a57", shape: "oak" },
    { name: "Nelumbo", targetMm: 74.0, color: "#e08da8", shape: "lotus" }
];

const caliper = {
    jaw1X: 260,
    jaw2X: 460,
    minX: 140,
    maxX: 660,
    scaleY: 150,
    jawHeight: 210,
    pixelsPerMm: 4,
    dragging: null
};

const CONFIG = {
    backgroundColor: "#111812",
    textColor: "#a8d5a2",
    title: "Herbariumcaliper"
};

// === Menu Navigation ===
function showOverlay(overlay) {
    mainMenu.classList.add("hidden");
    instructionsPanel.classList.add("hidden");
    levelSelectPanel.classList.add("hidden");
    pausePanel.classList.add("hidden");
    levelCompletePanel.classList.add("hidden");
    victoryPanel.classList.add("hidden");
    gameoverPanel.classList.add("hidden");

    if (overlay) {
        overlay.classList.remove("hidden");
    }
}

function pauseGame() {
    if (state.gameStatus !== "playing") return;
    state.gameStatus = "paused";
    state.inGame = false;
    state.pauseStartTime = performance.now();
    showOverlay(pausePanel);
}

function resumeGame() {
    if (state.gameStatus !== "paused") return;
    const pausedDuration = performance.now() - (state.pauseStartTime || performance.now());
    state.tideStartTime += pausedDuration;
    state.lastSpawnTime += pausedDuration;
    state.gameStatus = "playing";
    state.inGame = true;
    showOverlay(null);
    state.animationId = requestAnimationFrame(gameLoop);
}

function returnToMenu() {
    state.gameStatus = "menu";
    state.inGame = false;
    if (state.animationId) cancelAnimationFrame(state.animationId);
    showOverlay(mainMenu);
}

function isFloodTide() {
    return Math.cos(state.tidePhase * Math.PI * 2) >= 0;
}

function getFlumeY(lane) {
    if (state.currentLevel === 1) {
        return caliper.scaleY + 115;
    }
    return lane === 0 ? caliper.scaleY + 75 : caliper.scaleY + 165;
}

function spawnSpecimen() {
    const template = SPECIMENS[state.specimenIndex % SPECIMENS.length];
    state.specimenIndex++;
    const lane = state.currentLevel >= 2 ? state.specimenIndex % 2 : 0;
    const flood = isFloodTide();
    const dir = lane === 0 ? (flood ? 1 : -1) : (flood ? -1 : 1);
    const y = getFlumeY(lane);

    state.activeSpecimens.push({
        ...template,
        lane,
        x: dir > 0 ? -70 : canvas.width + 70,
        y,
        targetY: y,
        speed: lane === 0 ? 1.5 : 1.8
    });
}

function gameLoop(timestamp) {
    if (!state.inGame) return;

    // 18-second tide cycle (0..1) synchronized from level start
    state.tidePhase = ((timestamp - state.tideStartTime) % state.tideCycleMs) / state.tideCycleMs;
    const tideVelocity = Math.cos(state.tidePhase * Math.PI * 2);

    if (timestamp - state.lastSpawnTime > 2600) {
        spawnSpecimen();
        state.lastSpawnTime = timestamp;
    }

    // Synchronize specimen movement with tide direction and independent lane movement
    state.activeSpecimens.forEach((s) => {
        const laneVelocity = s.lane === 0 ? tideVelocity : -tideVelocity;
        s.x += s.speed * laneVelocity;

        // Occasional lane switching in Wing B (Level 2+)
        if (state.currentLevel >= 2 && Math.random() < 0.004) {
            s.lane = s.lane === 0 ? 1 : 0;
            s.targetY = getFlumeY(s.lane);
        }
        s.y += (s.targetY - s.y) * 0.08;
    });
    state.activeSpecimens = state.activeSpecimens.filter(
        (s) => s.x > -110 && s.x < canvas.width + 110
    );

    if (state.feedback.timer > 0) {
        state.feedback.timer--;
    }

    renderGame();
    state.animationId = requestAnimationFrame(gameLoop);
}

function checkMeasurement() {
    if (state.activeSpecimens.length === 0) return;

    const caliperCenter = (caliper.jaw1X + caliper.jaw2X) / 2;
    let closest = null;
    let minDist = Infinity;

    state.activeSpecimens.forEach((s) => {
        const d = Math.abs(s.x - caliperCenter);
        if (d < minDist) {
            minDist = d;
            closest = s;
        }
    });

    if (!closest || minDist > 120) {
        state.feedback = { text: "Align specimen between jaws!", color: "#d4af63", timer: 90 };
        return;
    }

    const apertureMm = (caliper.jaw2X - caliper.jaw1X) / caliper.pixelsPerMm;
    const diff = Math.abs(apertureMm - closest.targetMm);

    if (diff <= state.toleranceMm) {
        state.score += 10;
        state.correctCount += 1;
        state.sortedCount += 1;
        if (state.sortedCount >= state.graceSpecimens) {
            state.sporeContamination = true;
        }
        state.activeSpecimens = state.activeSpecimens.filter((s) => s !== closest);
        state.feedback = {
            text: `Correct! Sorted ${closest.name}: ${apertureMm.toFixed(2)} mm (+10 pts)`,
            color: "#7be088",
            timer: 110
        };

        if (state.sortedCount >= state.targetSpecimens) {
            state.inGame = false;
            if (state.currentLevel >= 3) {
                state.gameStatus = "victory";
                victoryStats.textContent = `All wings complete! Final Score: ${state.score}`;
                showOverlay(victoryPanel);
            } else {
                state.gameStatus = "level_complete";
                levelCompleteStats.textContent = `${state.wingName} complete! Score: ${state.score}`;
                showOverlay(levelCompletePanel);
            }
        }
    } else {
        state.incorrectCount += 1;
        state.feedback = {
            text: `Incorrect! Off by ${diff.toFixed(2)} mm (Target: ${closest.targetMm} ±${state.toleranceMm} mm)`,
            color: "#e07b7b",
            timer: 100
        };

        if (state.incorrectCount >= state.maxIncorrect) {
            state.inGame = false;
            state.gameStatus = "gameover";
            gameoverStats.textContent = `Too many incorrect sorts (${state.incorrectCount}/${state.maxIncorrect}). Score: ${state.score}`;
            showOverlay(gameoverPanel);
        }
    }
}

function startGame(level = state.currentLevel) {
    state.currentLevel = level;
    state.wingName = level === 1 ? "Conservatory Wing A" : `Conservatory Wing ${String.fromCharCode(64 + level)}`;
    state.targetSpecimens = level === 2 ? 16 : 10;
    state.toleranceMm = level === 2 ? 0.5 : 1.0;
    state.tideCycleMs = level === 2 ? 12500 : 18000;
    state.sortedCount = 0;
    state.correctCount = 0;
    state.incorrectCount = 0;
    state.score = 0;
    state.feedback = { text: "", color: "#a8d5a2", timer: 0 };
    state.sporeContamination = level >= 2;
    state.gameStatus = "playing";
    state.inGame = true;
    state.activeSpecimens = [];
    state.tideStartTime = performance.now();
    state.tidePhase = 0;
    state.lastSpawnTime = state.tideStartTime;
    spawnSpecimen();
    showOverlay(null);

    if (state.animationId) cancelAnimationFrame(state.animationId);
    state.animationId = requestAnimationFrame(gameLoop);
}

function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    btnSound.textContent = `Sound: ${state.soundEnabled ? "On" : "Off"}`;
}

// === Rendering ===
function drawConservatoryGlass() {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#1c3324");
    grad.addColorStop(0.6, "#122117");
    grad.addColorStop(1, "#0b140e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Brass glasshouse arch and mullions
    ctx.strokeStyle = "rgba(184, 146, 74, 0.35)";
    ctx.lineWidth = 2;

    for (let x = 100; x < canvas.width; x += 100) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 120; y < canvas.height; y += 120) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

function drawWaterBasin() {
    const tideOffset = Math.sin(state.tidePhase * Math.PI * 2) * 14;
    const waterY = canvas.height - 90 - tideOffset;
    const waterGrad = ctx.createLinearGradient(0, waterY, 0, canvas.height);
    waterGrad.addColorStop(0, "#245452");
    waterGrad.addColorStop(1, "#132e2d");

    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterY, canvas.width, canvas.height - waterY);

    // Brass rim
    ctx.fillStyle = "#b8924a";
    ctx.fillRect(0, waterY - 4, canvas.width, 4);

    // Subtle water ripples
    ctx.strokeStyle = "rgba(130, 200, 195, 0.25)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
        const y = waterY + 20 + i * 16;
        ctx.beginPath();
        ctx.moveTo(80 + i * 40, y);
        ctx.lineTo(240 + i * 40, y);
        ctx.stroke();
    }
}

function drawPlantSilhouette(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#264d32";

    const angles = [-0.6, -0.3, 0, 0.3, 0.6];
    angles.forEach((angle) => {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, -45, 12, 45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
    ctx.restore();
}

function drawBackground() {
    drawConservatoryGlass();
    drawPlantSilhouette(90, canvas.height - 90, 1.2);
    drawPlantSilhouette(canvas.width - 90, canvas.height - 90, 1.2);
    drawWaterBasin();
}

function drawMillimeterScale() {
    const startX = caliper.minX;
    const endX = caliper.maxX;
    const y = caliper.scaleY;

    // Brass ruler bar
    ctx.fillStyle = "#8a6d36";
    ctx.fillRect(startX - 20, y - 28, endX - startX + 40, 28);
    ctx.strokeStyle = "#d4af63";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(startX - 20, y - 28, endX - startX + 40, 28);

    // Millimeter ticks
    const totalMm = Math.floor((endX - startX) / caliper.pixelsPerMm);
    ctx.fillStyle = "#111812";
    ctx.strokeStyle = "#111812";
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    for (let mm = 0; mm <= totalMm; mm++) {
        const x = startX + mm * caliper.pixelsPerMm;
        const isMajor = mm % 10 === 0;
        const isMid = mm % 5 === 0;
        const tickHeight = isMajor ? 14 : isMid ? 10 : 6;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - tickHeight);
        ctx.stroke();

        if (isMajor) {
            ctx.fillText(`${mm}`, x, y - 26);
        }
    }
}

function drawCaliperJaw(x, isLeft) {
    const y = caliper.scaleY;
    const h = caliper.jawHeight;
    const dir = isLeft ? -1 : 1;

    // Jaw body
    ctx.fillStyle = "#c9a456";
    ctx.strokeStyle = "#5c461c";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * 24, y);
    ctx.lineTo(x + dir * 24, y + h - 40);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Grip ridges
    ctx.strokeStyle = "#7a5e2b";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
        const gy = y + 30 + i * 10;
        ctx.beginPath();
        ctx.moveTo(x + dir * 6, gy);
        ctx.lineTo(x + dir * 18, gy);
        ctx.stroke();
    }
}

function drawMeasurementReadout() {
    const leftX = Math.min(caliper.jaw1X, caliper.jaw2X);
    const rightX = Math.max(caliper.jaw1X, caliper.jaw2X);
    const mm = ((rightX - leftX) / caliper.pixelsPerMm).toFixed(1);

    // Measurement span line
    const lineY = caliper.scaleY + caliper.jawHeight - 20;
    ctx.strokeStyle = "#5ea3a0";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(leftX, lineY);
    ctx.lineTo(rightX, lineY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Readout badge
    const midX = (leftX + rightX) / 2;
    ctx.fillStyle = "#16241a";
    ctx.strokeStyle = "#d4af63";
    ctx.lineWidth = 1.5;
    ctx.fillRect(midX - 48, lineY - 34, 96, 26);
    ctx.strokeRect(midX - 48, lineY - 34, 96, 26);

    ctx.fillStyle = "#e6efe6";
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${mm} mm`, midX, lineY - 21);
}

function drawSingleFlume(centerY, flumeHeight, arrow) {
    const flumeTop = centerY - flumeHeight / 2;

    // Glass channel
    ctx.fillStyle = "rgba(45, 95, 92, 0.28)";
    ctx.fillRect(0, flumeTop, canvas.width, flumeHeight);

    // Brass flume rails
    ctx.fillStyle = "#b8924a";
    ctx.fillRect(0, flumeTop - 3, canvas.width, 3);
    ctx.fillRect(0, flumeTop + flumeHeight, canvas.width, 3);

    // Directional flow arrows
    ctx.fillStyle = "rgba(130, 200, 195, 0.45)";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let x = 80; x < canvas.width; x += 160) {
        ctx.fillText(arrow, x, centerY);
    }
}

function drawGlassFlume() {
    const flood = isFloodTide();
    if (state.currentLevel === 1) {
        drawSingleFlume(getFlumeY(0), 100, flood ? "→" : "←");
    } else {
        drawSingleFlume(getFlumeY(0), 76, flood ? "→" : "←");
        drawSingleFlume(getFlumeY(1), 76, flood ? "←" : "→");
    }
}

function drawSpecimen(specimen) {
    const centerX = specimen.x;
    const centerY = specimen.y;
    const widthPx = specimen.targetMm * caliper.pixelsPerMm;
    const halfW = widthPx / 2;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.fillStyle = specimen.color;
    ctx.strokeStyle = "#111812";
    ctx.lineWidth = 2;

    if (specimen.shape === "fern") {
        // Adiantum: delicate fan pinnae
        for (let i = -2; i <= 2; i++) {
            ctx.beginPath();
            ctx.ellipse(i * (halfW * 0.35), -Math.abs(i) * 4, halfW * 0.25, 22, i * 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    } else if (specimen.shape === "maple") {
        // Acer: 5-lobed palmate leaf
        ctx.beginPath();
        ctx.moveTo(0, 35);
        ctx.lineTo(-halfW, -5);
        ctx.lineTo(-halfW * 0.45, -15);
        ctx.lineTo(-halfW * 0.6, -45);
        ctx.lineTo(0, -25);
        ctx.lineTo(halfW * 0.6, -45);
        ctx.lineTo(halfW * 0.45, -15);
        ctx.lineTo(halfW, -5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    } else if (specimen.shape === "fan") {
        // Ginkgo: bilobed fan leaf
        ctx.beginPath();
        ctx.moveTo(0, 38);
        ctx.lineTo(-halfW, -20);
        ctx.quadraticCurveTo(-halfW * 0.4, -45, 0, -18);
        ctx.quadraticCurveTo(halfW * 0.4, -45, halfW, -20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    } else if (specimen.shape === "orchid") {
        // Paphiopedilum: slipper pouch & petals
        ctx.beginPath();
        ctx.ellipse(-halfW * 0.55, -10, halfW * 0.45, 14, -0.25, 0, Math.PI * 2);
        ctx.ellipse(halfW * 0.55, -10, halfW * 0.45, 14, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(0, 12, halfW * 0.32, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    } else if (specimen.shape === "oak") {
        // Cerrus: elongated lobed leaf
        ctx.beginPath();
        ctx.ellipse(0, 0, halfW, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    } else {
        // Nelumbo: broad lotus bloom/pad
        ctx.beginPath();
        ctx.ellipse(0, 0, halfW, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    ctx.restore();

    // Clear visual identification tag
    ctx.fillStyle = "rgba(17, 24, 18, 0.85)";
    ctx.strokeStyle = "#b8924a";
    ctx.lineWidth = 1;
    ctx.fillRect(centerX - 64, centerY + 42, 128, 20);
    ctx.strokeRect(centerX - 64, centerY + 42, 128, 20);

    ctx.fillStyle = "#e6efe6";
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${specimen.name} (${specimen.targetMm} mm)`, centerX, centerY + 52);
}

function drawSporeContamination() {
    if (!state.sporeContamination) return;

    const t = performance.now() * 0.001;
    ctx.fillStyle = "rgba(224, 179, 107, 0.55)";
    for (let i = 0; i < 18; i++) {
        const x = ((i * 73 + t * (28 + (i % 4) * 8)) % (canvas.width + 40)) - 20;
        const y = 90 + ((i * 47 + Math.sin(t * 2 + i) * 25) % (canvas.height - 180));
        const r = 2 + (i % 3);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
}

function renderGame() {
    drawBackground();
    drawGlassFlume();
    state.activeSpecimens.forEach(drawSpecimen);
    drawSporeContamination();
    drawMillimeterScale();
    drawCaliperJaw(caliper.jaw1X, true);
    drawCaliperJaw(caliper.jaw2X, false);
    drawMeasurementReadout();

    const elapsedSec = Math.floor((performance.now() - state.tideStartTime) / 1000);
    const totalAttempts = state.correctCount + state.incorrectCount;
    const accuracy = totalAttempts > 0 ? Math.round((state.correctCount / totalAttempts) * 100) : 100;

    // Row 1 Left: Level, Quota, Score, Timer
    ctx.fillStyle = "#d4af63";
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(
        `Lv ${state.currentLevel} (${state.wingName})  |  Quota: ${state.sortedCount}/${state.targetSpecimens}  |  Score: ${state.score}  |  Time: ${elapsedSec}s`,
        18,
        16
    );

    // Row 2 Left: Correct, Incorrect, Accuracy, Grace/Spore status
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillStyle = "#a8d5a2";
    const statusText = !state.sporeContamination
        ? `Grace: ${state.sortedCount}/${state.graceSpecimens}`
        : "Spores Active";
    ctx.fillText(
        `Correct: ${state.correctCount}  |  Incorrect: ${state.incorrectCount}  |  Accuracy: ${accuracy}%  |  ${statusText}`,
        18,
        40
    );

    // Row 1 Right: Aperture & Tolerance
    const apertureMm = ((caliper.jaw2X - caliper.jaw1X) / caliper.pixelsPerMm).toFixed(2);
    ctx.fillStyle = "#e6efe6";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`Aperture: ${apertureMm} mm (±${state.toleranceMm} mm)`, canvas.width - 18, 16);

    // Row 2 Right: Tide direction & cycle timer
    const cycleSec = (state.tideCycleMs / 1000).toFixed(1).replace(/\.0$/, "");
    const tideSec = (state.tidePhase * (state.tideCycleMs / 1000)).toFixed(1);
    const tideDir = isFloodTide() ? "Flood →" : "Ebb ←";
    ctx.fillStyle = "#5ea3a0";
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText(`Tide: ${tideDir} (${tideSec}s / ${cycleSec}s)`, canvas.width - 18, 40);

    // Feedback banner
    if (state.feedback.timer > 0) {
        ctx.fillStyle = state.feedback.color;
        ctx.font = "bold 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(state.feedback.text, canvas.width / 2, 68);
    }
}

// === Event Listeners ===
btnStart.addEventListener("click", () => startGame(1));
btnInstructions.addEventListener("click", () => showOverlay(instructionsPanel));
btnLevels.addEventListener("click", () => showOverlay(levelSelectPanel));
btnSound.addEventListener("click", toggleSound);

btnInstructionsBack.addEventListener("click", () => showOverlay(mainMenu));
btnLevelsBack.addEventListener("click", () => showOverlay(mainMenu));

btnResume.addEventListener("click", resumeGame);
btnPauseRestart.addEventListener("click", () => startGame(state.currentLevel));
btnPauseMenu.addEventListener("click", returnToMenu);

btnNextLevel.addEventListener("click", () => startGame(state.currentLevel + 1));
btnCompleteRestart.addEventListener("click", () => startGame(state.currentLevel));
btnCompleteMenu.addEventListener("click", returnToMenu);

btnVictoryRestart.addEventListener("click", () => startGame(1));
btnVictoryMenu.addEventListener("click", returnToMenu);

btnGameoverRestart.addEventListener("click", () => startGame(state.currentLevel));
btnGameoverMenu.addEventListener("click", returnToMenu);

// === Caliper Controls ===
function getCanvasX(event) {
    const rect = canvas.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * canvas.width;
}

canvas.addEventListener("pointerdown", (event) => {
    if (!state.inGame || event.button !== 0) return;
    const x = getCanvasX(event);
    const dist1 = Math.abs(x - caliper.jaw1X);
    const dist2 = Math.abs(x - caliper.jaw2X);

    if (dist1 < 25 && dist1 <= dist2) {
        caliper.dragging = "jaw1";
    } else if (dist2 < 25) {
        caliper.dragging = "jaw2";
    } else {
        checkMeasurement();
    }
});

canvas.addEventListener("pointermove", (event) => {
    if (!state.inGame || !caliper.dragging) return;
    const x = Math.max(caliper.minX, Math.min(caliper.maxX, getCanvasX(event)));

    if (caliper.dragging === "jaw1") {
        caliper.jaw1X = Math.min(x, caliper.jaw2X - 8);
    } else {
        caliper.jaw2X = Math.max(x, caliper.jaw1X + 8);
    }
    renderGame();
});

window.addEventListener("pointerup", () => {
    caliper.dragging = null;
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" || event.key.toLowerCase() === "p") {
        if (state.gameStatus === "playing") {
            pauseGame();
        } else if (state.gameStatus === "paused") {
            resumeGame();
        }
        return;
    }

    if (!state.inGame) return;

    const key = event.key.toLowerCase();
    const fineStep = 1;    // 0.25 mm
    const coarseStep = 20; // 5.00 mm

    if (key === " " || key === "enter") {
        event.preventDefault();
        checkMeasurement();
    } else if (key === "w") {
        const delta = event.shiftKey ? coarseStep : fineStep;
        caliper.jaw2X = Math.min(caliper.maxX, caliper.jaw2X + delta);
        renderGame();
    } else if (key === "s") {
        const delta = event.shiftKey ? coarseStep : fineStep;
        caliper.jaw2X = Math.max(caliper.jaw1X + 8, caliper.jaw2X - delta);
        renderGame();
    } else if (event.key === "ArrowLeft") {
        const step = 4; // 1 mm per key press
        if (event.shiftKey) {
            caliper.jaw1X = Math.max(caliper.minX, caliper.jaw1X - step);
        } else {
            caliper.jaw2X = Math.max(caliper.jaw1X + 8, caliper.jaw2X - step);
        }
        renderGame();
    } else if (event.key === "ArrowRight") {
        const step = 4; // 1 mm per key press
        if (event.shiftKey) {
            caliper.jaw1X = Math.min(caliper.jaw2X - 8, caliper.jaw1X + step);
        } else {
            caliper.jaw2X = Math.min(caliper.maxX, caliper.jaw2X + step);
        }
        renderGame();
    }
});

levelButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        const level = Number(btn.dataset.level);
        startGame(level);
    });
});

// === Initialization ===
function init() {
    drawBackground();
    showOverlay(mainMenu);
}

init();
