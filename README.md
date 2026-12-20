# PixelReplay

PixelReplay is a vanilla HTML, CSS, and JavaScript 16x16 pixel art studio. It supports brush and eraser tools, drag painting, undo/redo, animated replay, replay speeds, clearing, and localStorage persistence.

## Run

Visit `https://pixelreplay-gilt.vercel.app/`.

## Controls

- Click or drag on the grid to paint.
- Choose a palette color or use the custom color picker.
- Select the eraser to remove pixels.
- Use **Undo** / **Redo**, or `Ctrl+Z` / `Ctrl+Y`.
- Choose **1x**, **2x**, or **4x** replay speed.
- Use **Clear Board** to clear the artwork and history.

## Screenshot

### 1. PixelReplay interface
![PixelReplay interface](Screenshots/0.png)

### 2. Brush
![Brush](Screenshots/1.png)

### 3. Undo
![Undo](Screenshots/2.png)

### 4. Redo
![Redo](Screenshots/3.png)

### 5. Board Clear
![Board Clear](Screenshots/4.png)

### 6. Replaying
![Replaying](Screenshots/5.png)


## Implementation answers

### 01 - What does a drag push to undoStack?

`finishStroke()` is called once the pointer is released. It gathers the final changes from the active stroke map and pushes one action object:

```javascript
{
  type: "paint",
  changes: [
    { index, before, after },
    // one entry per distinct painted cell
  ]
}
```

This happens in `recordAction()` and is therefore one undo step for the entire continuous drag. `paintStrokeCell()` stores the original `before` color the first time a cell is visited. Later visits update only `after` for that cell. `finishStroke()` removes entries whose `before` and `after` colors are the same, so revisiting a cell cannot overwrite its original undo value or create a net-zero change.

### 02 - Does replay read undoStack or a separate log?

Replay reads the separate `actionLog` array. Paint actions are recorded chronologically there, while `undoStack` and `redoStack` manage history navigation. Undo removes the matching action from `actionLog`; redo adds it back.

`replay()` starts by clearing the rendered board, then iterates `actionLog` in order. Each paint action applies its changes sequentially, and clear actions blank the board at their correct point in the timeline.

The speed buttons update `replaySpeed`; `wait()` uses that value for each replay delay, so 2x and 4x take effect. While replaying, paint, eraser, palette, custom color, undo, redo, and clear controls are disabled, preventing edits to the board. The replay loop uses `replayRunId` to ensure stale replay timers cannot resume a replay that was stopped.
