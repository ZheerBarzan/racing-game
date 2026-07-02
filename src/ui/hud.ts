import type { RacingState } from "../game/simulation/state";

export class RacingHud {
  private readonly root: HTMLElement;
  private lastMarkup = "";

  constructor(root: HTMLElement) {
    this.root = root;
  }

  update(state: RacingState): void {
    const speedKmh = Math.round((state.speed / 7) * 1.60934);
    const markup = `
      <div class="hud__top">
        ${stat("Score", state.score.toString().padStart(5, "0"))}
        ${stat("Speed", `${speedKmh} km/h`)}
        ${stat("Best", state.bestScore.toString().padStart(5, "0"))}
      </div>
      <div class="hud__center">
        ${
          state.crashed
            ? `<div class="hud__message">
                <h1 class="hud__title">Crash!</h1>
                <p class="hud__subtitle">Press any arrow key or tap a control to restart</p>
              </div>`
            : ""
        }
      </div>
      <div class="hud__bottom">
        <div class="hud__hint">
          Arrows or touch controls steer <span class="hud__boost">/</span> up accelerates <span class="hud__boost">/</span> down brakes
        </div>
      </div>
    `;

    if (markup !== this.lastMarkup) {
      this.root.innerHTML = markup;
      this.lastMarkup = markup;
    }
  }
}

function stat(label: string, value: string): string {
  return `
    <div class="hud__stat">
      <span class="hud__label">${label}</span>
      <span class="hud__value">${value}</span>
    </div>
  `;
}
