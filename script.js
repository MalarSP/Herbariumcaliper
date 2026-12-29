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
function drawBackground() {
    ctx.fillStyle = CONFIG.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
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
