const canvas = document.querySelector("#depot");
const ctx = canvas.getContext("2d");
const backdrop = document.createElement("canvas");
backdrop.width = canvas.width;
backdrop.height = canvas.height;
const layer = backdrop.getContext("2d");
const motion = document.querySelector("#motion");
const dispatch = document.querySelector("#dispatch");
const status = document.querySelector("#depotstatus");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function rect(target, color, x, y, w, h) {
  target.fillStyle = color;
  target.fillRect(Math.round(x), Math.round(y), w, h);
}

function landscape() {
  const sky = ["#504475", "#655582", "#78648b", "#9a748c", "#b68692"];
  sky.forEach((color, i) => rect(layer, color, 0, i * 28, 384, 28));

  for (let y = -31; y <= 31; y += 2) {
    const half = Math.round(Math.sqrt(31 * 31 - y * y));
    rect(layer, y > 9 && y % 6 ? "#eba477" : "#ffd29a", 284 - half, 64 + y, half * 2, 2);
  }
  for (const [x, y, w] of [[31, 35, 65], [50, 40, 35], [137, 52, 55], [321, 28, 43], [314, 32, 61]]) {
    rect(layer, "#a386a0", x, y, w, 2);
  }
  for (let x = 0; x < 384; x += 3) {
    const crest = 111 + Math.sin(x / 27) * 11 + Math.cos(x / 17) * 7;
    rect(layer, "#6d5d83", x, crest, 3, 153 - crest);
    const bank = 131 + Math.sin(x / 31) * 9;
    rect(layer, "#515571", x, bank, 3, 153 - bank);
  }
  rect(layer, "#4c4e60", 0, 149, 384, 67);
  rect(layer, "#626477", 0, 151, 384, 11);
  rect(layer, "#2c293d", 0, 186, 384, 30);

  // Depot roof, loading bays, clerestory, and platform.
  rect(layer, "#392f50", 17, 97, 171, 60);
  rect(layer, "#2b233c", 12, 93, 182, 8);
  rect(layer, "#9f7f95", 15, 93, 176, 2);
  rect(layer, "#7b687f", 23, 101, 159, 54);
  rect(layer, "#5e4e69", 23, 115, 159, 4);
  for (const x of [31, 55, 79, 103, 127, 151]) {
    rect(layer, "#3c3349", x, 105, 17, 9);
    rect(layer, "#e8ad80", x + 2, 107, 13, 5);
    rect(layer, "#69566c", x + 8, 106, 2, 7);
  }
  for (const x of [37, 98, 144]) {
    rect(layer, "#493d56", x, 125, 33, 28);
    rect(layer, "#312b44", x + 3, 127, 27, 26);
    rect(layer, "#e9b182", x + 13, 122, 7, 2);
  }
  rect(layer, "#a68a9a", 14, 154, 183, 4);
  rect(layer, "#48384f", 14, 158, 183, 12);
  rect(layer, "#c39075", 14, 158, 183, 2);

  // Track, ties, siding and the parked freight car.
  for (let x = 7; x < 383; x += 16) {
    rect(layer, "#554451", x, 189, 9, 23);
    rect(layer, "#79626a", x, 190, 9, 2);
  }
  for (const y of [194, 206]) {
    rect(layer, "#171927", 0, y, 384, 4);
    rect(layer, "#978699", 0, y, 384, 2);
  }
  rect(layer, "#2b273c", 237, 170, 134, 12);
  for (const x of [253, 273, 333, 353]) {
    rect(layer, "#242237", x, 181, 12, 10);
    rect(layer, "#6e647f", x + 2, 182, 8, 4);
  }
  rect(layer, "#282438", 229, 119, 145, 55);
  rect(layer, "#68637b", 231, 127, 141, 44);
  rect(layer, "#b19ba4", 233, 121, 137, 4);
  rect(layer, "#a698a8", 233, 128, 137, 2);
  for (const x of [241, 255, 269, 320, 334, 348, 362]) {
    rect(layer, "#524d67", x, 131, 2, 37);
  }
  rect(layer, "#3e374f", 283, 131, 35, 38);
  rect(layer, "#211c31", 286, 133, 29, 33);
  rect(layer, "#ad9a9f", 284, 167, 33, 2);
  rect(layer, "#c07d6c", 368, 163, 4, 3);

  rect(layer, "#2b293e", 206, 115, 3, 50);
  rect(layer, "#322a43", 200, 113, 16, 4);
  rect(layer, "#ffd495", 203, 117, 10, 3);
  for (let x = 0; x < 384; x += 13) {
    rect(layer, "#787185", x, 176 + x % 7, 5, 1);
  }
}

function parcel(x, y, scale = 1) {
  rect(ctx, "#302639", x, y, 13 * scale, 12 * scale);
  rect(ctx, "#cf8a62", x + scale, y + scale, 11 * scale, 10 * scale);
  rect(ctx, "#f1b584", x + scale, y + scale, 11 * scale, 2 * scale);
  rect(ctx, "#ffe1a8", x + 5 * scale, y + scale, 3 * scale, 5 * scale);
}

const sprite = [
  "    ddddd   ",
  "   dppppdd  ",
  "   dppppppd ",
  "  ddddddddd ",
  "   dssswdd  ",
  "   dssssdd  ",
  "    ddddd   ",
  "  dddgggdd  ",
  "  dggggggdd ",
  "  dgggggggd ",
  "  dgggggggd ",
  "  dddddddd  ",
  "   dddddd   ",
];
const colors = { d: "#272236", p: "#76619b", s: "#f2ba92", w: "#2b263a", g: "#a9bc94" };

function courier(x, y, stride) {
  rect(ctx, "#40374f", x + 1, y + 2, 29, 3);
  for (const [row, pixels] of sprite.entries()) {
    for (const [column, pixel] of [...pixels].entries()) {
      if (pixel !== " ") rect(ctx, colors[pixel], x + column * 2, y + row * 2 - 30, 2, 2);
    }
  }
  rect(ctx, colors.d, x + 6 - stride * 2, y - 4, 7, 4);
  rect(ctx, "#eb996a", x + 11 - stride * 2, y - 1, 5, 2);
  rect(ctx, colors.d, x + 14 + stride * 2, y - 4, 6, 4);
  rect(ctx, "#eb996a", x + 17 + stride * 2, y - 1, 5, 2);
}

let paused = reduced.matches;
let elapsed = 0;
let lastFrame = 0;
let frame;
let sentAt = null;
let loaded = false;

function draw() {
  ctx.drawImage(backdrop, 0, 0);
  const moving = sentAt !== null;
  const trip = moving ? Math.min((elapsed - sentAt) / 1900, 1) : 0;
  const x = loaded ? 264 : 74 + trip * 190;
  const stride = moving ? Math.floor(trip * 18) % 2 : 0;
  rect(ctx, Math.floor(elapsed / 550) % 2 ? "#f4b080" : "#d1886c", 203, 117, 10, 2);
  parcel(28, 143);
  parcel(41, 142);
  parcel(34, 132);
  courier(x, 174, stride);
  if (loaded) parcel(295, 152);
  else parcel(x + 16, 151 - stride);
}

function finishTrip() {
  sentAt = null;
  loaded = true;
  status.textContent = "Parcel loaded";
  dispatch.disabled = false;
}

function tick(now) {
  if (lastFrame) elapsed += Math.min(now - lastFrame, 100);
  lastFrame = now;
  if (sentAt !== null && elapsed - sentAt >= 1900) finishTrip();
  draw();
  frame = requestAnimationFrame(tick);
}

function setPaused(value) {
  paused = value;
  motion.textContent = paused ? "Resume" : "Pause";
  motion.setAttribute("aria-pressed", String(paused));
  cancelAnimationFrame(frame);
  lastFrame = 0;
  if (!paused) frame = requestAnimationFrame(tick);
}

landscape();
draw();
document.querySelector(".controls").hidden = false;
setPaused(paused);
motion.addEventListener("click", () => setPaused(!paused));
reduced.addEventListener("change", (event) => setPaused(event.matches));
dispatch.addEventListener("click", () => {
  if (paused) {
    finishTrip();
    draw();
    return;
  }
  loaded = false;
  sentAt = elapsed;
  dispatch.disabled = true;
  status.textContent = "Parcel in transit";
});
