PixelReplay — 16×16 Pixel Art Studio with Time-Lapse Replay
Build a DOM-grid pixel art studio in Vanilla JavaScript featuring click-and-drag painting, a proper branching Undo/Redo stack, and an animated Time-Lapse Replay that redraws your artwork stroke by stroke.

▣
—
01_GOALS.TXT
—
□
×
Master event delegation on a dynamic 16×16 CSS Grid without attaching hundreds of individual event listeners.
Implement a clean Undo / Redo history stack that clears the redo branch whenever a new edit is made.
Practice pointer state tracking (pointerdown, pointermove, pointerup) for smooth click-and-drag painting.
Animate recorded action logs sequentially using timers or requestAnimationFrame.
▣
—
02_REQUIREMENTS.TXT
—
□
×
You should create a browser-based 16×16 pixel art editor using pure DOM elements (no HTML5 Canvas required). The application should have the following features:

16×16 Interactive Grid
Support both single-click and click-and-drag painting with a selectable color palette, custom color picker, and Eraser tool.

Undo & Redo Stack
Provide Undo/Redo controls (with Ctrl+Z / Ctrl+Y keyboard shortcuts) that group a continuous drag stroke or individual cell edits cleanly and clear the redo history when a new edit occurs after undoing.

Time-Lapse Replay Mode
Clear the board and replay every recorded paint action in chronological order with configurable speed (1x, 2x, 4x) while disabling user edits during playback.

Clear Board & Persistence
Auto-save the current canvas state and action history to localStorage so refreshing the page preserves the artwork.

▣
—
03_TECHNICAL_DETAILS.MD
—
□
×
For this project, you must use only Vanilla HTML, CSS, and JavaScript. Attach pointer listeners to the parent grid container using event delegation rather than adding 256 separate listeners.

To manage an Undo/Redo history stack cleanly, here is a basic pattern you can adapt:

TERMINAL · javascript

Copy
const undoStack = [];
let redoStack = [];

function recordAction(action) {
  undoStack.push(action);
  redoStack = []; // Clear redo branch on new edit
}

function undo() {
  if (undoStack.length === 0) return null;
  const action = undoStack.pop();
  redoStack.push(action);
  return action;
}
No external drawing libraries or UI frameworks are permitted. Keep pointer state clean even if the user releases the mouse button outside the grid.

▣
—
04_TECH_STACK.TXT
—
□
×
HTML5: Semantic toolbar controls, color inputs, and a data-attributed 16×16 grid container.
CSS3: CSS Grid (grid-template-columns: repeat(16, 1fr)), user-select: none, and crisp active tool highlights.
JavaScript (ES6+): Event delegation, Pointer Events, Array stacks, setTimeout / requestAnimationFrame, and localStorage.
▣
—
05_README_QUESTIONS.MD
—
□
×
Include screenshots or a short screen recording of what you built in your repository's README.md, and answer the questions below (referencing your actual functions and code):
Question 01
When I drag across 5 cells in one go, what exact data are you pushing to undoStack? And if my mouse moves over the same cell twice during that drag, how do you make sure you don't overwrite its original color?

Question 02
For the replay feature, are you reading from undoStack or a separate log? Show me what happens in your code if I change the speed or hit Clear Board while a replay is running.

▣
—
USER_STORIES.CHK
0/11 DONE
—
□
×

Render a 16×16 interactive pixel grid using CSS Grid and Vanilla JS event delegation.

Support both click and click-and-drag painting smoothly, stopping cleanly if the pointer is released outside the grid.

Provide a color palette, custom <input type="color"> picker, and an Eraser tool.

Implement working Undo and Redo buttons (plus Ctrl+Z / Ctrl+Y shortcuts).

Clear the Redo stack automatically whenever the user paints a new pixel after undoing.

Record every paint action in order and implement a "Replay" button that animates the artwork from a blank grid.

Support at least 2 replay speeds (1x and 2x or 4x) and prevent editing while replay is active.

Persist the current artwork in localStorage across page reloads and include a "Clear Board" button.

(Optional) Add a Paint Bucket (Flood Fill) tool or Export to PNG button.

Validate the HTML, CSS, and JS code with zero console errors.

Document your Undo/Redo and Replay data structure, include screenshots or a short screen recording in the README, and deploy the live site.