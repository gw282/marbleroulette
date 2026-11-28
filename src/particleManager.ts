import { Particle } from './particle';

export class ParticleManager {
  private _particles: Particle[] = [];

  update(deltaTime: number) {
    this._particles.forEach((particle) => {
      particle.update(deltaTime);
    });
    this._particles = this._particles.filter((particle) => !particle.isDestroy);
  }

  render(ctx: CanvasRenderingContext2D) {
    this._particles.forEach((particle) => particle.render(ctx));
  }

  firework(x: number, y: number, palette: 'colorful' | 'gold' = 'colorful', count = 14, scale = 1) {
    for (let i = 0; i < count; i++) {
      this._particles.push(new Particle(x, y, palette, scale));
    }
  }
}
