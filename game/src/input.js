// Keyboard and mouse input, with edge-triggered presses for start/pause.
export function createInput(canvas) {
  const input = {
    thrust: false, left: false, right: false, brake: false,
    startPressed: false, pausePressed: false, restartPressed: false, mutePressed: false,
    mouse: { x: 0, y: 0, clicked: false },
  };
  const keys = new Set();
  const apply = () => {
    input.thrust = keys.has('KeyW') || keys.has('ArrowUp');
    input.left = keys.has('KeyA') || keys.has('ArrowLeft');
    input.right = keys.has('KeyD') || keys.has('ArrowRight');
    input.brake = keys.has('KeyS') || keys.has('ArrowDown');
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'Enter') input.startPressed = true;
    if (e.code === 'KeyP') input.pausePressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    if (e.code === 'KeyM') input.mutePressed = true;
    apply();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); apply(); });
  window.addEventListener('blur', () => { keys.clear(); apply(); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left; input.mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('pointerdown', () => { input.mouse.clicked = true; input.startPressed = true; });
  return input;
}

export function consumeEdges(input) {
  const edges = { start: input.startPressed, pause: input.pausePressed, restart: input.restartPressed, mute: input.mutePressed };
  input.startPressed = false; input.pausePressed = false; input.restartPressed = false; input.mutePressed = false;
  input.mouse.clicked = false;
  return edges;
}
