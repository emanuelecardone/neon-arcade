import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { GameButtonComponent } from './game-button';
import { GameIconComponent } from './game-icon';

type Language = 'en' | 'it';
type Theme = 'dark' | 'light';
type MazePhase = 'ready' | 'playing' | 'cleared' | 'complete';
type Direction = 'up' | 'down' | 'left' | 'right';

const mazeCopy = {
  en: {
    eyebrow: 'NEON ARCADE / THE MAZE',
    title: 'Labyrinth',
    level: 'LEVEL',
    moves: 'MOVES',
    unlocked: 'UNLOCKED',
    ready: 'READY',
    playing: 'FIND THE EXIT',
    cleared: 'EXIT FOUND',
    complete: 'ALL LEVELS CLEARED',
    readyTitle: 'Find your way out.',
    readyText: 'Reach the glowing exit. No timer—take the route at your own pace.',
    clearedTitle: 'Level cleared!',
    clearedText: 'The next maze is a little more complex.',
    completeTitle: 'You mastered the maze.',
    completeText: 'All 50 levels are complete. Ready to start again?',
    start: 'Start maze',
    next: 'Next level',
    restart: 'Start again',
    back: 'All games',
    keyHint: 'MOVE: W A S D',
    touchHint: 'USE THE ARROW BUTTONS TO MOVE',
    controlsLabel: 'Maze movement controls',
    up: 'Move up',
    down: 'Move down',
    left: 'Move left',
    right: 'Move right',
    canvasLabel: 'Maze game. Find the exit marked in green.',
  },
  it: {
    eyebrow: 'NEON ARCADE / IL LABIRINTO',
    title: 'Labirinto',
    level: 'LIVELLO',
    moves: 'MOSSE',
    unlocked: 'SBLOCCATO',
    ready: 'PRONTO',
    playing: 'TROVA L’USCITA',
    cleared: 'USCITA TROVATA',
    complete: 'TUTTI I LIVELLI SUPERATI',
    readyTitle: 'Trova la via d’uscita.',
    readyText: 'Raggiungi l’uscita verde. Nessun timer: scegli il percorso con calma.',
    clearedTitle: 'Livello superato!',
    clearedText: 'Il prossimo labirinto sarà un po’ più complesso.',
    completeTitle: 'Hai dominato il labirinto.',
    completeText: 'Hai completato tutti e 50 i livelli. Vuoi ricominciare?',
    start: 'Inizia il labirinto',
    next: 'Livello successivo',
    restart: 'Ricomincia',
    back: 'Tutti i giochi',
    keyHint: 'MUOVITI: W A S D',
    touchHint: 'USA LE FRECCE PER MUOVERTI',
    controlsLabel: 'Comandi per muoversi nel labirinto',
    up: 'Muovi in alto',
    down: 'Muovi in basso',
    left: 'Muovi a sinistra',
    right: 'Muovi a destra',
    canvasLabel: 'Gioco del labirinto. Trova l’uscita indicata in verde.',
  },
} as const;

const movement: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

@Component({
  host: {
    '(window:keydown)': 'handleKeyDown($event)',
  },
  imports: [GameButtonComponent, GameIconComponent],
  selector: 'app-maze-game',
  templateUrl: './maze-game.html',
  styleUrl: './maze-game.css',
})
export class MazeGameComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private resizeObserver: ResizeObserver | undefined;

  readonly language = input<Language>('en');
  readonly theme = input<Theme>('dark');
  readonly back = output<void>();

  protected readonly copy = computed(() => mazeCopy[this.language()]);
  protected readonly phase = signal<MazePhase>('ready');
  protected readonly currentLevel = signal(this.loadLevel());
  protected readonly highestLevel = signal(this.currentLevel());
  protected readonly moves = signal(0);
  protected readonly touchInput = window.matchMedia('(pointer: coarse)').matches;

  private maze: boolean[][] = [];
  private player = { x: 1, y: 1 };
  private exit = { x: 0, y: 0 };

  constructor() {
    afterNextRender(() => {
      const canvas = this.canvasRef()?.nativeElement;
      if (!canvas || typeof ResizeObserver === 'undefined') {
        return;
      }

      this.resizeObserver = new ResizeObserver(() => this.drawMaze());
      this.resizeObserver.observe(canvas);
    });
    this.destroyRef.onDestroy(() => this.resizeObserver?.disconnect());
  }

  protected startLevel(): void {
    const level = this.currentLevel();
    const size = 11 + Math.floor((level - 1) / 10) * 2;
    this.maze = this.generateMaze(size);
    this.player = { x: 1, y: 1 };
    this.exit = { x: size - 2, y: size - 2 };
    this.moves.set(0);
    this.phase.set('playing');
    this.drawMaze();
    window.requestAnimationFrame(() => this.drawMaze());
    this.canvasRef()?.nativeElement.focus({ preventScroll: true });
  }

  protected nextLevel(): void {
    if (this.currentLevel() >= 50) {
      return;
    }

    const next = this.currentLevel() + 1;
    this.currentLevel.set(next);
    this.highestLevel.set(Math.max(this.highestLevel(), next));
    try {
      window.localStorage.setItem('labyrinth-level', String(next));
    } catch (error) {
      console.warn('Could not save the unlocked labyrinth level.', error);
    }
    this.startLevel();
  }

  protected restart(): void {
    this.currentLevel.set(1);
    this.startLevel();
  }

  protected handleKeyDown(event: KeyboardEvent): void {
    if (this.phase() !== 'playing') {
      return;
    }

    const target = event.target;
    if (
      target instanceof HTMLElement &&
      target.closest('button, a, input, textarea, select, [role="button"]')
    ) {
      return;
    }

    const direction = this.directionForKey(event.key.toLowerCase());
    if (!direction) {
      return;
    }
    event.preventDefault();
    this.move(direction);
  }

  protected moveWithTouch(direction: Direction, event: PointerEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLButtonElement).setPointerCapture(event.pointerId);
    this.move(direction);
  }

  private move(direction: Direction): void {
    if (this.phase() !== 'playing') {
      return;
    }

    const delta = movement[direction];
    const nextX = this.player.x + delta.x;
    const nextY = this.player.y + delta.y;
    if (this.maze[nextY]?.[nextX] !== false) {
      return;
    }

    this.player = { x: nextX, y: nextY };
    this.moves.update((moves) => moves + 1);
    if (this.player.x === this.exit.x && this.player.y === this.exit.y) {
      if (this.currentLevel() === 50) {
        this.phase.set('complete');
      } else {
        this.phase.set('cleared');
        this.highestLevel.set(Math.max(this.highestLevel(), this.currentLevel() + 1));
        try {
          window.localStorage.setItem(
            'labyrinth-level',
            String(this.highestLevel()),
          );
        } catch (error) {
          console.warn('Could not save the unlocked labyrinth level.', error);
        }
      }
    }
    this.drawMaze();
  }

  private generateMaze(size: number): boolean[][] {
    const grid = Array.from({ length: size }, () => Array<boolean>(size).fill(true));
    const stack = [{ x: 1, y: 1 }];
    grid[1][1] = false;

    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const options = [
        { x: current.x, y: current.y - 2 },
        { x: current.x, y: current.y + 2 },
        { x: current.x - 2, y: current.y },
        { x: current.x + 2, y: current.y },
      ].filter(
        ({ x, y }) =>
          x > 0 && y > 0 && x < size - 1 && y < size - 1 && grid[y][x],
      );

      if (options.length === 0) {
        stack.pop();
        continue;
      }

      const next = options[Math.floor(Math.random() * options.length)];
      grid[(current.y + next.y) / 2][(current.x + next.x) / 2] = false;
      grid[next.y][next.x] = false;
      stack.push(next);
    }

    return grid;
  }

  private drawMaze(): void {
    const canvas = this.canvasRef()?.nativeElement;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || this.maze.length === 0) {
      return;
    }

    const bounds = canvas.getBoundingClientRect();
    const width = bounds.width;
    const height = bounds.height;
    if (!width || !height) {
      return;
    }

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const size = this.maze.length;
    const cell = Math.min((width - 20) / size, (height - 20) / size);
    const offsetX = (width - cell * size) / 2;
    const offsetY = (height - cell * size) / 2;
    const light = this.theme() === 'light';
    context.fillStyle = light ? '#aeb9c4' : '#07101b';
    context.fillRect(0, 0, width, height);

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (!this.maze[y][x]) {
          continue;
        }
        context.fillStyle = light ? '#455f75' : '#123a59';
        context.fillRect(offsetX + x * cell + 1, offsetY + y * cell + 1, cell - 2, cell - 2);
        context.strokeStyle = light ? '#005c6b' : '#1c7193';
        context.lineWidth = 1;
        context.strokeRect(
          offsetX + x * cell + 1.5,
          offsetY + y * cell + 1.5,
          cell - 3,
          cell - 3,
        );
      }
    }

    context.fillStyle = '#4ade80';
    context.shadowColor = '#4ade80';
    context.shadowBlur = 12;
    context.fillRect(
      offsetX + this.exit.x * cell + cell * 0.2,
      offsetY + this.exit.y * cell + cell * 0.2,
      cell * 0.6,
      cell * 0.6,
    );
    context.shadowBlur = 0;

    context.fillStyle = '#facc15';
    context.beginPath();
    context.arc(
      offsetX + (this.player.x + 0.5) * cell,
      offsetY + (this.player.y + 0.5) * cell,
      cell * 0.34,
      0,
      Math.PI * 2,
    );
    context.fill();
  }

  private directionForKey(key: string): Direction | null {
    const keys: Record<string, Direction> = {
      w: 'up',
      arrowup: 'up',
      s: 'down',
      arrowdown: 'down',
      a: 'left',
      arrowleft: 'left',
      d: 'right',
      arrowright: 'right',
    };
    return keys[key] ?? null;
  }

  private loadLevel(): number {
    try {
      const saved = Number(window.localStorage.getItem('labyrinth-level') ?? 1);
      return Number.isFinite(saved) ? Math.min(50, Math.max(1, saved)) : 1;
    } catch (error) {
      console.warn('Could not load the unlocked labyrinth level.', error);
      return 1;
    }
  }
}
