import type { GameObject } from './gameObject';
import type { ColorTheme } from './types/ColorTheme';
import type { VectorLike } from './types/VectorLike';

const lifetime = 500;

export class SkillEffect implements GameObject {
  private _size: number = 0;
  position: VectorLike;
  private _elapsed: number = 0;
  isDestroy: boolean = false;

  constructor(x: number, y: number) {
    this.position = { x, y };
  }

  update(deltaTime: number) {
    this._elapsed += deltaTime;
    this._size = (this._elapsed / lifetime) * 10;
    if (this._elapsed > lifetime) {
      this.isDestroy = true;
    }
  }

  render(ctx: CanvasRenderingContext2D, zoom: number, theme: ColorTheme) {
    ctx.save();
    const rate = this._elapsed / lifetime;
    ctx.globalAlpha = 1 - rate * rate;
    ctx.strokeStyle = theme.skillColor;
    ctx.lineWidth = 1 / zoom;
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this._size, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export class BombSplashEffect implements GameObject {
  private elapsed = 0;
  isDestroy = false;

  constructor(private readonly x: number, private readonly y: number, private readonly radius: number) {}

  update(deltaTime: number) {
    this.elapsed += deltaTime;
    this.isDestroy = this.elapsed >= 420;
  }

  render(ctx: CanvasRenderingContext2D, zoom: number) {
    const progress = Math.min(1, this.elapsed / 420);
    const reach = this.radius * (1 - (1 - progress) ** 2);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = '#ffd176';
    ctx.lineWidth = 2 / zoom;
    ctx.globalAlpha = 0.9 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, reach, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (i * 2 * Math.PI) / 10;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      ctx.moveTo(dx * reach * 0.55, dy * reach * 0.55);
      ctx.lineTo(dx * reach * 0.85, dy * reach * 0.85);
    }
    ctx.stroke();
    ctx.restore();
  }
}
