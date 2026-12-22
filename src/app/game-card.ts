import { Component, input, output } from '@angular/core';
import { GameButtonComponent } from './game-button';
import { GameIconComponent } from './game-icon';

type GameId = 'shooting' | 'runner' | 'invaders' | 'pacman' | 'maze' | 'runGun';
type CardIcon = 'crosshair' | 'bolt' | 'alien' | 'pacman' | 'maze' | 'soldier';

@Component({
  imports: [GameButtonComponent, GameIconComponent],
  selector: 'app-game-card',
  template: `
    <article class="game-card">
      <div class="card-heading">
        <span
          class="game-card-icon"
          [class.runner-card-icon]="gameId() === 'runner'"
          [class.pacman-card-icon]="gameId() === 'pacman'"
          [class.run-gun-card-icon]="gameId() === 'runGun'"
          [class.maze-card-icon]="gameId() === 'maze'"
        >
          <app-icon [name]="icon()" />
        </span>
        <span class="game-card-badge">{{ badge() }}</span>
      </div>
      <h2>{{ title() }}</h2>
      <p tabindex="0">{{ description() }}</p>
      <app-button variant="compact" (clicked)="play.emit(gameId())">
        {{ actionLabel() }} <app-icon name="arrow" />
      </app-button>
    </article>
  `,
  styles: `
    :host {
      display: flex;
      height: 100%;
      min-width: 0;
    }

    .game-card {
      box-sizing: border-box;
      display: flex;
      min-width: 0;
      width: 100%;
      height: 100%;
      min-height: 0;
      flex-direction: column;
      padding: 24px;
      border: 1px solid var(--panel-border);
      border-radius: 18px;
      background: var(--panel);
      box-shadow: 0 16px 48px rgb(0 0 0 / 12%);
      transition: transform 180ms ease, border-color 180ms ease, background 180ms ease;
    }

    .game-card:hover {
      transform: translateY(-3px);
      border-color: rgb(103 232 249 / 36%);
    }

    .card-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 22px;
    }

    .game-card-icon {
      display: grid;
      width: 52px;
      height: 52px;
      place-items: center;
      border: 1px solid rgb(34 211 238 / 30%);
      border-radius: 15px;
      background: rgb(34 211 238 / 10%);
      color: var(--cyan);
      font-size: 25px;
    }

    .runner-card-icon {
      border-color: rgb(167 139 250 / 32%);
      background: rgb(139 92 246 / 10%);
      color: #a78bfa;
    }

    .pacman-card-icon {
      border-color: rgb(250 204 21 / 38%);
      background: rgb(250 204 21 / 12%);
      color: #facc15;
    }

    .maze-card-icon {
      border-color: rgb(129 140 248 / 38%);
      background: rgb(99 102 241 / 12%);
      color: #818cf8;
    }

    .run-gun-card-icon {
      border-color: rgb(251 113 133 / 38%);
      background: rgb(244 63 94 / 12%);
      color: #fb7185;
    }

    .game-card-badge {
      padding: 6px 9px;
      border: 1px solid var(--panel-border);
      border-radius: 999px;
      color: var(--muted);
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 9px;
      letter-spacing: 0.1em;
    }

    h2 {
      margin: 0 0 8px;
      color: var(--text);
      font-size: 20px;
      font-weight: 650;
      letter-spacing: -0.02em;
    }

    p {
      flex: 1;
      min-height: 0;
      margin: 0 0 22px;
      color: var(--muted);
      font-size: 13px;
      line-height: 1.65;
      overflow-x: hidden;
      overflow-y: auto;
      scrollbar-width: none;
    }

    p::-webkit-scrollbar {
      display: none;
    }

    p:focus-visible {
      outline: 2px solid var(--cyan);
      outline-offset: 2px;
      border-radius: 4px;
    }

    app-button {
      align-self: flex-start;
    }

    @media (max-width: 640px) {
      .game-card {
        padding: 10px;
      }

      .card-heading {
        align-items: flex-start;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 9px;
      }

      .game-card-icon {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        font-size: 17px;
      }

      .game-card-badge {
        max-width: 100%;
        padding: 0;
        border: 0;
        border-radius: 0;
        font-size: 7px;
        letter-spacing: 0.035em;
        overflow-wrap: anywhere;
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }

      h2 {
        margin-bottom: 6px;
        font-size: 12px;
        overflow-wrap: anywhere;
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }

      p {
        margin-bottom: 10px;
        font-size: 10px;
        line-height: 1.4;
        overflow-wrap: anywhere;
      }
    }

    @media (max-height: 520px) {
      .game-card {
        padding: 10px;
      }

      .card-heading {
        flex-direction: row;
        gap: 6px;
        margin-bottom: 6px;
      }

      .game-card-icon {
        width: 30px;
        height: 30px;
        flex: 0 0 30px;
      }

      .game-card-badge {
        font-size: 7px;
      }

      h2 {
        margin-bottom: 6px;
        font-size: 12px;
      }

      p {
        display: none;
      }
    }
  `,
})
export class GameCardComponent {
  readonly gameId = input.required<GameId>();
  readonly icon = input.required<CardIcon>();
  readonly badge = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly actionLabel = input.required<string>();
  readonly play = output<GameId>();
}
