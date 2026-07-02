import Phaser from "phaser";
import { createEmptyInput, type RacingInput } from "../../game/input/actions";
import { TextureKey } from "../../game/assets/manifest";
import { createRacingState, racingConfig, type RacingState } from "../../game/simulation/state";
import { updateRacingState } from "../../game/simulation/racing";
import { RacingHud } from "../../ui/hud";

type CursorKeys = Phaser.Types.Input.Keyboard.CursorKeys;

export class GameScene extends Phaser.Scene {
  private state: RacingState = createRacingState();
  private cursors!: CursorKeys;
  private hud!: RacingHud;
  private player!: Phaser.GameObjects.Image;
  private road!: Phaser.GameObjects.TileSprite;
  private grassLeft!: Phaser.GameObjects.TileSprite;
  private grassRight!: Phaser.GameObjects.TileSprite;
  private laneDashes: Phaser.GameObjects.TileSprite[] = [];
  private trafficSprites = new Map<number, Phaser.GameObjects.Image>();
  private crashSprite?: Phaser.GameObjects.Image;
  private restartRequested = false;

  constructor() {
    super("game");
  }

  create(): void {
    this.createTextures();
    this.createWorld();

    const keyboard = this.input.keyboard;

    if (!keyboard) {
      throw new Error("Keyboard input is unavailable.");
    }

    this.cursors = keyboard.createCursorKeys();
    keyboard.on("keydown", (event: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        this.restartRequested = true;
      }
    });

    const hudRoot = document.querySelector<HTMLElement>("#hud");

    if (!hudRoot) {
      throw new Error("HUD root was not found.");
    }

    this.hud = new RacingHud(hudRoot);
    this.hud.update(this.state);
  }

  update(_time: number, delta: number): void {
    const input = this.readInput();
    const wasCrashed = this.state.crashed;

    this.state = updateRacingState(this.state, input, Math.min(delta / 1000, 0.04));

    if (!wasCrashed && this.state.crashed) {
      this.cameras.main.shake(150, 0.01);
      this.showCrash();
    }

    if (wasCrashed && !this.state.crashed) {
      this.crashSprite?.destroy();
      this.crashSprite = undefined;
    }

    this.renderState();
    this.hud.update(this.state);
  }

  private readInput(): RacingInput {
    const restart = this.restartRequested;
    this.restartRequested = false;

    return {
      ...createEmptyInput(),
      left: this.cursors.left.isDown,
      right: this.cursors.right.isDown,
      accelerate: this.cursors.up.isDown,
      brake: this.cursors.down.isDown,
      restart,
    };
  }

  private createWorld(): void {
    this.grassLeft = this.add.tileSprite(48, 320, 96, 640, TextureKey.GrassTile);
    this.grassRight = this.add.tileSprite(432, 320, 96, 640, TextureKey.GrassTile);
    this.road = this.add.tileSprite(240, 320, 288, 640, TextureKey.RoadTile);

    this.add.rectangle(racingConfig.roadLeft - 4, 320, 8, 640, 0xf0d56b);
    this.add.rectangle(racingConfig.roadRight + 4, 320, 8, 640, 0xf0d56b);

    for (const x of [180, 252, 324]) {
      this.laneDashes.push(this.add.tileSprite(x, 320, 8, 720, TextureKey.LaneDash));
    }

    this.player = this.add.image(this.state.player.x, this.state.player.y, TextureKey.PlayerCar);
    this.player.setDepth(10);
  }

  private renderState(): void {
    this.road.tilePositionY = -this.state.roadScroll;
    this.grassLeft.tilePositionY = -this.state.roadScroll * 0.5;
    this.grassRight.tilePositionY = -this.state.roadScroll * 0.5;

    for (const dash of this.laneDashes) {
      dash.tilePositionY = -this.state.roadScroll;
    }

    this.player.setPosition(this.state.player.x, this.state.player.y);
    this.player.setAngle((Number(this.cursors.right.isDown) - Number(this.cursors.left.isDown)) * 6);

    const liveIds = new Set<number>();

    for (const car of this.state.traffic) {
      liveIds.add(car.id);

      let sprite = this.trafficSprites.get(car.id);

      if (!sprite) {
        sprite = this.add.image(car.x, car.y, this.textureForTraffic(car.variant));
        sprite.setDepth(8);
        this.trafficSprites.set(car.id, sprite);
      }

      sprite.setPosition(car.x, car.y);
    }

    for (const [id, sprite] of this.trafficSprites) {
      if (!liveIds.has(id)) {
        sprite.destroy();
        this.trafficSprites.delete(id);
      }
    }

    if (this.crashSprite) {
      this.crashSprite.setPosition(this.state.crashX, this.state.crashY);
      this.crashSprite.setAngle(this.crashSprite.angle + 4);
    }
  }

  private showCrash(): void {
    this.crashSprite?.destroy();
    this.crashSprite = this.add.image(this.state.crashX, this.state.crashY, TextureKey.Explosion);
    this.crashSprite.setDepth(20);
    this.tweens.add({
      targets: this.crashSprite,
      scale: { from: 0.8, to: 1.5 },
      alpha: { from: 1, to: 0.55 },
      duration: 220,
      yoyo: true,
      repeat: 1,
    });
  }

  private textureForTraffic(variant: number): string {
    return [TextureKey.TrafficBlue, TextureKey.TrafficRed, TextureKey.TrafficYellow][variant] ?? TextureKey.TrafficBlue;
  }

  private createTextures(): void {
    this.createCarTexture(TextureKey.PlayerCar, 0x2fb4ff, 0xffffff, 0x145d8f);
    this.createCarTexture(TextureKey.TrafficBlue, 0x536dfe, 0xdde7ff, 0x1e2f8f);
    this.createCarTexture(TextureKey.TrafficRed, 0xff4d4d, 0xffe1d8, 0x951f1f);
    this.createCarTexture(TextureKey.TrafficYellow, 0xffce3a, 0x382d12, 0xb77717);
    this.createRoadTexture();
    this.createGrassTexture();
    this.createLaneDashTexture();
    this.createExplosionTexture();
  }

  private createCarTexture(key: string, body: number, window: number, shade: number): void {
    const graphics = this.make.graphics({ x: 0, y: 0 }, false);

    graphics.fillStyle(0x111111);
    graphics.fillRect(4, 4, 24, 44);
    graphics.fillStyle(shade);
    graphics.fillRect(8, 0, 16, 52);
    graphics.fillStyle(body);
    graphics.fillRect(5, 5, 22, 42);
    graphics.fillRect(9, 1, 14, 8);
    graphics.fillRect(9, 43, 14, 8);
    graphics.fillStyle(window);
    graphics.fillRect(9, 10, 14, 9);
    graphics.fillRect(9, 29, 14, 8);
    graphics.fillStyle(0x111111);
    graphics.fillRect(2, 10, 4, 10);
    graphics.fillRect(26, 10, 4, 10);
    graphics.fillRect(2, 32, 4, 10);
    graphics.fillRect(26, 32, 4, 10);
    graphics.fillStyle(0xffffbf);
    graphics.fillRect(7, 4, 6, 3);
    graphics.fillRect(19, 4, 6, 3);
    graphics.generateTexture(key, 32, 52);
    graphics.destroy();
  }

  private createRoadTexture(): void {
    const graphics = this.make.graphics({ x: 0, y: 0 }, false);

    graphics.fillStyle(0x242931);
    graphics.fillRect(0, 0, 96, 96);
    graphics.fillStyle(0x2d333d);
    graphics.fillRect(0, 0, 96, 6);
    graphics.fillRect(0, 48, 96, 4);
    graphics.fillStyle(0x1e232a);
    graphics.fillRect(10, 20, 12, 4);
    graphics.fillRect(68, 74, 16, 4);
    graphics.generateTexture(TextureKey.RoadTile, 96, 96);
    graphics.destroy();
  }

  private createGrassTexture(): void {
    const graphics = this.make.graphics({ x: 0, y: 0 }, false);

    graphics.fillStyle(0x2f743b);
    graphics.fillRect(0, 0, 64, 64);
    graphics.fillStyle(0x235c30);
    graphics.fillRect(8, 8, 8, 8);
    graphics.fillRect(40, 26, 10, 10);
    graphics.fillStyle(0x3f8d4a);
    graphics.fillRect(24, 44, 8, 8);
    graphics.fillRect(50, 6, 6, 6);
    graphics.generateTexture(TextureKey.GrassTile, 64, 64);
    graphics.destroy();
  }

  private createLaneDashTexture(): void {
    const graphics = this.make.graphics({ x: 0, y: 0 }, false);

    graphics.fillStyle(0xf4f0c0);
    graphics.fillRect(0, 0, 8, 44);
    graphics.generateTexture(TextureKey.LaneDash, 8, 96);
    graphics.destroy();
  }

  private createExplosionTexture(): void {
    const graphics = this.make.graphics({ x: 0, y: 0 }, false);

    graphics.fillStyle(0xfff17a);
    graphics.fillRect(20, 0, 16, 56);
    graphics.fillRect(0, 20, 56, 16);
    graphics.fillStyle(0xff8a3d);
    graphics.fillRect(10, 10, 36, 36);
    graphics.fillStyle(0xe12c2c);
    graphics.fillRect(18, 18, 20, 20);
    graphics.generateTexture(TextureKey.Explosion, 56, 56);
    graphics.destroy();
  }
}
