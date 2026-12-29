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

// === Game State & Configuration ===
const state = {
    soundEnabled: true,
    currentLevel: 1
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

    if (overlay) {
        overlay.classList.remove("hidden");
    }
}

function startGame(level = state.currentLevel) {
    state.currentLevel = level;
    showOverlay(null);
    drawBackground();
    drawLevelPlaceholder();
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
    const waterY = canvas.height - 90;
    const waterGrad = ctx.createLinearGradient(0, waterY, 0, canvas.height);
    waterGrad.addColorStop(0, "#245452");
    waterGrad.addColorStop(1, "#132e2d");

    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterY, canvas.width, 90);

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

function drawLevelPlaceholder() {
    ctx.fillStyle = CONFIG.textColor;
    ctx.font = "24px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`Level ${state.currentLevel} - Ready`, canvas.width / 2, canvas.height / 2);
}

// === Event Listeners ===
btnStart.addEventListener("click", () => startGame(1));
btnInstructions.addEventListener("click", () => showOverlay(instructionsPanel));
btnLevels.addEventListener("click", () => showOverlay(levelSelectPanel));
btnSound.addEventListener("click", toggleSound);

btnInstructionsBack.addEventListener("click", () => showOverlay(mainMenu));
btnLevelsBack.addEventListener("click", () => showOverlay(mainMenu));

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        showOverlay(mainMenu);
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
