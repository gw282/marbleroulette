import Box2DFactory from 'box2d-wasm';
import type { StageDef } from './data/maps';
import type { IPhysics } from './IPhysics';
import type { MapEntity, MapEntityState } from './types/MapEntity.type';

type PhysicsEntity = { body: Box2D.b2Body; burst?: MapEntity['props']['burst'] } & MapEntityState;

const FINISH_UPWARD_SPEED_LIMIT = 2.5;

function wallXAt(points: [number, number][], y: number): number {
  const index = points.findIndex(([, endY]) => endY > y);
  if (index === 0) return points[0][0];
  if (index < 0) return points[points.length - 1][0];
  const [x, startY] = points[index - 1];
  const [endX, endY] = points[index];
  return x + ((endX - x) * (y - startY)) / (endY - startY);
}

export class Box2dPhysics implements IPhysics {
  private Box2D!: typeof Box2D & EmscriptenModule;
  private gravity!: Box2D.b2Vec2;
  private world!: Box2D.b2World;

  private marbleMap: { [id: number]: Box2D.b2Body } = {};
  private entities: PhysicsEntity[] = [];
  private gate: {
    triggerY: number;
    seconds: number;
    wallClock?: boolean;
    deadline?: number;
    entity?: PhysicsEntity;
    remaining: number | null;
    followUp?: NonNullable<StageDef['timedGate']>['followUp'];
  } | null = null;
  private gateFollowUp: { barriers: MapEntity[]; remaining: number; deadline?: number } | null = null;
  private movingObstacles: { entity: PhysicsEntity; centerX: number; travel: number; rate: number; phase: number }[] =
    [];
  private obstacleTime = 0;
  private waitingForStart = false;
  private limitUpwardBounce = false;
  private obstacleVector: Box2D.b2Vec2 | null = null;
  private finishTrack?: { corridor: NonNullable<StageDef['finishCorridor']>; goalY: number };
  private finishProgress = new Map<number, { bestY: number; idleSeconds: number; retries: number }>();
  private beforeBoundaryStep = new Map<string, { x: number; y: number }>();
  private bursts: { x: number; y: number; radius: number }[] = [];

  private deleteCandidates: Box2D.b2Body[] = [];

  async init(): Promise<void> {
    this.Box2D = await Box2DFactory();
    this.gravity = new this.Box2D.b2Vec2(0, 10);
    this.world = new this.Box2D.b2World(this.gravity);
    console.log('box2d ready');
  }

  clear(): void {
    this.clearEntities();
  }

  clearMarbles(): void {
    Object.values(this.marbleMap).forEach((body) => {
      this.world.DestroyBody(body);
    });
    this.marbleMap = {};
    this.finishProgress.clear();
  }

  createStage(
    stage: StageDef,
    timedGate?: StageDef['timedGate'],
    movingObstacles?: StageDef['movingObstacles'],
    singleRowStart = false
  ): void {
    this.waitingForStart = singleRowStart;
    this.limitUpwardBounce = singleRowStart;
    this.finishTrack = stage.finishCorridor && { corridor: stage.finishCorridor, goalY: stage.goalY };
    this.createEntities(stage.entities);
    if (timedGate) {
      let entity: PhysicsEntity | undefined;
      if (timedGate.barrier) {
        const gateIndex = this.entities.length;
        this.createEntities([timedGate.barrier]);
        entity = this.entities[gateIndex];
      }
      this.gate = {
        triggerY: timedGate.triggerY,
        seconds: timedGate.seconds,
        wallClock: timedGate.wallClock,
        entity,
        remaining: null,
        followUp: timedGate.followUp,
      };
    }
    for (const { entity: source, travel, period, phase = 0 } of movingObstacles ?? []) {
      const index = this.entities.length;
      const { x: centerX, y } = source.position;
      this.createEntities([{ ...source, position: { x: centerX + travel * Math.sin(phase), y } }]);
      this.movingObstacles.push({ entity: this.entities[index], centerX, travel, rate: (2 * Math.PI) / period, phase });
    }
  }

  createEntities(entities?: MapEntity[]) {
    if (!entities) return;

    const bodyTypes = {
      static: this.Box2D.b2_staticBody,
      kinematic: this.Box2D.b2_kinematicBody,
    } as const;

    entities.forEach((entity) => {
      const bodyDef = new this.Box2D.b2BodyDef();
      bodyDef.set_type(bodyTypes[entity.type]);
      const body = this.world.CreateBody(bodyDef);

      const fixtureDef = new this.Box2D.b2FixtureDef();
      fixtureDef.set_density(entity.props.density);
      fixtureDef.set_restitution(entity.props.restitution);

      let shape;
      switch (entity.shape.type) {
        case 'box':
          shape = new this.Box2D.b2PolygonShape();
          shape.SetAsBox(entity.shape.width, entity.shape.height, 0, entity.shape.rotation);
          fixtureDef.set_shape(shape);
          body.CreateFixture(fixtureDef);
          break;
        case 'polyline':
          shape = new this.Box2D.b2EdgeShape();
          for (let i = 0; i < entity.shape.points.length - 1; i++) {
            const p1 = entity.shape.points[i];
            const p2 = entity.shape.points[i + 1];
            const v1 = new this.Box2D.b2Vec2(p1[0], p1[1]);
            const v2 = new this.Box2D.b2Vec2(p2[0], p2[1]);
            const edge = new this.Box2D.b2EdgeShape();
            if (entity.shape.oneSided) {
              const points = entity.shape.points;
              const before = points[i - 1] ?? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
              const after = points[i + 2] ?? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
              const v0 = new this.Box2D.b2Vec2(before[0], before[1]);
              const v3 = new this.Box2D.b2Vec2(after[0], after[1]);
              edge.SetOneSided(v0, v1, v2, v3);
              this.Box2D.destroy(v0);
              this.Box2D.destroy(v3);
            } else {
              edge.SetTwoSided(v1, v2);
            }
            body.CreateFixture(edge, 1);
          }
          break;
        case 'circle':
          shape = new this.Box2D.b2CircleShape();
          shape.set_m_radius(entity.shape.radius);
          fixtureDef.set_shape(shape);
          body.CreateFixture(fixtureDef);
          break;
      }

      body.SetAngularVelocity(entity.props.angularVelocity);
      body.SetTransform(new this.Box2D.b2Vec2(entity.position.x, entity.position.y), 0);
      this.entities.push({
        body,
        x: entity.position.x,
        y: entity.position.y,
        angle: 0,
        shape: entity.shape,
        life: entity.props.life ?? -1,
        burst: entity.props.burst,
      });
    });
  }

  clearEntities() {
    this.entities.forEach((entity) => {
      this.world.DestroyBody(entity.body);
    });
    this.entities = [];
    this.gate = null;
    this.gateFollowUp = null;
    this.finishTrack = undefined;
    this.finishProgress.clear();
    this.movingObstacles = [];
    this.obstacleTime = 0;
    this.bursts = [];
  }

  createMarble(id: number, x: number, y: number): void {
    const circleShape = new this.Box2D.b2CircleShape();
    circleShape.set_m_radius(0.25);

    const bodyDef = new this.Box2D.b2BodyDef();
    bodyDef.set_type(this.Box2D.b2_dynamicBody);
    bodyDef.set_position(new this.Box2D.b2Vec2(x, y));
    bodyDef.set_bullet(this.limitUpwardBounce);

    const body = this.world.CreateBody(bodyDef);
    body.CreateFixture(circleShape, 1);
    body.SetAwake(false);
    body.SetEnabled(false);
    this.marbleMap[id] = body;
  }

  shakeMarble(id: number): void {
    const body = this.marbleMap[id];
    if (body) {
      const impulse = new this.Box2D.b2Vec2(Math.random() * 10 - 5, Math.random() * 10 - 5);
      body.ApplyLinearImpulseToCenter(impulse, true);
      this.Box2D.destroy(impulse);
    }
  }

  removeMarble(id: number): void {
    const marble = this.marbleMap[id];
    if (marble) {
      this.world.DestroyBody(marble);
      delete this.marbleMap[id];
      this.finishProgress.delete(id);
    }
  }

  getMarblePosition(id: number): { x: number; y: number; angle: number } {
    const marble = this.marbleMap[id];
    if (marble) {
      const pos = marble.GetPosition();
      return { x: pos.x, y: pos.y, angle: marble.GetAngle() };
    } else {
      return { x: 0, y: 0, angle: 0 };
    }
  }

  getEntities(): MapEntityState[] {
    return this.entities.map((entity) => {
      return {
        ...entity,
        angle: entity.body.GetAngle(),
      };
    });
  }

  getGateCountdown(): number | null {
    return this.gate?.remaining ?? null;
  }

  takeBursts() {
    const events = this.bursts;
    this.bursts = [];
    return events;
  }

  private spreadFrom({ x, y, burst }: PhysicsEntity) {
    if (!burst || !Number.isFinite(burst.radius) || !Number.isFinite(burst.impulse) || burst.radius <= 0 || burst.impulse <= 0)
      return;
    const radius = Math.min(8, burst.radius);
    const impulse = Math.min(3, burst.impulse);
    const vector = new this.Box2D.b2Vec2(0, 0);
    for (const body of Object.values(this.marbleMap)) {
      if (!body.IsEnabled()) continue;
      const pos = body.GetPosition();
      const dx = pos.x - x;
      const dy = pos.y - y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.01 || distance >= radius) continue;
      const power = impulse * (1 - distance / radius);
      vector.Set((power * dx) / distance, (power * dy) / distance);
      body.ApplyLinearImpulseToCenter(vector, true);
    }
    this.Box2D.destroy(vector);
    this.bursts.push({ x, y, radius });
  }

  private updateGate(deltaSeconds: number, nowSeconds?: number): void {
    const gate = this.gate;
    if (!gate) return;
    if (gate.remaining === null) {
      const arrived = gate.wallClock && gate.entity
        ? this.isTouchingAny(gate.entity.body, true)
        : Object.values(this.marbleMap).some((body) => body.IsEnabled() && body.GetPosition().y >= gate.triggerY);
      if (arrived) {
        gate.remaining = gate.seconds;
        if (gate.wallClock && nowSeconds !== undefined) gate.deadline = nowSeconds + gate.seconds;
        if (gate.followUp) {
          const { seconds, barriers } = gate.followUp;
          this.gateFollowUp = {
            barriers,
            remaining: seconds,
            deadline: gate.wallClock && nowSeconds !== undefined ? nowSeconds + seconds : undefined,
          };
        }
      }
      return;
    }

    gate.remaining = gate.deadline !== undefined && nowSeconds !== undefined
      ? gate.deadline - nowSeconds
      : gate.remaining - deltaSeconds;
    if (gate.remaining > 1e-6) return;

    if (gate.entity) {
      this.world.DestroyBody(gate.entity.body);
      this.entities.splice(this.entities.indexOf(gate.entity), 1);
    }
    this.gate = null;
  }

  private updateGateFollowUp(deltaSeconds: number, nowSeconds?: number): void {
    const followUp = this.gateFollowUp;
    if (!followUp) return;
    followUp.remaining = followUp.deadline !== undefined && nowSeconds !== undefined
      ? followUp.deadline - nowSeconds
      : followUp.remaining - deltaSeconds;
    if (followUp.remaining > 1e-6) return;

    this.createEntities(followUp.barriers);
    this.gateFollowUp = null;
  }

  impact(id: number): void {
    const src = this.marbleMap[id];
    if (!src) return;

    Object.values(this.marbleMap).forEach((body) => {
      if (body === src) return;

      const distVector = new this.Box2D.b2Vec2(body.GetPosition().x, body.GetPosition().y);
      distVector.op_sub(src.GetPosition());
      const distSq = distVector.LengthSquared();

      if (distSq < 100) {
        distVector.Normalize();
        const power = 1 - distVector.Length() / 10;
        distVector.op_mul(power * power * 5);
        body.ApplyLinearImpulseToCenter(distVector, true);
      }
    });
  }

  start(): void {
    this.waitingForStart = false;
    for (const key in this.marbleMap) {
      const marble = this.marbleMap[key];
      marble.SetAwake(true);
      marble.SetEnabled(true);
    }
  }

  // contact 목록에는 AABB만 겹친 contact도 섞여 있고, 새 contact가 맨 앞에 붙으므로 전체를 순회해야 한다.
  private isTouchingAny(body: Box2D.b2Body, onlyMarbles = false): boolean {
    const { getPointer } = this.Box2D;
    for (let edge = body.GetContactList(); getPointer(edge) !== 0; edge = edge.next) {
      if (edge.contact.IsTouching() && (!onlyMarbles || edge.other.GetType() === this.Box2D.b2_dynamicBody)) return true;
    }
    return false;
  }

  private containFinishMarbles(deltaSeconds: number) {
    const track = this.finishTrack;
    if (!track) return;
    const { left, right, retryStartY } = track.corridor;
    const entryY = left[0][1];
    for (const id in this.marbleMap) {
      const body = this.marbleMap[id];
      const { x, y } = body.GetPosition();
      if (y < entryY || y > track.goalY + 2) continue;
      const leftX = wallXAt(left, y);
      const rightX = wallXAt(right, y);
      if (x >= leftX && x <= rightX) {
        if (y >= retryStartY && y < track.goalY) this.releaseStalledFinishMarble(+id, body, y, deltaSeconds, track.corridor);
        continue;
      }

      // 빠른 충돌로 벽을 뚫어도 직전 위치에서 반사시켜 통로 반대편으로 건너뛰지 않게 한다.
      const fromLeft = x < leftX;
      const previous = this.beforeBoundaryStep.get(id);
      const canRebound = previous && previous.y <= track.goalY &&
        (previous.y < entryY || (previous.x >= wallXAt(left, previous.y) && previous.x <= wallXAt(right, previous.y)));
      const safeY = canRebound ? previous.y : Math.min(y, track.goalY - 0.35);
      const safeX = canRebound ? previous.x : fromLeft ? wallXAt(left, safeY) + 0.43 : wallXAt(right, safeY) - 0.43;
      const wall = fromLeft ? left : right;
      const slope = (wallXAt(wall, y + 0.02) - wallXAt(wall, y - 0.02)) / 0.04;
      const normalX = (fromLeft ? 1 : -1) / Math.hypot(1, slope);
      const normalY = -slope * normalX;
      const vector = (this.obstacleVector ??= new this.Box2D.b2Vec2(0, 0));
      vector.Set(safeX, safeY);
      body.SetTransform(vector, body.GetAngle());
      const { x: vx, y: vy } = body.GetLinearVelocity();
      const rebound = Math.max(2, -1.4 * (vx * normalX + vy * normalY));
      vector.Set(vx + rebound * normalX, vy + rebound * normalY);
      body.SetLinearVelocity(vector);
    }
  }

  private limitFinishUpwardVelocity() {
    const track = this.finishTrack;
    if (!track) return;
    const entryY = track.corridor.left[0][1];
    for (const id in this.marbleMap) {
      const body = this.marbleMap[id];
      const y = body.GetPosition().y;
      if (y < entryY - 1 || y > track.goalY + 2) continue;
      // 결승 구간의 폭발과 재시도 충격 뒤에 위쪽 속도를 제한해 코스 역주행을 막는다.
      const velocity = body.GetLinearVelocity();
      if (velocity.y < -FINISH_UPWARD_SPEED_LIMIT) {
        velocity.Set(velocity.x, -FINISH_UPWARD_SPEED_LIMIT);
        body.SetLinearVelocity(velocity);
      }
    }
  }

  private releaseStalledFinishMarble(
    id: number,
    body: Box2D.b2Body,
    y: number,
    deltaSeconds: number,
    { left, right }: NonNullable<StageDef['finishCorridor']>
  ) {
    const progress = this.finishProgress.get(id);
    if (!progress || y > progress.bestY + 0.65) {
      this.finishProgress.set(id, { bestY: y, idleSeconds: 0, retries: 0 });
      return;
    }
    progress.idleSeconds += deltaSeconds;
    if (progress.idleSeconds < 9) return;

    // 구슬의 위치는 그대로 두고 위쪽으로 반동을 줘 다른 경로로 다시 굴린다.
    const middle = (wallXAt(left, y) + wallXAt(right, y)) / 2;
    const distanceToMiddle = middle - body.GetPosition().x;
    const alternate = (id + progress.retries) % 2 === 0 ? -1 : 1;
    const direction = Math.abs(distanceToMiddle) > 0.6 ? Math.sign(distanceToMiddle) : alternate;
    const vector = (this.obstacleVector ??= new this.Box2D.b2Vec2(0, 0));
    vector.Set(direction * (7 + Math.min(3, progress.retries) * 2), -15 - Math.min(4, progress.retries) * 2);
    body.SetLinearVelocity(vector);
    body.SetAwake(true);
    progress.retries++;
    progress.idleSeconds = 0;
  }

  step(deltaSeconds: number, nowSeconds?: number): void {
    if (this.waitingForStart) return;
    this.deleteCandidates.forEach((body) => {
      this.world.DestroyBody(body);
    });
    this.deleteCandidates = [];

    if (this.movingObstacles.length && deltaSeconds > 0) {
      const velocity = (this.obstacleVector ??= new this.Box2D.b2Vec2(0, 0));
      this.obstacleTime += deltaSeconds;
      for (const { entity, centerX, travel, rate, phase } of this.movingObstacles) {
        const nextX = centerX + travel * Math.sin(this.obstacleTime * rate + phase);
        velocity.Set((nextX - entity.x) / deltaSeconds, 0);
        entity.body.SetLinearVelocity(velocity);
      }
    }
    this.beforeBoundaryStep.clear();
    if (this.finishTrack) {
      const boundaryStart = this.finishTrack.corridor.left[0][1] - 2;
      for (const id in this.marbleMap) {
        const { x, y } = this.marbleMap[id].GetPosition();
        if (y >= boundaryStart) this.beforeBoundaryStep.set(id, { x, y });
      }
    }
    this.world.Step(deltaSeconds, 6, 2);
    this.containFinishMarbles(deltaSeconds);
    if (this.limitUpwardBounce) {
      for (const id in this.marbleMap) {
        const body = this.marbleMap[id];
        if (body.GetPosition().y >= 50) continue;
        const velocity = body.GetLinearVelocity();
        // 출발 구간의 강한 위쪽 반동만 줄인다.
        if (velocity.y < -10) {
          velocity.Set(velocity.x, -10);
          body.SetLinearVelocity(velocity);
        }
      }
    }
    for (const { entity } of this.movingObstacles) entity.x = entity.body.GetPosition().x;
    this.updateGateFollowUp(deltaSeconds, nowSeconds);
    this.updateGate(deltaSeconds, nowSeconds);

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const entity = this.entities[i];
      if (entity.life > 0) {
        if (this.isTouchingAny(entity.body, !!entity.burst)) {
          this.spreadFrom(entity);
          this.deleteCandidates.push(entity.body);
          this.entities.splice(i, 1);
          this.movingObstacles = this.movingObstacles.filter((obstacle) => obstacle.entity !== entity);
        }
      }
    }
    this.limitFinishUpwardVelocity();
  }
}
