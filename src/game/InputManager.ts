import { Direction } from './data/types';

/**
 * Cardinal-only input handler. Guarantees zero diagonal movement,
 * deterministic key-priority stack, and clean reset on blur.
 */
export class InputManager {
  private directionStack: Direction[] = [];
  private interactQueued = false;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private enabled = true;

  public onToggleMap?: () => void;
  public onToggleHelp?: () => void;
  public onTogglePause?: () => void;
  public onToggleInventory?: () => void;
  public onToggleQuests?: () => void;
  public onUseDecoy?: () => void;

  constructor() {
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.clearHeld.bind(this);
  }

  public attach() {
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
  }

  public detach() {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.clearHeld();
    }
  }

  public clearHeld() {
    this.directionStack = [];
    this.interactQueued = false;
  }

  private mapKeyToDirection(code: string): Direction | null {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        return 'up';
      case 'KeyS':
      case 'ArrowDown':
        return 'down';
      case 'KeyA':
      case 'ArrowLeft':
        return 'left';
      case 'KeyD':
      case 'ArrowRight':
        return 'right';
      default:
        return null;
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    const dir = this.mapKeyToDirection(e.code);
    if (dir) {
      e.preventDefault();
      if (!this.enabled) return;
      if (!this.directionStack.includes(dir)) {
        this.directionStack.push(dir);
      }
      return;
    }

    if (e.repeat) return;

    if (e.code === 'KeyE') {
      if (!this.enabled) return;
      e.preventDefault();
      this.interactQueued = true;
    } else if (e.code === 'KeyM') {
      e.preventDefault();
      this.onToggleMap?.();
    } else if (e.code === 'KeyH') {
      e.preventDefault();
      this.onToggleHelp?.();
    } else if (e.code === 'KeyI' || e.code === 'Tab') {
      e.preventDefault();
      this.onToggleInventory?.();
    } else if (e.code === 'KeyQ') {
      e.preventDefault();
      this.onToggleQuests?.();
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      this.onUseDecoy?.();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      this.onTogglePause?.();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    const dir = this.mapKeyToDirection(e.code);
    if (dir) {
      this.directionStack = this.directionStack.filter((d) => d !== dir);
    }
  }

  /** Returns the single active cardinal direction (most recently pressed held key) */
  public getHeldDirection(): Direction | null {
    if (!this.enabled || this.directionStack.length === 0) return null;
    return this.directionStack[this.directionStack.length - 1];
  }

  public consumeInteract(): boolean {
    if (!this.interactQueued) return false;
    this.interactQueued = false;
    return true;
  }

  /** Virtual touch/on-screen button helpers */
  public pressDirection(dir: Direction) {
    if (!this.enabled) return;
    if (!this.directionStack.includes(dir)) {
      this.directionStack.push(dir);
    }
  }

  public releaseDirection(dir: Direction) {
    this.directionStack = this.directionStack.filter((d) => d !== dir);
  }

  public triggerInteract() {
    if (!this.enabled) return;
    this.interactQueued = true;
  }
}
