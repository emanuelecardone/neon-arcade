import { Component, input } from '@angular/core';

@Component({
  selector: 'app-target',
  template: `
    <div
      class="target-marker"
      [style.left.%]="x()"
      [style.top.%]="y()"
      [style.width.px]="size()"
      [style.height.px]="size()"
      aria-hidden="true"
    >
      <span class="target-ring"></span>
      <span class="target-ring target-ring-inner"></span>
      <span class="target-core"></span>
    </div>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    .target-marker {
      position: absolute;
      display: grid;
      place-items: center;
      border: 1px solid rgb(251 113 133 / 80%);
      border-radius: 50%;
      background: rgb(244 63 94 / 8%);
      box-shadow: 0 0 24px rgb(244 63 94 / 22%), inset 0 0 16px rgb(244 63 94 / 12%);
      transform: translate(-50%, -50%);
      transition: left 100ms linear, top 100ms linear;
    }

    .target-ring {
      position: absolute;
      width: 68%;
      height: 68%;
      border: 1px solid rgb(251 113 133 / 70%);
      border-radius: 50%;
    }

    .target-ring-inner {
      width: 35%;
      height: 35%;
      border-color: rgb(253 164 175 / 90%);
    }

    .target-core {
      width: 10%;
      height: 10%;
      border-radius: 50%;
      background: #fda4af;
      box-shadow: 0 0 12px #fb7185;
    }
  `,
})
export class GameTargetComponent {
  readonly x = input.required<number>();
  readonly y = input.required<number>();
  readonly size = input.required<number>();
}
