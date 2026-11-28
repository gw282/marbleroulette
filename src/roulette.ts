import { Camera } from './camera';
import { canvasHeight, canvasWidth, initialZoom, Skills, Themes, zoomThreshold } from './data/constants';
import { defaultStageIndex, type StageDef, stages } from './data/maps';
import { FastForwader } from './fastForwader';
import type { GameObject } from './gameObject';
import type { IPhysics } from './IPhysics';
import { Marble } from './marble';
import { Minimap } from './minimap';
import options, { type WinnerRange } from './options';
import { ParticleManager } from './particleManager';
import { Box2dPhysics } from './physics-box2d';
import { ProgressMap } from './progressMap';
import { RankRenderer } from './rankRenderer';
import { type AdHit, RouletteRenderer } from './rouletteRenderer';
import { BombSplashEffect, SkillEffect } from './skillEffect';
import type { RoundAd } from './types/Ad.type';
import type { ColorTheme } from './types/ColorTheme';
import type { MapEntity } from './types/MapEntity.type';
import type { MouseEventHandlerName, MouseEventName } from './types/mouseEvents.type';
import type { UIObject } from './UIObject';
import { bound } from './utils/bound.decorator';
import { parseName, pickLastUniqueWinners, shuffle } from './utils/utils';
import { VideoRecorder } from './utils/videoRecorder';
import { drawZoomZones, zoomZoneIntensity } from './zoomZone';

/** 입력 범위를 실제 구슬 수에 맞춰 자른다. 범위를 넘기면 뒤쪽이 잘린다 */
function clipWinnerRange({ start, end }: WinnerRange, marbleCount: number): WinnerRange {
  const last = Math.max(0, marbleCount - 1);
  const clippedStart = Math.min(Math.max(0, start), last);
  return { start: clippedStart, end: Math.min(Math.max(clippedStart, end), last) };
}

const SINGLE_ROW_SPACING = 0.65;

function singleRowLayout(start: NonNullable<StageDef['singleRowStart']>, count: number) {
  const centerX = (start.left + start.right) / 2;
  const width = Math.max(0, count - 1) * SINGLE_ROW_SPACING;
  const halfChute = Math.max((start.right - start.left) / 2, width / 2 + 0.75);
  const spread = halfChute - (start.right - start.left) / 2;
  const funnelY = start.mergeY - 3 - spread * 1.5;
  return { centerX, width, halfChute, funnelY, spawnY: funnelY - 4 };
}

/**
 * 순위 흔들림 줄이기. 구슬마다 순위 값(결승까지 남은 거리) 을 이 시간(초) 동안 부드럽게 따라가고,
 * 앞 구슬보다 RANK_MARGIN 넘게 앞서야 자리를 바꾼다
 */
const RANK_EMA_SEC = 0.4;
const RANK_MARGIN = 0.25;

export class Roulette extends EventTarget {
  private _marbles: Marble[] = [];

  private _lastTime: number = 0;
  private _elapsed: number = 0;

  private _updateInterval = 10;
  private _timeScale = 1;
  private _speed = 1;
  private _stageSpeed = 1;

  private _winners: Marble[] = [];
  private _particleManager = new ParticleManager();
  private _fanfareAudio?: AudioContext;
  private _stage: StageDef | null = null;
  /** 'builtin:{index}' | 'community:{id}'. 맵 공유마당에서 받은 맵은 stages 에 없어서 인덱스 대신 이 값으로 구분한다 */
  private _mapId = `builtin:${defaultStageIndex}`;

  protected _camera: Camera = new Camera();
  protected _renderer: RouletteRenderer;

  private _effects: GameObject[] = [];

  private _winnerRange: WinnerRange = { start: 0, end: 0 };
  private _rankFromLast = false;
  private _hasMultipleEntries = false;
  private _goalDist: number = Infinity;
  /** 연출 구역이 있는 맵에서 커트라인을 다투는 두 구슬 중 센 쪽의 연출 강도 (0 ~ 1). 구역이 없으면 null 이고 zoomY 로 판단한다 */
  private _zoomIntensity: number | null = null;
  /** 연출이 _targetIndex 구슬이 아니라 _rivalIndex 구슬 때문에 걸렸는지 */
  private _focusOnRival = false;
  /** 구슬별 평활화한 순위 값 (결승까지 남은 거리) */
  private _rankKeys = new Map<Marble, number>();
  /** 진행도 지도 그림 (setProgressDebug 로 켰을 때 맵마다 한 번 만든다) */
  private _progressImage: { map: ProgressMap; image: HTMLCanvasElement } | null = null;
  private _isRunning: boolean = false;
  /** 진행 중에는 null, 당첨자가 모두 확정되면 당첨자 배열 */
  private _result: Marble[] | null = null;
  private _resultMarbleRanks?: ReadonlyMap<Marble, number>;
  private _cutoffAnnouncement?: { rank: number; marble: Marble; until: number };
  private _pendingWinnerReveal: { result: Marble[]; at: number } | null = null;

  // 구슬 id(= order)는 매 라운드 재사용된다. 리셋 시 취소하지 않으면 이 타이머가
  // 뒤늦게 발화해 같은 id를 가진 새 라운드의 구슬을 지워버린다
  private _pendingRemovals: number[] = [];

  private _uiObjects: UIObject[] = [];

  private _autoRecording: boolean = false;
  private _recorder!: VideoRecorder;
  private _recordingStopTimer?: number;
  private _recordingSave?: Promise<void>;

  private physics!: IPhysics;

  private _isReady: boolean = false;
  protected fastForwarder!: FastForwader;
  protected _theme: ColorTheme = Themes.dark;

  get isReady() {
    return this._isReady;
  }

  protected createRenderer(): RouletteRenderer {
    return new RouletteRenderer();
  }

  protected createFastForwader(): FastForwader {
    return new FastForwader();
  }

  constructor() {
    super();
    this._renderer = this.createRenderer();
    this._renderer.resolution = 'ultra';
    this._renderer.init()
      .then(() => this._init())
      .then(() => {
        this._isReady = true;
        this._update();
      })
      .catch((error) => {
        console.error('[마블 룰렛] 초기화에 실패했습니다.', error);
        const message = document.createElement('div');
        message.textContent = '룰렛 초기화에 실패했습니다. 페이지를 새로고침해 주세요.';
        message.setAttribute('role', 'alert');
        message.style.cssText =
          'position:fixed;inset:1rem 1rem auto;z-index:2000;padding:1rem;border-radius:10px;background:#5b1b1b;color:#fff;font:700 16px sans-serif;text-align:center';
        document.body.appendChild(message);
      });
  }

  public getZoom() {
    return initialZoom * this._camera.zoom;
  }

  private addUiObject(obj: UIObject) {
    this._uiObjects.push(obj);
    if (obj.onWheel) {
      this._renderer.canvas.addEventListener('wheel', obj.onWheel);
    }
    if (obj.onMessage) {
      obj.onMessage((msg) => {
        console.log('onMessage', msg);
        this.dispatchEvent(new CustomEvent('message', { detail: msg }));
      });
    }
  }

  @bound
  private _update() {
    if (!this._lastTime) this._lastTime = Date.now();
    const currentTime = Date.now();

    this._elapsed += (currentTime - this._lastTime) * this._speed * this.fastForwarder.speed * this._stageSpeed;
    if (this._elapsed > 100) {
      this._elapsed %= 100;
    }
    this._lastTime = currentTime;

    // _timeScale 은 _updateMarbles 에서 갱신되지만 물리 스텝 크기는 이 프레임 시작값으로 고정된다.
    // 구슬 정지 판정도 같은 값을 써야 실제 진행된 물리 시간과 맞는다
    const timeScale = this._timeScale;
    const interval = (this._updateInterval / 1000) * timeScale;
    const wallTimeSeconds = performance.now() / 1000;

    let simSeconds = 0;
    while (this._elapsed >= this._updateInterval) {
      simSeconds += interval;
      this.physics.step(interval, wallTimeSeconds);
      for (const { x, y, radius } of this.physics.takeBursts?.() ?? []) {
        this._effects.push(new BombSplashEffect(x, y, radius));
      }
      this._updateMarbles(this._updateInterval, timeScale);
      this._particleManager.update(this._updateInterval);
      this._updateEffects(this._updateInterval);
      this._elapsed -= this._updateInterval;
      this._uiObjects.forEach((obj) => obj.update(this._updateInterval));
    }

    if (this._marbles.length > 1) {
      this._sortMarbles(simSeconds);
    }

    if (this._stage) {
      const cameraTargetIndex = this._winners.length > 0 ? this._targetIndex : 0;
      const finalDuel = this._stage.cameraFollowCrowd && this._marbles.length === 2;
      this._camera.update({
        marbles: this._marbles,
        stage: this._stage,
        intensity: finalDuel ? 0.18 : this._zoomIntensity ?? Math.max(0, 1 - this._goalDist / zoomThreshold),
        targetIndex: cameraTargetIndex,
        // 첫 골인 전에는 카메라가 커트라인 대신 선두를 따라가므로 커트라인 쪽 판단을 넘기지 않는다
        focusOnRival: cameraTargetIndex === this._targetIndex && this._focusOnRival,
        viewSize: { x: this._renderer.width / initialZoom, y: this._renderer.height / initialZoom },
      });
    }

    const reveal = this._pendingWinnerReveal;
    if (reveal && performance.now() >= reveal.at) {
      this._pendingWinnerReveal = null;
      this._publishResult(reveal.result);
    }
    this._render();
    window.requestAnimationFrame(this._update);
  }

  /**
   * 순위대로 정렬한다. 순위 값은 진행도 지도의 "결승까지 남은 거리" (progressMap.ts).
   * dt = 이번 프레임에 진행된 물리 시간(초)
   */
  private _sortMarbles(dt: number) {
    if (!this._stage) return;
    const map = ProgressMap.for(this._stage);

    /** 지난 프레임 기록이 있는 구슬 수. 구슬을 새로 넣은 직후면 0 */
    let known = 0;
    const alpha = 1 - Math.exp(-dt / RANK_EMA_SEC);
    const keys = new Map<Marble, number>();
    for (const m of this._marbles) {
      const raw = map.distanceAt(m.x, m.y);
      const prev = this._rankKeys.get(m);
      if (prev !== undefined) known++;
      keys.set(m, prev !== undefined ? prev + (raw - prev) * alpha : raw);
    }
    this._rankKeys = keys;

    // 구슬을 막 넣었을 때는 지난 순서가 없으니 그냥 정렬한다
    if (known < this._marbles.length / 2) {
      this._marbles.sort((a, b) => keys.get(a)! - keys.get(b)! || b.y - a.y);
      return;
    }
    // 지난 프레임 순서에서 출발해, 앞 구슬보다 RANK_MARGIN 넘게 앞설 때만 앞으로 보낸다 (여유를 둔 삽입 정렬).
    // 순서가 거의 그대로라 일반 정렬보다 빠르다
    const list = this._marbles;
    for (let i = 1; i < list.length; i++) {
      const m = list[i];
      const k = keys.get(m)! + RANK_MARGIN;
      let j = i;
      while (j > 0 && k < keys.get(list[j - 1])!) {
        list[j] = list[j - 1];
        j--;
      }
      list[j] = m;
    }
  }

  /** 진행도 지도(순위 계산에 쓰는 남은 거리), 일방통행 선, 연출 구역, 카메라 구역을 맵 위에 그린다 (테스트 플레이에서 확인용) */
  public setProgressDebug(on: boolean) {
    this._renderer.debugDraw = on
      ? (ctx) => {
          if (!this._stage) return;
          const map = ProgressMap.for(this._stage);
          if (this._progressImage?.map !== map) this._progressImage = { map, image: map.toCanvas() };
          map.drawDebug(ctx, this._progressImage.image);
          if (this._stage.zoomZones?.length) drawZoomZones(ctx, this._stage.zoomZones);
          if (this._stage.cameraZones?.length) drawZoomZones(ctx, this._stage.cameraZones, '200, 60, 255');
        }
      : null;
  }

  private _updateMarbles(deltaTime: number, timeScale: number) {
    const stage = this._stage;
    if (!stage) return;
    const corridor = stage.finishCorridor;
    const left = corridor ? corridor.left[corridor.left.length - 1][0] : -Infinity;
    const right = corridor ? corridor.right[corridor.right.length - 1][0] : Infinity;
    const hasFinished = (marble: Marble) => {
      const { x, y } = marble.position;
      return y > stage.goalY && x >= left && x <= right;
    };
    const previousFinishCount = this._winners.length;

    for (let i = 0; i < this._marbles.length; i++) {
      const marble = this._marbles[i];
      marble.update(deltaTime, timeScale);
      if (marble.skill === Skills.Impact) {
        this._effects.push(new SkillEffect(marble.x, marble.y));
        this.physics.impact(marble.id);
      }
      if (hasFinished(marble)) {
        this._winners.push(marble);
        if (
          this._isRunning &&
          this._rankFromLast &&
          !this._hasMultipleEntries &&
          this._winnerRange.end > this._winnerRange.start &&
          this._winners.length === this._winnerRange.end
        ) {
          this._celebrateSecondPlace();
        }
        this._pendingRemovals.push(
          window.setTimeout(() => {
            this.physics.removeMarble(marble.id);
          }, 500)
        );
      }
    }

    // 연출(줌인, 슬로모션) 은 커트라인을 다투는 두 구슬 중 연출이 더 센 쪽을 기준으로 건다.
    // 예: 꼴찌를 뽑을 때는 바로 앞 구슬이 골인하는 순간 꼴찌가 정해진다
    const zones = stage.zoomZones?.length ? stage.zoomZones : null;
    const intensityOf = (m: Marble) =>
      zones ? zoomZoneIntensity(zones, m.x, m.y) : Math.max(0, 1 - Math.abs(stage.zoomY - m.y) / zoomThreshold);
    const target = this._marbles[this._targetIndex];
    const rival = this._marbles[this._rivalIndex];
    this._focusOnRival = !!target && !!rival && intensityOf(rival) > intensityOf(target);
    const focus = this._focusOnRival ? rival : target;
    this._goalDist = Math.abs(stage.zoomY - (focus ? focus.y : 0));
    this._zoomIntensity = zones ? (focus ? intensityOf(focus) : 0) : null;
    this._timeScale = this._calcTimeScale();

    this._marbles = this._marbles.filter((marble) => !hasFinished(marble));

    if (this._winners.length !== previousFinishCount) this._announceCutoff();
    this._checkFinish();
  }

  /** 카메라와 슬로우모션이 주목할 구슬 = 당첨 커트라인에 걸쳐있는 구슬 */
  private get _targetIndex() {
    return this._winnerRange.end - this._winners.length;
  }

  /** 커트라인을 두고 _targetIndex 구슬과 다투는 구슬 = 바로 뒤, 없으면 바로 앞 구슬 */
  private get _rivalIndex() {
    const i = this._targetIndex;
    return this._marbles[i + 1] ? i + 1 : i - 1;
  }

  private _checkFinish() {
    if (!this._isRunning) return;
    const { start, end } = this._winnerRange;

    // 남은 구슬이 1개면 그 등수는 골인하지 않아도 확정된다. 2개 이상 남았다면 그들 사이의
    // 순위는 물리로만 정해지므로 예측하지 않는다 (당첨 범위 안에서도 순위는 의미를 가진다)
    const early = this._winners.length > 0 && this._marbles.length === 1;
    const ranked = early ? [...this._winners, this._marbles[0]] : this._winners;
    if (ranked.length <= end) return;

    const result = this._rankFromLast
      ? pickLastUniqueWinners(ranked, end - start + 1)
      : ranked.slice(start, end + 1);
    if (this._rankFromLast) {
      this._resultMarbleRanks = new Map(ranked.map((marble, index) => [marble, ranked.length - index]));
    }
    this._isRunning = false;
    if (this._rankFromLast && result.length > 1) {
      if (this._hasMultipleEntries) this._celebrateSecondPlace();
      this._pendingWinnerReveal = { result, at: performance.now() + 1800 };
      return;
    }
    this._publishResult(result);
  }

  private _announceCutoff() {
    if (!this._isRunning || !this._rankFromLast || this._cutoffAnnouncement) return;
    const requested = this._winnerRange.end - this._winnerRange.start + 1;
    if (requested < 3) return;
    const remainingNames = new Set(this._marbles.map(({ name }) => name.trim().normalize('NFC')));
    if (remainingNames.size >= requested) return;
    // 남은 이름이 당첨 인원보다 적어지면 그 아래 순번은 이미 골인한 구슬에서 확정된다.
    const cutoff = pickLastUniqueWinners([...this._winners, ...this._marbles], requested)[requested - 1];
    if (!cutoff) return;
    this._cutoffAnnouncement = { rank: requested, marble: cutoff, until: performance.now() + 3000 };
    const { width, height } = this._renderer;
    this._particleManager.firework(width * 0.25, height * 0.23, 'gold');
    this._particleManager.firework(width * 0.75, height * 0.23, 'gold');
  }

  private _publishResult(result: Marble[]) {
    this._result = result;
    const { width, height } = this._renderer;
    for (const x of [0.11, 0.89]) {
      this._particleManager.firework(width * x, height * 0.25, 'gold', 32, 1.55);
      this._particleManager.firework(width * x, height * 0.71, 'gold', 30, 1.45);
    }
    this._playFanfare(true);
    this.dispatchEvent(
      new CustomEvent('goal', {
        detail: { winner: this._result[0].name, winners: this._result.map((m) => m.name) },
      })
    );
    if (this._recorder.isRecording) {
      this._recordingStopTimer = window.setTimeout(() => this.finishRecording(), 2500);
    }
  }

  private _calcTimeScale(): number {
    if (!this._stage) return 1;
    const targetIndex = this._targetIndex;
    // 연출 구역: 커트라인 구슬이 구역 가운데로 갈수록 느려진다. 경쟁하는 구슬이 있을 때만
    if (this._zoomIntensity !== null) {
      if (
        this._winners.length < this._winnerRange.end + 1 &&
        this._zoomIntensity > 0 &&
        (this._marbles[targetIndex - 1] || this._marbles[targetIndex + 1])
      ) {
        return Math.max(0.2, 1 - this._zoomIntensity);
      }
      return 1;
    }
    if (this._winners.length < this._winnerRange.end + 1 && this._goalDist < zoomThreshold) {
      if (
        this._marbles[this._focusOnRival ? this._rivalIndex : targetIndex].y >
          this._stage.zoomY - zoomThreshold * 1.2 &&
        (this._marbles[targetIndex - 1] || this._marbles[targetIndex + 1])
      ) {
        return Math.max(0.2, this._goalDist / zoomThreshold);
      }
    }
    return 1;
  }

  private _updateEffects(deltaTime: number) {
    this._effects.forEach((effect) => effect.update(deltaTime));
    this._effects = this._effects.filter((effect) => !effect.isDestroy);
  }

  private _render() {
    if (!this._stage) return;
    // 남은 사람이 10명 이하일 때만 결승 명단을 표시한다. 같은 이름은 한 사람으로 센다.
    const remaining = this._isRunning && this._rankFromLast ? pickLastUniqueWinners(this._marbles, 11) : [];
    const finalRoster = remaining.length > 0 && remaining.length <= 10 ? remaining.sort((a, b) => a.id - b.id) : undefined;
    const renderParams = {
      camera: this._camera,
      stage: this._stage,
      entities: this.physics.getEntities(),
      marbles: this._marbles,
      winners: this._winners,
      particleManager: this._particleManager,
      effects: this._effects,
      winnerRange: this._winnerRange,
      rankFromLast: this._rankFromLast,
      hasMultipleEntries: this._hasMultipleEntries,
      resultMarbleRanks: this._resultMarbleRanks,
      cutoffAnnouncement: this._cutoffAnnouncement && performance.now() < this._cutoffAnnouncement.until
        ? this._cutoffAnnouncement
        : undefined,
      isRunning: this._isRunning,
      finalRoster,
      gateCountdown: this.physics.getGateCountdown?.() ?? null,
      revealFinalists: this._pendingWinnerReveal?.result.slice(0, 2),
      winnerRevealSeconds: this._pendingWinnerReveal
        ? Math.max(0, (this._pendingWinnerReveal.at - performance.now()) / 1000)
        : null,
      result: this._result,
      size: { x: this._renderer.width, y: this._renderer.height },
      theme: this._theme,
    };
    this._renderer.render(renderParams, this._uiObjects);
  }

  private async _init() {
    this._recorder = new VideoRecorder(this._renderer.canvas);

    this.physics = new Box2dPhysics();
    await this.physics.init();

    this.addUiObject(new RankRenderer());
    this.attachEvent();
    const minimap = new Minimap();
    minimap.onViewportChange((pos) => {
      if (pos) {
        this._camera.setPosition(pos, false);
        this._camera.lock(true);
      } else {
        this._camera.lock(false);
      }
    });
    const releaseMinimap = () => minimap.releaseViewport();
    this._renderer.canvas.addEventListener('pointercancel', releaseMinimap);
    window.addEventListener('blur', releaseMinimap);
    this.addUiObject(minimap);
    this.fastForwarder = this.createFastForwader();
    this.addUiObject(this.fastForwarder);
    this._stage = stages[defaultStageIndex];
    this._loadMap();
  }

  @bound
  private mouseHandler(eventName: MouseEventName, e: MouseEvent) {
    const handlerName = `on${eventName}` as MouseEventHandlerName;

    const sizeFactor = this._renderer.sizeFactor;
    const pos = { x: e.offsetX * sizeFactor, y: e.offsetY * sizeFactor };
    this._uiObjects.forEach((obj) => {
      if (!obj[handlerName]) return;
      const bounds = obj.getBoundingBox();
      if (!bounds) {
        obj[handlerName]({ ...pos, button: e.button });
      } else if (
        bounds &&
        pos.x >= bounds.x &&
        pos.y >= bounds.y &&
        pos.x <= bounds.x + bounds.w &&
        pos.y <= bounds.y + bounds.h
      ) {
        obj[handlerName]({ x: pos.x - bounds.x, y: pos.y - bounds.y, button: e.button });
      } else {
        obj[handlerName](undefined);
      }
    });
  }

  private attachEvent() {
    const canvas = this._renderer.canvas;
    const onPointerRelease = (e: Event) => {
      this.mouseHandler('MouseUp', e as MouseEvent);
      window.removeEventListener('pointerup', onPointerRelease);
      window.removeEventListener('pointercancel', onPointerRelease);
    };

    canvas.addEventListener('pointerdown', (e: Event) => {
      this.mouseHandler('MouseDown', e as MouseEvent);
      window.addEventListener('pointerup', onPointerRelease);
      window.addEventListener('pointercancel', onPointerRelease);
    });

    ['MouseMove', 'DblClick'].forEach((ev) => {
      // @ts-expect-error
      canvas.addEventListener(ev.toLowerCase().replace('mouse', 'pointer'), this.mouseHandler.bind(this, ev));
    });
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    canvas.addEventListener('click', (e) => {
      // 광고 오버레이가 팝업 위에 그려지므로 먼저 검사한다
      const hit = this.adHitAt(e);
      if (hit) {
        if (hit.type === 'close') {
          this.hideAdOverlay();
        } else {
          window.open(hit.url, '_blank', 'noopener');
        }
        return;
      }
      if (this.resultCloseHitAt(e)) {
        this.closeRoundResult();
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      canvas.style.cursor = this.adHitAt(e) || this.resultCloseHitAt(e) ? 'pointer' : '';
    });
  }

  private _loadMap(marbleCount = 0) {
    if (!this._stage) {
      throw new Error('No map has been selected');
    }

    const builtin = stages.includes(this._stage) ? this._stage : undefined;
    let physicsStage = this._stage;
    const start = builtin?.singleRowStart;
    const layout = start ? singleRowLayout(start, marbleCount) : undefined;
    this._renderer.prepareRoundMascots(builtin?.randomMascots, marbleCount, layout?.spawnY);
    if (start && layout) {
      const { centerX, halfChute, funnelY } = layout;
      const walls = [start.left, start.right].map((x, side): MapEntity => {
        const outerX = centerX + (side === 0 ? -halfChute : halfChute);
        const topY = funnelY - 12;
        return {
          type: 'static',
          position: { x: 0, y: 0 },
          shape: {
            type: 'polyline',
            rotation: 0,
            color: '#818fb4',
            points: [
              // 왼쪽 레일에서 시작해 출발대 위쪽을 닫는다.
              ...(side === 0 ? [[centerX + halfChute, topY] as [number, number]] : []),
              [outerX, topY],
              [outerX, funnelY],
              [x, start.mergeY],
            ],
          },
          props: { density: 1, angularVelocity: 0, restitution: 0 },
        };
      });
      physicsStage = { ...physicsStage, entities: [...(physicsStage.entities ?? []), ...walls] };
    }
    this._stageSpeed = 1;
    this.physics.createStage(physicsStage, builtin?.timedGate, builtin?.movingObstacles, !!start);
    this._camera.initializePosition();
  }

  public clearMarbles() {
    this._pendingRemovals.forEach((id) => window.clearTimeout(id));
    this._pendingRemovals = [];
    this.physics.clearMarbles();
    this._result = null;
    this._resultMarbleRanks = undefined;
    this._cutoffAnnouncement = undefined;
    this._pendingWinnerReveal = null;
    this._winners = [];
    this._marbles = [];
  }

  public get canRecord() {
    return this._recorder.isSupported;
  }

  private async startRecording() {
    if (!this._autoRecording) return;
    try {
      await this._recordingSave;
      await this._recorder.start();
      this.dispatchEvent(new CustomEvent('recordingstate', { detail: true }));
    } catch (e) {
      console.error('화면 녹화를 시작하지 못했습니다.', e);
      this.dispatchEvent(new CustomEvent('message', { detail: '녹화를 시작하지 못했습니다. 추첨은 계속 진행합니다.' }));
    }
  }

  private finishRecording() {
    window.clearTimeout(this._recordingStopTimer);
    this._recordingStopTimer = undefined;
    if (!this._recorder.isRecording) return;
    this.dispatchEvent(new CustomEvent('recordingstate', { detail: false }));
    this._recordingSave = this._recorder.stop().then((file) => {
      if (file) this.dispatchEvent(new CustomEvent('recordingready', { detail: file }));
    }).catch((error) => {
      console.error('녹화 파일 저장에 실패했습니다.', error);
      this.dispatchEvent(new CustomEvent('message', { detail: '녹화 파일을 저장하지 못했습니다.' }));
    }).then(() => { this._recordingSave = undefined; });
  }

  public armFanfare() {
    if (typeof AudioContext === 'undefined') return;
    try {
      this._fanfareAudio ??= new AudioContext();
      if (this._fanfareAudio.state === 'suspended') void this._fanfareAudio.resume().catch(() => undefined);
    } catch {
      // 브라우저가 소리를 허용하지 않아도 화면 연출은 계속된다.
    }
  }

  private _celebrateSecondPlace() {
    const { width, height } = this._renderer;
    this._particleManager.firework(width * 0.22, height * 0.62);
    this._particleManager.firework(width * 0.78, height * 0.58);
    this._playFanfare(false);
  }

  private _playFanfare(champion: boolean) {
    const audio = this._fanfareAudio;
    if (audio?.state !== 'running') return;
    const now = audio.currentTime;
    const notes = champion
      ? [
          [523.25, 0, 0.18, 0.17], [659.25, 0.17, 0.18, 0.18], [783.99, 0.34, 0.22, 0.18],
          [1046.50, 0.60, 0.92, 0.21], [783.99, 0.60, 0.92, 0.11],
          [659.25, 0.60, 0.92, 0.10], [261.63, 0.60, 0.80, 0.12],
          [1046.50, 1.59, 0.64, 0.15], [523.25, 1.59, 0.64, 0.11],
        ]
      : [392, 523.25, 659.25, 783.99].map((frequency, i) => [frequency, i * 0.085, i === 3 ? 0.22 : 0.11, 0.055]);
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = champion ? 2450 : 3600;
    filter.Q.value = 0.45;
    filter.connect(audio.destination);
    notes.forEach(([frequency, delay, duration, gain], index) => {
      const start = now + delay;
      const end = start + duration;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = champion ? 'sawtooth' : 'triangle';
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(gain, start + 0.028);
      volume.gain.setValueAtTime(gain * 0.85, end - Math.min(0.35, duration * 0.45));
      volume.gain.linearRampToValueAtTime(0, end);
      tone.connect(volume).connect(filter);
      tone.start(start);
      tone.stop(end);
      if (index === notes.length - 1) tone.onended = () => filter.disconnect();
    });
  }

  public start() {
    const replaySpeed = this._stage && stages.includes(this._stage) ? this._stage.replaySpeed : undefined;
    if (replaySpeed) {
      // 선두가 빨라지는 대규모 경주에서는 재생 속도를 조금 낮춘다.
      const crowd = Math.max(0, Math.min(1, (this._marbles.length - 6) / 24));
      this._stageSpeed = replaySpeed.smallRace + (replaySpeed.largeRace - replaySpeed.smallRace) * crowd;
    }
    this._isRunning = true;
    this._winnerRange = clipWinnerRange(options.winnerRange, this._marbles.length);
    this._camera.startFollowingMarbles();

    const release = () => {
      this.physics.start();
      this._marbles.forEach((marble) => (marble.isActive = true));
    };
    if (this._autoRecording) void this.startRecording().then(release);
    else release();
  }

  public setSpeed(value: number) {
    if (value <= 0) {
      throw new Error('Speed multiplier must larger than 0');
    }
    this._speed = value;
  }

  public setAd(ad: RoundAd | null) {
    this._renderer.setAd(ad);
  }

  public preloadAdImages(srcs: (string | undefined)[]) {
    this._renderer.preloadAdImages(srcs);
  }

  public showAdOverlay(mode: 'preroll' | 'result') {
    this._renderer.showAdOverlay(mode);
  }

  public hideAdOverlay() {
    this._renderer.hideAdOverlay();
  }

  private adHitAt(e: MouseEvent): AdHit | null {
    const sizeFactor = this._renderer.sizeFactor;
    return this._renderer.getAdHitAt(e.offsetX * sizeFactor, e.offsetY * sizeFactor);
  }

  private resultCloseHitAt(e: MouseEvent): boolean {
    const sizeFactor = this._renderer.sizeFactor;
    return this._renderer.getResultCloseHitAt(e.offsetX * sizeFactor, e.offsetY * sizeFactor);
  }

  public closeRoundResult() {
    if (!this._result) return;
    this.finishRecording();
    this._renderer.closeResultPopup();
    this.hideAdOverlay();
    this.dispatchEvent(new Event('resultclose'));
  }

  public setTheme(themeName: keyof typeof Themes) {
    this._theme = Themes[themeName];
  }

  public getSpeed() {
    return this._speed;
  }

  public setWinningRank(rank: number) {
    this.setWinnerRange(rank, rank);
  }

  public setWinnerRange(start: number, end: number) {
    this._rankFromLast = false;
    options.winnerRange = { start, end };
    this._winnerRange = clipWinnerRange(options.winnerRange, this._marbles.length);
  }

  public setLastWinnerCount(count: number) {
    const total = this._marbles.length;
    this.setWinnerRange(Math.max(0, total - count), Math.max(0, total - 1));
    this._rankFromLast = true;
  }

  /** 실제 구슬 수에 맞춰 잘린 범위 (0-based, 양끝 포함) */
  public getWinnerRange(): WinnerRange {
    return { ...this._winnerRange };
  }

  public getResolution() {
    return this._renderer.resolution;
  }

  public setLocalMarbleImage(name: string, file: File | null) {
    return this._renderer.setLocalMarbleImage(name, file);
  }

  public setAutoRecording(value: boolean) {
    this._autoRecording = value;
  }

  public setMarbles(names: string[]) {
    const arr = names.slice();

    let maxWeight = -Infinity;
    let minWeight = Infinity;

    const members = arr
      .map((nameString) => {
        const result = parseName(nameString);
        if (!result) return null;
        const { name, weight, count } = result;
        if (weight > maxWeight) maxWeight = weight;
        if (weight < minWeight) minWeight = weight;
        return { name, weight, count };
      })
      .filter((member) => !!member);

    const gap = maxWeight - minWeight;

    let totalCount = 0;
    members.forEach((member) => {
      if (member) {
        member.weight = 0.1 + (gap ? (member.weight - minWeight) / gap : 0);
        totalCount += member.count;
      }
    });
    this._hasMultipleEntries = new Set(members.map((member) => member!.name.trim().normalize('NFC'))).size < totalCount;

    this.reset(totalCount);
    const start = this._stage && stages.includes(this._stage) ? this._stage.singleRowStart : undefined;
    const singleRow = start ? singleRowLayout(start, totalCount) : undefined;
    const orders = shuffle(
      Array(totalCount)
        .fill(0)
        .map((_, i) => i)
    );
    members.forEach((member) => {
      if (member) {
        for (let j = 0; j < member.count; j++) {
          const order = orders.pop() || 0;
          const spawn = singleRow
            ? { x: singleRow.centerX - singleRow.width / 2 + order * SINGLE_ROW_SPACING, y: singleRow.spawnY }
            : undefined;
          this._marbles.push(new Marble(this.physics, order, totalCount, member.name, member.weight, spawn));
        }
      }
    });

    // 카메라를 구슬 생성 위치 중앙으로 이동 + 줌인
    if (totalCount > 0) {
      const cols = Math.min(totalCount, 10);
      const rows = Math.ceil(totalCount / 10);
      const lineDelta = -Math.max(0, Math.ceil(rows - 5));
      const centerX = singleRow?.centerX ?? 10.25 + (cols - 1) * 0.3;
      const centerY = singleRow?.spawnY ?? (1 + rows) / 2 + lineDelta;

      const spawnWidth = Math.max(singleRow?.width ?? (cols - 1) * 0.6, 1);
      const spawnHeight = singleRow ? 1 : Math.max(rows - 1, 1);
      const margin = 3;
      const viewW = canvasWidth / initialZoom;
      const viewH = canvasHeight / initialZoom;
      const zoom = Math.max(
        singleRow ? 0 : 1.5,
        Math.min(Math.min(viewW / (spawnWidth + margin * 2), viewH / (spawnHeight + margin * 2)), 3)
      );

      this._camera.initializePosition({ x: centerX, y: centerY }, zoom);
    }
  }

  private _clearMap() {
    this.physics.clear();
    this._marbles = [];
  }

  public reset(marbleCount = 0) {
    this._isRunning = false;
    this._timeScale = 1;
    this.clearMarbles();
    this._clearMap();
    this._loadMap(marbleCount);
    this._goalDist = Infinity;
    this._focusOnRival = false;
  }

  public getCount() {
    return this._marbles.length;
  }

  public getMaps() {
    return stages.map((stage, index) => {
      return {
        index,
        title: stage.title,
      };
    });
  }

  /** index 는 기본 맵의 인덱스, 다운로드한 맵이면 -1 */
  public getCurrentMap() {
    if (!this._stage) return null;
    return {
      index: stages.indexOf(this._stage),
      title: this._stage.title,
      id: this._mapId,
    };
  }

  public setMap(index: number) {
    if (index < 0 || index > stages.length - 1) {
      throw new Error('Incorrect map number');
    }
    this.setStage(stages[index], `builtin:${index}`);
  }

  /** 기본 맵 목록에 없는 맵(맵 공유마당에서 받은 맵) 을 쓴다 */
  public setStage(stage: StageDef, id: string) {
    const names = this._marbles.map((marble) => marble.name);
    this._stage = stage;
    this._mapId = id;
    this.setMarbles(names);
    if (!stages.includes(stage) || !stage.singleRowStart) this._camera.initializePosition();
  }
}
