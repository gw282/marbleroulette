import type { VectorLike } from './types/VectorLike';
import { Vector } from './utils/Vector';

const lifetime = 1050;

export class Particle {
  private _elapsed: number = 0;
  position: VectorLike = { x: 0, y: 0 };
  force: VectorLike = { x: 0, y: 0 };
  color: string = '';
  isDestroy: boolean = false;

  constructor(x: number, y: number, palette: 'colorful' | 'gold', private readonly scale = 1) {
    this.position.x = x;
    this.position.y = y;

    const force = (5 + Math.random() * 10) * scale;
    const ang = 2 * Math.PI * Math.random();
    const fx = Math.cos(ang) * force;
    const fy = Math.sin(ang) * force;
    const sparks = palette === 'gold' ? ['#fff4b8', '#ffdd70', '#ffa345'] : ['#fff2b0', '#73f3ff', '#ff9fb8'];
    this.color = sparks[Math.floor(Math.random() * sparks.length)];
    this.force = { x: fx, y: fy };
  }

  update(deltaTime: number) {
    this._elapsed += deltaTime;
    const delta = Vector.mul(this.force, deltaTime / 100);
    this.position = Vector.add(this.position, delta);
    this.force.y += (2 * deltaTime) / 100;
    if (this._elapsed > lifetime) {
      this.isDestroy = true;
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = 0.7 * (1 - (this._elapsed / lifetime) ** 2);
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, 2 * this.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
