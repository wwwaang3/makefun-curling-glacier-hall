export class InputController {
  constructor(domElement, handlers) {
    this.domElement = domElement;
    this.handlers = handlers;
    this.keys = new Set();
    this.pointerSweeping = false;
    this.draggingAim = false;
    this.lastX = 0;

    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);
    this.onPointerDown = this.handlePointerDown.bind(this);
    this.onPointerMove = this.handlePointerMove.bind(this);
    this.onPointerUp = this.handlePointerUp.bind(this);
    this.onWheel = this.handleWheel.bind(this);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    domElement.addEventListener('wheel', this.onWheel, { passive: false });
  }

  get isSweepingHeld() {
    return this.pointerSweeping || this.keys.has('Space');
  }

  getSteerInput() {
    const l = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const r = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    return l === r ? 0 : l ? -1 : 1;
  }

  handleKeyDown(ev) {
    this.handlers.onUserInteract?.();
    const code = ev.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) ev.preventDefault();
    if (this.keys.has(code)) return;
    this.keys.add(code);

    if (code === 'KeyQ') this.handlers.onSetTurn?.(-1);
    else if (code === 'KeyE') this.handlers.onSetTurn?.(1);
    else if (code === 'Enter' || code === 'KeyR') this.handlers.onPrimaryAction?.();
    else if (code === 'Digit1') this.handlers.onCameraMode?.('delivery');
    else if (code === 'Digit2') this.handlers.onCameraMode?.('sweep');
    else if (code === 'Digit3') this.handlers.onCameraMode?.('overhead');
    else if (code === 'Digit4') this.handlers.onCameraMode?.('score');
    else if (code === 'KeyM') this.handlers.onToggleMute?.();
    else if (code === 'KeyN') this.handlers.onNextOrReset?.();
  }

  handleKeyUp(ev) { this.keys.delete(ev.code); }

  handlePointerDown(ev) {
    this.handlers.onUserInteract?.();
    if (ev.button !== 0) return;
    if (this.handlers.isSliding?.()) this.pointerSweeping = true;
    else { this.draggingAim = true; this.lastX = ev.clientX; }
  }

  handlePointerMove(ev) {
    if (!this.draggingAim) return;
    const dx = ev.clientX - this.lastX;
    this.lastX = ev.clientX;
    this.handlers.onAdjustAim?.(dx * 0.0014);
  }

  handlePointerUp() {
    this.draggingAim = false;
    this.pointerSweeping = false;
  }

  handleWheel(ev) {
    if (this.handlers.isSliding?.()) return;
    ev.preventDefault();
    this.handlers.onUserInteract?.();
    this.handlers.onAdjustWeight?.(-ev.deltaY * 0.00045);
  }

  pollContinuous(dt) {
    if (this.handlers.isSliding?.()) return;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) this.handlers.onAdjustAim?.(-dt * 0.22);
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) this.handlers.onAdjustAim?.(dt * 0.22);
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) this.handlers.onAdjustWeight?.(dt * 0.34);
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) this.handlers.onAdjustWeight?.(-dt * 0.34);
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.domElement.removeEventListener('wheel', this.onWheel);
  }
}
