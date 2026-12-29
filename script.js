const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

function init() {
    ctx.fillStyle = "#111812";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#a8d5a2";
    ctx.font = "24px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Herbariumcaliper", canvas.width / 2, canvas.height / 2);
}

init();
