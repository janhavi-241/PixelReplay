"use strict";

const GRID_SIZE = 16;
const CELL_COUNT = GRID_SIZE * GRID_SIZE;
const STORAGE_KEY = "pixelReplay.state.v1";

const gridElement = document.getElementById("pixelGrid");
const paletteElement = document.getElementById("palette");
const customColorInput = document.getElementById("customColor");
const paintToolButton = document.getElementById("paintTool");
const eraserToolButton = document.getElementById("eraserTool");
const undoButton = document.getElementById("undoButton");
const redoButton = document.getElementById("redoButton");
const replayButton = document.getElementById("replayButton");
const clearButton = document.getElementById("clearButton");
const statusText = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const cellCountElement = document.getElementById("cellCount");

let pixels = Array(CELL_COUNT).fill(null);
let undoStack = [];
let redoStack = [];
let actionLog = [];
let selectedColor = "#1f2937";
let activeTool = "paint";
let activeStroke = null;
let replaySpeed = 1;
let replaying = false;
let replayRunId = 0;

function createGrid() {
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < CELL_COUNT; index += 1) {
    const pixel = document.createElement("button");
    pixel.type = "button";
    pixel.className = "pixel";
    pixel.dataset.index = String(index);
    pixel.setAttribute("role", "gridcell");
    pixel.setAttribute("aria-label", `Row ${Math.floor(index / GRID_SIZE) + 1}, column ${(index % GRID_SIZE) + 1}`);
    fragment.appendChild(pixel);
  }
  gridElement.appendChild(fragment);
}

function setPixel(index, color) {
  pixels[index] = color;
  const pixel = gridElement.querySelector(`[data-index="${index}"]`);
  if (pixel) {
    pixel.style.backgroundColor = color || "";
  }
}

function renderBoard() {
  pixels.forEach((color, index) => setPixel(index, color));
  updateCellCount();
}

function updateCellCount() {
  const count = pixels.filter(Boolean).length;
  cellCountElement.textContent = `${count} pixel${count === 1 ? "" : "s"}`;
}

function setStatus(text, isPlaying = false) {
  statusText.textContent = text;
  statusDot.classList.toggle("playing", isPlaying);
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    pixels,
    undoStack,
    redoStack,
    actionLog
  }));
}

function isValidAction(action) {
  if (!action || !Array.isArray(action.changes)) return false;
  return action.changes.every((change) =>
    Number.isInteger(change.index) &&
    change.index >= 0 &&
    change.index < CELL_COUNT &&
    (change.before === null || typeof change.before === "string") &&
    (change.after === null || typeof change.after === "string")
  );
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;

  try {
    const state = JSON.parse(saved);
    if (Array.isArray(state.pixels) && state.pixels.length === CELL_COUNT) {
      pixels = state.pixels.map((color) => typeof color === "string" ? color : null);
    }
    if (Array.isArray(state.undoStack)) {
      undoStack = state.undoStack.filter(isValidAction);
    }
    if (Array.isArray(state.redoStack)) {
      redoStack = state.redoStack.filter(isValidAction);
    }
    if (Array.isArray(state.actionLog)) {
      actionLog = state.actionLog.filter(isValidAction);
    }
  } catch (error) {
    console.warn("Could not restore saved PixelReplay state.", error);
  }
}

function updateControls() {
  undoButton.disabled = replaying || undoStack.length === 0;
  redoButton.disabled = replaying || redoStack.length === 0;
  replayButton.disabled = replaying || actionLog.length === 0;
  clearButton.disabled = replaying;
  paintToolButton.disabled = replaying;
  eraserToolButton.disabled = replaying;
  customColorInput.disabled = replaying;
  paletteElement.querySelectorAll("button").forEach((button) => {
    button.disabled = replaying;
  });
  gridElement.classList.toggle("replaying", replaying);
}

function applyChangesForward(changes) {
  changes.forEach((change) => setPixel(change.index, change.after));
  updateCellCount();
}

function applyChangesBackward(changes) {
  [...changes].reverse().forEach((change) => setPixel(change.index, change.before));
  updateCellCount();
}

function recordAction(action) {
  undoStack.push(action);
  redoStack = [];
  actionLog.push(action);
  persistState();
  updateControls();
}

function undo() {
  if (replaying || undoStack.length === 0) return;
  const action = undoStack.pop();
  redoStack.push(action);
  actionLog.pop();

  if (action.type === "clear") {
    applyChangesBackward(action.changes);
  } else {
    applyChangesBackward(action.changes);
  }

  persistState();
  setStatus("Undo");
  updateControls();
}

function redo() {
  if (replaying || redoStack.length === 0) return;
  const action = redoStack.pop();
  undoStack.push(action);
  actionLog.push(action);

  if (action.type === "clear") {
    applyChangesForward(action.changes.map((change) => ({ ...change, after: null })));
  } else {
    applyChangesForward(action.changes);
  }

  persistState();
  setStatus("Redo");
  updateControls();
}

function getIndexFromEvent(event) {
  const target = document.elementFromPoint(event.clientX, event.clientY);
  const pixel = target && target.closest(".pixel");
  if (!pixel || !gridElement.contains(pixel)) return null;
  return Number(pixel.dataset.index);
}

function paintStrokeCell(index) {
  const after = activeTool === "eraser" ? null : selectedColor;
  const before = pixels[index];
  if (before === after) return;

  setPixel(index, after);

  if (!activeStroke.changes.has(index)) {
    activeStroke.changes.set(index, { index, before, after });
  } else {
    activeStroke.changes.get(index).after = after;
  }
  updateCellCount();
}

function getLineIndices(startIndex, endIndex) {
  let x0 = startIndex % GRID_SIZE;
  let y0 = Math.floor(startIndex / GRID_SIZE);
  const x1 = endIndex % GRID_SIZE;
  const y1 = Math.floor(endIndex / GRID_SIZE);
  const dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let error = dx + dy;
  const indices = [];

  while (true) {
    indices.push(y0 * GRID_SIZE + x0);
    if (x0 === x1 && y0 === y1) break;
    const doubledError = 2 * error;
    if (doubledError >= dy) {
      error += dy;
      x0 += sx;
    }
    if (doubledError <= dx) {
      error += dx;
      y0 += sy;
    }
  }
  return indices;
}

function beginStroke(event) {
  if (replaying || event.button !== 0) return;
  const index = getIndexFromEvent(event);
  if (index === null) return;

  event.preventDefault();
  activeStroke = {
    changes: new Map(),
    lastIndex: index
  };
  try {
    gridElement.setPointerCapture(event.pointerId);
  } catch (error) {
    // Pointer capture is an enhancement; window-level pointerup still ends the stroke.
  }
  paintStrokeCell(index);
}

function continueStroke(event) {
  if (!activeStroke) return;
  const index = getIndexFromEvent(event);
  if (index === null) return;
  if (index === activeStroke.lastIndex) return;

  getLineIndices(activeStroke.lastIndex, index).forEach(paintStrokeCell);
  activeStroke.lastIndex = index;
}

function finishStroke() {
  if (!activeStroke) return;
  const changes = [...activeStroke.changes.values()].filter((change) => change.before !== change.after);
  activeStroke = null;

  if (changes.length > 0) {
    recordAction({ type: "paint", changes });
  }
}

function clearBoard() {
  if (replaying) return;

  const changes = pixels
    .map((color, index) => ({ index, before: color, after: null }))
    .filter((change) => change.before !== null);

  if (changes.length === 0) {
    pixels.fill(null);
    renderBoard();
    persistState();
    setStatus("Board clear");
    updateControls();
    return;
  }

  changes.forEach((change) => setPixel(change.index, null));
  recordAction({ type: "clear", changes });
  updateCellCount();
  setStatus("Board clear");
}

function stopReplay() {
  replayRunId += 1;
  replaying = false;
  updateControls();
  setStatus("Replay stopped");
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function replay() {
  if (replaying || actionLog.length === 0) return;

  replaying = true;
  const runId = ++replayRunId;
  pixels.fill(null);
  renderBoard();
  setStatus("Replaying...", true);
  updateControls();

  for (const action of actionLog) {
    if (!replaying || runId !== replayRunId) return;

    if (action.type === "clear") {
      pixels.fill(null);
      renderBoard();
      await wait(Math.max(35, 220 / replaySpeed));
      continue;
    }

    for (const change of action.changes) {
      if (!replaying || runId !== replayRunId) return;
      setPixel(change.index, change.after);
      updateCellCount();
      await wait(Math.max(12, 90 / replaySpeed));
    }
  }

  if (!replaying || runId !== replayRunId) return;
  replaying = false;
  persistState();
  setStatus("Replay complete");
  updateControls();
}

function setActiveTool(tool) {
  if (replaying) return;
  activeTool = tool;
  paintToolButton.classList.toggle("active", tool === "paint");
  eraserToolButton.classList.toggle("active", tool === "eraser");
  paintToolButton.setAttribute("aria-pressed", String(tool === "paint"));
  eraserToolButton.setAttribute("aria-pressed", String(tool === "eraser"));
  setStatus(tool === "eraser" ? "Eraser" : "Brush");
}

createGrid();
loadState();
renderBoard();
updateControls();

gridElement.addEventListener("pointerdown", beginStroke);
gridElement.addEventListener("pointermove", continueStroke);
window.addEventListener("pointerup", finishStroke);
window.addEventListener("pointercancel", finishStroke);
gridElement.addEventListener("dragstart", (event) => event.preventDefault());

paletteElement.addEventListener("click", (event) => {
  const swatch = event.target.closest(".color-swatch");
  if (!swatch || replaying) return;
  selectedColor = swatch.dataset.color;
  customColorInput.value = selectedColor;
  paletteElement.querySelectorAll(".color-swatch").forEach((button) => button.classList.remove("active"));
  swatch.classList.add("active");
  setActiveTool("paint");
});

customColorInput.addEventListener("input", () => {
  if (replaying) return;
  selectedColor = customColorInput.value;
  paletteElement.querySelectorAll(".color-swatch").forEach((button) => button.classList.remove("active"));
  setActiveTool("paint");
});

paintToolButton.addEventListener("click", () => setActiveTool("paint"));
eraserToolButton.addEventListener("click", () => setActiveTool("eraser"));
undoButton.addEventListener("click", undo);
redoButton.addEventListener("click", redo);
clearButton.addEventListener("click", clearBoard);
replayButton.addEventListener("click", replay);

document.querySelector(".speed-buttons").addEventListener("click", (event) => {
  const button = event.target.closest("[data-speed]");
  if (!button) return;
  replaySpeed = Number(button.dataset.speed);
  document.querySelectorAll(".speed-buttons button").forEach((speedButton) => {
    const active = speedButton === button;
    speedButton.classList.toggle("active", active);
    speedButton.setAttribute("aria-pressed", String(active));
  });
  setStatus(`${replaySpeed}x replay speed`);
});

window.addEventListener("keydown", (event) => {
  if (!(event.ctrlKey || event.metaKey)) return;
  const key = event.key.toLowerCase();
  if (key === "z") {
    event.preventDefault();
    undo();
  } else if (key === "y") {
    event.preventDefault();
    redo();
  }
});
