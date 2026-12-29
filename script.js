// === DOM References ===
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

// === Configuration ===
const CONFIG = {
    backgroundColor: "#111812",
    textColor: "#a8d5a2",
    title: "Herbariumcaliper"
};

// === Rendering ===
function drawBackground() {
    ctx.fillStyle = CONFIG.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawTitle() {
    ctx.fillStyle = CONFIG.textColor;
    ctx.font = "24px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(CONFIG.title, canvas.width / 2, canvas.height / 2);
}

// === Game Initialization ===
function init() {
    drawBackground();
    drawTitle();
}

init();
