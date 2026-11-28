import {
  type AdOverlayMode,
  type AdOverlayState,
  type AdRect,
  closeButtonSize,
  drawAdOverlay,
  drawCloseCircle,
} from './adRenderer';
import type { Camera } from './camera';
import { canvasHeight, canvasWidth, initialZoom, Themes, winnerAreaHeight } from './data/constants';
import { type CourseMascotArt, type StageDef, stages } from './data/maps';
import type { GameObject } from './gameObject';
import { KeywordService } from './keywordService';
import type { Marble } from './marble';
import { MINIMAP_INSET, MINIMAP_WIDTH } from './minimap';
import type { WinnerRange } from './options';
import type { ParticleManager } from './particleManager';
import type { RoundAd } from './types/Ad.type';
import type { ColorTheme } from './types/ColorTheme';
import type { MapEntityState } from './types/MapEntity.type';
import type { VectorLike } from './types/VectorLike';
import type { UIObject } from './UIObject';
import { pickLastUniqueWinners, shuffle } from './utils/utils';

export type RenderParameters = {
  camera: Camera;
  stage: StageDef;
  entities: MapEntityState[];
  marbles: Marble[];
  winners: Marble[];
  particleManager: ParticleManager;
  effects: GameObject[];
  winnerRange: WinnerRange;
  rankFromLast: boolean;
  hasMultipleEntries: boolean;
  resultMarbleRanks?: ReadonlyMap<Marble, number>;
  cutoffAnnouncement?: { rank: number; marble: Marble };
  isRunning: boolean;
  finalRoster?: Marble[];
  gateCountdown: number | null;
  revealFinalists?: Marble[];
  winnerRevealSeconds: number | null;
  /** 진행 중에는 null, 당첨자가 모두 확정되면 당첨자 배열 */
  result: Marble[] | null;
  size: VectorLike;
  theme: ColorTheme;
};

/** 기본 해상도에서 표시 캔버스 폭 상한 */
const MAX_DISPLAY_WIDTH = 1920;
/** High 해상도에서 캔버스 긴 변 상한 (물리 픽셀) */
const HIGH_MAX_LONG_SIDE = 1920;

/**
 * - default: 화면 절반 크기 씬 캔버스에 그린 뒤 표시 캔버스(폭 최대 1920)로 늘려 복사
 * - high: 캔버스 하나를 화면 픽셀 크기로 두고 바로 그린다. 긴 변 최대 1920
 * - ultra: high 와 같지만 상한 없이 창 크기 × devicePixelRatio
 *
 * 세 모드 모두 논리 좌표계(width/height)는 같다. 구도·UI 크기·입력 좌표는 그대로이고 선명도만 다르다
 */
export type RenderResolution = 'default' | 'high' | 'ultra';
const WINNER_TEXT_OFFSET = 30;
const RESULT_PANEL_MAX_WIDTH_RATIO = 0.9;
const RESULT_PANEL_MAX_HEIGHT_RATIO = 0.8;
const RESULT_COLUMN_MAX_WIDTH = 280;
const PROGRESS_MAX_WIDTH_RATIO = 0.3;
const PROGRESS_ACCENT = '#52667c80';

export type AdHit = { type: 'close' } | { type: 'link'; url: string };

/** canvas.width 는 정수로 잘리므로 잘린 값끼리 비교한다 */
function setCanvasSize(canvas: HTMLCanvasElement, width: number, height: number) {
  const w = Math.floor(width);
  const h = Math.floor(height);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
}

function inRect(rect: AdRect | undefined, x: number, y: number): boolean {
  return !!rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export class RouletteRenderer {
  protected _canvas!: HTMLCanvasElement;
  protected _sceneCanvas!: HTMLCanvasElement;
  protected ctx!: CanvasRenderingContext2D;
  private _displayCtx!: CanvasRenderingContext2D;
  private _sceneCtx!: CanvasRenderingContext2D;
  public sizeFactor = 1;

  private _resolution: RenderResolution = 'default';
  /** 논리 좌표계 크기. 모든 그리기·카메라 계산의 기준 */
  private _viewWidth = canvasWidth;
  private _viewHeight = canvasHeight;
  /** high/ultra 에서 논리 1 = 물리 픽셀 몇 개. default 에서는 씬 캔버스에 1:1 로 그리므로 1 */
  protected _pixelScale = 1;
  /** 광고 오버레이 shadowBlur 배율. default 에서 보이던 번짐 크기에 맞춘다 */
  private _adBlurScale = 1;

  protected _images: { [key: string]: HTMLImageElement } = Object.create(null);
  private localMarbleImages = new Map<string, HTMLCanvasElement>();
  protected _theme: ColorTheme = Themes.dark;
  private _ad: RoundAd | null = null;
  private _adImageCache: Map<string, HTMLImageElement> = new Map();
  private _adOverlay: AdOverlayState | null = null;
  private _resultCloseRect: AdRect | null = null;
  private _resultPopupClosed = false;
  private _lastResult: Marble[] | null = null;
  private _courseSilhouette: { path: string; outline: Path2D } | null = null;
  private _courseMascots = new Map<string, HTMLImageElement>();
  private _roundMascots?: StageDef['randomMascots'];
  private _roundMascotBackdrops: CourseMascotArt[] = [];
  private _courseStartY = 0;
  private _roundMarbleTiles: number[] = [];
  private _marbleMascotTiles = new Map<string, HTMLCanvasElement[]>();
  protected _keywordService: KeywordService;

  constructor() {
    this._keywordService = this.createKeywordService();
  }

  protected createKeywordService(): KeywordService {
    return new KeywordService();
  }

  get width() {
    return this._viewWidth;
  }

  get height() {
    return this._viewHeight;
  }

  get resolution(): RenderResolution {
    return this._resolution;
  }

  set resolution(value: RenderResolution) {
    if (this._resolution === value) return;
    this._resolution = value;
    if (this._canvas) this.refreshSize();
  }

  private get _isDirect() {
    return this._resolution !== 'default';
  }

  get canvas() {
    return this._canvas;
  }

  set theme(value: ColorTheme) {
    this._theme = value;
  }

  async init() {
    // 외부 키워드 서버가 느려도 룰렛 캔버스와 코스 렌더링은 먼저 시작한다.
    await this._load();
    void this._keywordService.init().catch((error) => {
      console.warn('[KeywordService] 초기화 실패:', error);
    });

    this._canvas = document.createElement('canvas');
    this._canvas.width = canvasWidth;
    this._canvas.height = canvasHeight;
    this._displayCtx = this._canvas.getContext('2d', {
      alpha: false,
    }) as CanvasRenderingContext2D;

    this._sceneCanvas = document.createElement('canvas');
    this._sceneCanvas.width = canvasWidth;
    this._sceneCanvas.height = canvasHeight;
    this._sceneCtx = this._sceneCanvas.getContext('2d', {
      alpha: false,
    }) as CanvasRenderingContext2D;
    this.ctx = this._sceneCtx;

    document.body.appendChild(this._canvas);

    const resizeObserver = new ResizeObserver(() => this.refreshSize());
    resizeObserver.observe(this._canvas);
    // 모니터를 옮겨 devicePixelRatio 만 바뀌는 경우는 ResizeObserver 가 잡지 못한다
    window.addEventListener('resize', () => this.refreshSize());
    this.refreshSize();
  }

  /** 화면 크기·dpr·해상도 모드가 바뀐 뒤 캔버스 크기를 다시 맞춘다 */
  refreshSize() {
    const rect = this._canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // 논리 크기는 모드와 무관하게 원래 계산 그대로
    const width = Math.max(rect.width / 2, 640);
    const height = (width / rect.width) * rect.height;
    this._viewWidth = width;
    this._viewHeight = height;
    this.sizeFactor = width / rect.width;

    const defaultDisplayWidth = Math.min(rect.width, MAX_DISPLAY_WIDTH);

    if (!this._isDirect) {
      // 같은 값을 다시 넣어도 캔버스가 지워지므로 바뀔 때만 넣는다 (resize·ResizeObserver 가 같이 불린다)
      setCanvasSize(this._sceneCanvas, width, height);
      setCanvasSize(this._canvas, defaultDisplayWidth, (defaultDisplayWidth / rect.width) * rect.height);
      this._pixelScale = 1;
      this._adBlurScale = 1;
      this.ctx = this._sceneCtx;
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    let scale = (rect.width * dpr) / width;
    if (this._resolution === 'high') {
      scale = Math.min(scale, HIGH_MAX_LONG_SIDE / Math.max(width, height));
    }
    // 작은 창에서도 기본 해상도보다 흐려지지는 않게
    scale = Math.max(1, scale);

    const physW = Math.max(1, Math.round(width * scale));
    const physH = Math.max(1, Math.round(height * scale));
    setCanvasSize(this._canvas, physW, physH);
    this._pixelScale = physW / width;
    // default 에서 오버레이 번짐은 표시 캔버스 픽셀 단위였다. 같은 화면 크기로 보이도록 환산
    this._adBlurScale = physW / defaultDisplayWidth;

    // 씬 캔버스는 쓰지 않으므로 메모리만 돌려준다
    setCanvasSize(this._sceneCanvas, 1, 1);
    this.ctx = this._displayCtx;
  }

  private async _loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((rs) => {
      const img = new Image();
      img.addEventListener('load', () => {
        rs(img);
      });
      img.addEventListener('error', () => {
        console.warn(`[이미지] 불러오지 못했습니다: ${url}`);
        rs(img);
      });
      img.src = url;
    });
  }

  private async _load(): Promise<void> {
    const loadPromises = [
      { name: '챔루', imgUrl: new URL('../assets/images/chamru.png', import.meta.url) },
      { name: '쿠빈', imgUrl: new URL('../assets/images/kubin.png', import.meta.url) },
      { name: '꽉변', imgUrl: new URL('../assets/images/kkwak.png', import.meta.url) },
      { name: '꽉변호사', imgUrl: new URL('../assets/images/kkwak.png', import.meta.url) },
      { name: '꽉 변호사', imgUrl: new URL('../assets/images/kkwak.png', import.meta.url) },
      { name: '주누피', imgUrl: new URL('../assets/images/junyoop.png', import.meta.url) },
      { name: '왈도쿤', imgUrl: new URL('../assets/images/waldokun.png', import.meta.url) },
    ].map(({ name, imgUrl }) => {
      return (async () => {
        this._images[name] = await this._loadImage(imgUrl.toString());
      })();
    });

    loadPromises.push(
      (async () => {
        await this._loadImage(new URL('../assets/images/ff.svg', import.meta.url).toString());
      })()
    );

    await Promise.all(loadPromises);
  }

  public async setLocalMarbleImage(name: string, file: File | null): Promise<void> {
    const key = name.trim().normalize('NFC');
    if (!file) {
      this.localMarbleImages.delete(key);
      return;
    }

    const bitmap = await createImageBitmap(file);
    try {
      const size = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('이미지 캔버스를 열 수 없습니다.');
      ctx.drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 128, 128);
      this.localMarbleImages.set(key, canvas);
    } finally {
      bitmap.close();
    }
  }

  public prepareRoundMascots(art: StageDef['randomMascots'], count: number, startY = 0) {
    this._courseStartY = startY;
    if (!art) {
      this._roundMascots = undefined;
      this._roundMascotBackdrops = [];
      this._roundMarbleTiles = [];
      return;
    }
    const tileCount = art.grid.columns * art.grid.rows;
    const pickTile = () => Math.floor(Math.random() * tileCount);
    this._roundMarbleTiles = Array.from({ length: count }, pickTile);
    this._roundMascots = art;
    const sources = shuffle(
      [{ source: art.source, grid: art.grid }, ...(art.backgroundSources ?? [])].flatMap((background) => {
        const tiles = background.grid ? background.grid.columns * background.grid.rows : 1;
        this.courseMascotImage(background.source);
        return Array.from({ length: tiles }, (_, tile) => ({ ...background, tile }));
      })
    );
    this._roundMascotBackdrops = art.placements.map((placement, index) => {
      const { tile, ...background } = sources[index % sources.length];
      return {
        ...background,
        opacity: art.opacity,
        placements: [{ ...placement, tile, x: placement.x + (Math.random() - 0.5) * 3 }],
      };
    });
    this.courseMascotImage(art.source);
  }

  private getMarbleImage({ name, id }: Marble): CanvasImageSource | undefined {
    return (
      this.localMarbleImages.get(name.trim().normalize('NFC')) ??
      this.marbleMascotImage(this._roundMarbleTiles[id]) ??
      this._images[name] ??
      this._keywordService.getSprite(name)
    );
  }

  private marbleMascotImage(tile: number | undefined): HTMLCanvasElement | undefined {
    const art = this._roundMascots;
    if (tile === undefined || !art) return;
    const source = this.courseMascotImage(art.source);
    if (!source) return;
    let icons = this._marbleMascotTiles.get(art.source);
    if (!icons) {
      icons = [];
      this._marbleMascotTiles.set(art.source, icons);
    }
    if (icons[tile]) return icons[tile];

    const w = source.naturalWidth / art.grid.columns;
    const h = source.naturalHeight / art.grid.rows;
    const size = 0.66 * Math.min(w, h);
    const x = (tile % art.grid.columns) * w + w / 2 - size / 2;
    const y = Math.floor(tile / art.grid.columns) * h + h * 0.45 - size / 2;
    const icon = document.createElement('canvas');
    icon.width = icon.height = 128;
    const ctx = icon.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(source, x, y, size, size, 0, 0, 128, 128);
    icons[tile] = icon;
    return icon;
  }

  protected onBeforeEntities(): void {}
  /** 장애물 아래에 월드 좌표로 덧그리는 그림 (테스트 플레이의 진행도 지도) */
  public debugDraw: ((ctx: CanvasRenderingContext2D) => void) | null = null;
  protected onAfterScene(): void {}

  setAd(ad: RoundAd | null): void {
    this._ad = ad;
    if (!ad) return;
    this.preloadAdImages([...Object.values(ad.creatives), ad.qrImage]);
  }

  /** 소재를 미리 받아둔다. 여기서 만든 엘리먼트를 나중에 그대로 그리므로 캐시 헤더와 무관하게 즉시 뜬다 */
  preloadAdImages(srcs: (string | undefined)[]): void {
    for (const src of srcs) {
      if (src) this.cacheAdImage(src);
    }
  }

  private adImage(src?: string): HTMLImageElement | undefined {
    return src ? this._adImageCache.get(src) : undefined;
  }

  private cacheAdImage(src: string): HTMLImageElement {
    const cached = this._adImageCache.get(src);
    if (cached) return cached;
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.src = src;
    this._adImageCache.set(src, el);
    return el;
  }

  showAdOverlay(mode: AdOverlayMode): void {
    if (!this._ad || !this._ad.slots?.includes(mode)) return;
    this._adOverlay = { mode, ad: this._ad, since: performance.now(), endingSince: undefined };
  }

  getAdHitAt(x: number, y: number): AdHit | null {
    const overlay = this._adOverlay;
    if (!overlay || overlay.endingSince !== undefined) return null;

    if (inRect(overlay.closeRect, x, y)) return { type: 'close' };

    const link = overlay.ad.linkUrl;
    if (link && inRect(overlay.clickRect, x, y)) return { type: 'link', url: link };

    return null;
  }

  hideAdOverlay(): void {
    if (this._adOverlay && this._adOverlay.endingSince === undefined) {
      this._adOverlay.endingSince = performance.now();
    }
  }

  private renderAdOverlay(renderParameters: RenderParameters): void {
    const overlay = this._adOverlay;
    if (!overlay) return;

    if (overlay.mode === 'result' && !renderParameters.result) {
      this.hideAdOverlay();
    }

    try {
      this._displayCtx.save();
      if (this._isDirect) {
        // 프레임 시작 때 건 논리 → 물리 배율이 이미 걸려 있다
        this._displayCtx.setTransform(this._pixelScale, 0, 0, this._pixelScale, 0, 0);
      } else {
        const scale = this._canvas.width / this.width;
        this._displayCtx.setTransform(scale, 0, 0, scale, 0, 0);
      }
      const alive = drawAdOverlay(
        this._displayCtx,
        this.width,
        this.height,
        overlay,
        {
          preroll: this.adImage(overlay.ad.creatives.preroll),
          result: this.adImage(overlay.ad.creatives.result),
          qr: this.adImage(overlay.ad.qrImage),
        },
        this._adBlurScale
      );
      this._displayCtx.restore();
      if (!alive) this._adOverlay = null;
    } catch (e) {
      this._displayCtx.restore();
      console.error('[ads] 오버레이 렌더링 실패, 이번 노출은 건너뜁니다', e);
      this._adOverlay = null;
    }
  }

  private renderAdBoards(stage: StageDef): void {
    const ad = this._ad;
    if (!ad || !ad.slots?.includes('goal') || !stage.adBoards?.length) return;

    const img = this.adImage(ad.creatives.goal);
    if (!img?.complete || img.naturalWidth === 0) return;

    try {
      this.ctx.save();
      for (const board of stage.adBoards) {
        const w = board.w ?? 4;
        const h = board.h ?? 1;
        const x = board.x - w / 2;
        const y = board.y - h / 2;
        this.ctx.drawImage(img, x, y, w, h);
      }
    } catch (e) {
      console.error('[ads] 광고판 렌더링 실패, 이번 게재는 건너뜁니다', e);
      this._ad = null;
    } finally {
      this.ctx.restore();
    }
  }

  private renderCourseSign(
    style: NonNullable<StageDef['courseStyle']>,
    { w, heading, caption }: NonNullable<StageDef['courseStyle']>['startSign'],
    x: number,
    y: number
  ) {
    const ctx = this.ctx;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 0.84, w, 1.68, 0.18);
    ctx.fillStyle = style.background[1];
    ctx.fill();
    ctx.strokeStyle = style.accent;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 0.55px "Malgun Gothic", sans-serif';
    ctx.fillText(heading, x, y - 0.22, w - 0.65);
    ctx.fillStyle = style.accent;
    ctx.font = 'bold 0.32px "Malgun Gothic", sans-serif';
    ctx.fillText(caption, x, y + 0.35, w - 0.65);
    ctx.restore();
  }

  private courseMascotImage(source: string): HTMLImageElement | undefined {
    let image = this._courseMascots.get(source);
    if (!image) {
      image = new Image();
      image.src = source;
      this._courseMascots.set(source, image);
    }
    return image.complete && image.naturalWidth ? image : undefined;
  }

  private renderCourseMascot(art: CourseMascotArt) {
    const image = this.courseMascotImage(art.source);
    if (!image) return;

    const columns = art.grid?.columns ?? 1;
    const rows = art.grid?.rows ?? 1;
    const tileWidth = image.naturalWidth / columns;
    const tileHeight = image.naturalHeight / rows;
    const longestSide = Math.max(tileWidth, tileHeight);
    this.ctx.save();
    this.ctx.globalAlpha = art.opacity ?? 0.36;
    for (const { tile = 0, x, y, size } of art.placements) {
      const sx = (tile % columns) * tileWidth;
      const sy = Math.floor(tile / columns) * tileHeight;
      const w = (size * tileWidth) / longestSide;
      const h = (size * tileHeight) / longestSide;
      this.ctx.drawImage(image, sx, sy, tileWidth, tileHeight, x - w / 2, y - h / 2, w, h);
    }
    this.ctx.restore();
  }

  render(renderParameters: RenderParameters, uiObjects: UIObject[]) {
    this._theme = renderParameters.theme;
    const { stage } = renderParameters;
    const builtinStage = stages.includes(stage) ? stage : undefined;
    const courseStyle = builtinStage?.courseStyle;
    // 이후 모든 그리기는 논리 좌표 기준 (default 에서는 배율 1)
    this.ctx.setTransform(this._pixelScale, 0, 0, this._pixelScale, 0, 0);
    this.ctx.fillStyle = this._theme.background;
    if (courseStyle) {
      const backdrop = this.ctx.createLinearGradient(0, 0, 0, this.height);
      backdrop.addColorStop(0, courseStyle.background[0]);
      backdrop.addColorStop(1, courseStyle.background[1]);
      this.ctx.fillStyle = backdrop;
    }
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.ctx.save();
    this.ctx.scale(initialZoom, initialZoom);
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    this.ctx.font = '0.4pt sans-serif';
    this.ctx.lineWidth = 3 / (renderParameters.camera.zoom + initialZoom);
    renderParameters.camera.renderScene(this.ctx, { x: this.width, y: this.height }, () => {
      for (const zone of courseStyle?.hellZones ?? []) {
        this.ctx.fillStyle = zone.tint;
        this.ctx.fillRect(-40, zone.start, 80, zone.end - zone.start);
      }
      if (courseStyle?.silhouette) {
        const { path, color } = courseStyle.silhouette;
        if (this._courseSilhouette?.path !== path) this._courseSilhouette = { path, outline: new Path2D(path) };
        this.ctx.fillStyle = color;
        this.ctx.fill(this._courseSilhouette.outline);
      }
      if (courseStyle) {
        for (const art of courseStyle.mascots ?? []) this.renderCourseMascot(art);
        for (const sign of courseStyle.signs) this.renderCourseSign(courseStyle, sign, sign.x, sign.y);
      }
      for (const backdrop of this._roundMascotBackdrops) this.renderCourseMascot(backdrop);
      for (const art of builtinStage?.courseArtwork ?? []) {
        if (art.anchor !== 'start') this.renderCourseMascot(art);
      }
      this.renderAdBoards(stage);
      this.onBeforeEntities();
      this.debugDraw?.(this.ctx);
      this.renderEntities(renderParameters.entities);
      this.renderEffects(renderParameters);
      this.renderMarbles(renderParameters);
    });
    this.ctx.restore();
    this.onAfterScene();

    uiObjects.forEach((obj) => obj.render(this.ctx, renderParameters, this.width, this.height));
    const waitingToStart = !renderParameters.isRunning && !renderParameters.result &&
      renderParameters.winnerRevealSeconds === null;
    const startArtwork = builtinStage?.courseArtwork?.find(({ anchor }) => anchor === 'start');
    const distanceFromStart = renderParameters.camera.y - this._courseStartY;
    if (startArtwork && (waitingToStart || (renderParameters.isRunning && distanceFromStart < 15))) {
      const size = Math.min(this.width * 0.5, 280);
      this.renderCourseMascot({
        ...startArtwork,
        opacity: waitingToStart ? 1 : Math.min(1, (15 - distanceFromStart) / 6),
        placements: [{ x: this.width / 2, y: this.height * 0.15, size }],
      });
    }
    const countdown = renderParameters.gateCountdown;
    if (courseStyle && (waitingToStart || countdown !== null)) {
      const scale = Math.min(48, this.width / 13);
      this.ctx.save();
      this.ctx.translate(this.width / 2, this.height * 0.18);
      this.ctx.scale(scale, scale);
      const sign =
        countdown === null
          ? courseStyle.startSign
          : { w: 5.2, heading: String(Math.ceil(countdown)), caption: '자정에 금고문이 열립니다' };
      this.renderCourseSign(courseStyle, sign, 0, 0);
      this.ctx.restore();
    }
    this.renderWinnerProgress(renderParameters);
    this.renderResult(renderParameters);
    this.renderWinnerReveal(renderParameters);
    renderParameters.particleManager.render(this.ctx);

    if (!this._isDirect) {
      this._displayCtx.drawImage(this._sceneCanvas, 0, 0, this._canvas.width, this._canvas.height);
    }
    this.renderAdOverlay(renderParameters);
  }

  private renderEntities(entities: MapEntityState[]) {
    this.ctx.save();
    entities.forEach((entity) => {
      const transform = this.ctx.getTransform();
      this.ctx.translate(entity.x, entity.y);
      this.ctx.rotate(entity.angle);
      this.ctx.fillStyle = entity.shape.color ?? this._theme.entity[entity.shape.type].fill;
      this.ctx.strokeStyle = entity.shape.color ?? this._theme.entity[entity.shape.type].outline;
      // shadowBlur 는 변환 행렬을 따르지 않는 물리 픽셀 값이라 배율을 직접 곱한다
      this.ctx.shadowBlur = this._theme.entity[entity.shape.type].bloomRadius * this._pixelScale;
      this.ctx.shadowColor =
        entity.shape.bloomColor ?? entity.shape.color ?? this._theme.entity[entity.shape.type].bloom;
      const shape = entity.shape;
      switch (shape.type) {
        case 'polyline':
          if (shape.points.length > 0) {
            this.ctx.beginPath();
            this.ctx.moveTo(shape.points[0][0], shape.points[0][1]);
            for (let i = 1; i < shape.points.length; i++) {
              this.ctx.lineTo(shape.points[i][0], shape.points[i][1]);
            }
            this.ctx.stroke();
          }
          break;
        case 'box': {
          const w = shape.width * 2;
          const h = shape.height * 2;
          this.ctx.rotate(shape.rotation);
          if (shape.fillColor) this.ctx.fillStyle = shape.fillColor;
          this.ctx.fillRect(-w / 2, -h / 2, w, h);
          if (shape.facets) {
            this.ctx.fillStyle = '#c4f4ff18';
            this.ctx.beginPath();
            this.ctx.moveTo(-w / 2, -h / 2);
            this.ctx.lineTo(w / 2, -h / 2);
            this.ctx.lineTo(-w / 2, h / 2);
            this.ctx.closePath();
            this.ctx.fill();
          }
          this.ctx.strokeRect(-w / 2, -h / 2, w, h);
          if (shape.decal) {
            const image = this.courseMascotImage(shape.decal.source);
            if (image) {
              const width = shape.decal.width;
              const height = (width * image.naturalHeight) / image.naturalWidth;
              this.ctx.rotate(-shape.rotation);
              this.ctx.shadowColor = 'transparent';
              this.ctx.drawImage(image, -width / 2, -height / 2, width, height);
            }
          }
          break;
        }
        case 'circle':
          this.ctx.beginPath();
          this.ctx.arc(0, 0, shape.radius, 0, Math.PI * 2, false);
          this.ctx.stroke();
          break;
      }

      this.ctx.setTransform(transform);
    });
    this.ctx.restore();
  }

  private renderEffects({ effects, camera }: RenderParameters) {
    effects.forEach((effect) => effect.render(this.ctx, camera.zoom * initialZoom, this._theme));
  }

  private renderMarbles({ marbles, camera, stage, winnerRange, winners, size, rankFromLast, hasMultipleEntries }: RenderParameters) {
    const firstIndex = winnerRange.start - winners.length;
    const lastIndex = winnerRange.end - winners.length;
    const nameSize = stage.finishCorridor ? (marbles.length >= 28 ? 9 : 13.5) : 16;

    const viewPort = { x: camera.x, y: camera.y, w: size.x, h: size.y, zoom: camera.zoom * initialZoom };
    marbles.forEach((marble, i) => {
      marble.render(
        this.ctx,
        camera.zoom * initialZoom,
        !(rankFromLast && hasMultipleEntries) && i >= firstIndex && i <= lastIndex,
        false,
        this.getMarbleImage(marble),
        viewPort,
        this._theme,
        nameSize
      );
    });
  }

  private renderResult(params: RenderParameters) {
    const result = params.result;
    // 새 결과가 나오면(또는 리셋되면) 닫힘 상태를 푼다. _result는 확정될 때마다 새 배열이다
    if (result !== this._lastResult) {
      this._lastResult = result;
      this._resultPopupClosed = false;
    }
    this._resultCloseRect = null;
    if (!result || this._resultPopupClosed) return;
    // 1명이면 기존 하단 Winner 표시, 여러명이면 화면 중앙 당첨자 목록 팝업
    if (result.length === 1 && !params.rankFromLast) {
      this.renderWinner(result[0], params.theme);
    } else {
      this.renderWinnerList(result, params);
    }
  }

  private renderWinnerReveal({ rankFromLast, isRunning, marbles, finalRoster, revealFinalists, winnerRevealSeconds, cutoffAnnouncement }: RenderParameters) {
    const lastTwo = rankFromLast && isRunning && marbles.length === 2;
    if (!lastTwo && winnerRevealSeconds === null) {
      if (!isRunning || !rankFromLast) return;
      if (finalRoster) {
        const cutoff = cutoffAnnouncement && `${cutoffAnnouncement.rank}등 확정 · ${cutoffAnnouncement.marble.name}`;
        this.renderAnnouncement(`남은 참가자 · ${finalRoster.length}명`, finalRoster, true, cutoff);
      } else if (cutoffAnnouncement) {
        this.renderAnnouncement(`${cutoffAnnouncement.rank}등 확정`, [cutoffAnnouncement.marble]);
      }
      return;
    }
    const finalists = pickLastUniqueWinners(revealFinalists ?? marbles, 2).sort((a, b) => a.id - b.id);
    const label = winnerRevealSeconds === null
      ? (finalists.length === 2 ? '최종 두 구슬' : '최종 후보')
      : `1등 발표 · ${Math.max(1, Math.ceil(winnerRevealSeconds))}초`;
    this.renderAnnouncement(label, finalists);
  }

  private renderAnnouncement(label: string, finalists: Marble[], showRoster = false, cutoff?: string) {
    const ctx = this.ctx;
    const w = showRoster ? Math.min(this.width - 20, 86 * finalists.length + 24) : Math.min(this.width * 0.72, 385);
    const x = (this.width - w) / 2;
    const y = showRoster ? 10 : Math.max(10, this.height * 0.075);
    const h = (showRoster ? 62 : 67) + (cutoff ? 23 : 0);
    ctx.save();
    ctx.fillStyle = '#171614fa';
    ctx.strokeStyle = '#8d744c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 11);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f1ce8d';
    ctx.font = `700 ${showRoster ? 16 : 17}px "Malgun Gothic", sans-serif`;
    ctx.fillText(label, x + w / 2, y + (showRoster ? 17 : 19), w - 20);
    if (finalists.length === 1 && !showRoster) {
      ctx.fillStyle = '#fff5df';
      ctx.font = '800 24px "Malgun Gothic", sans-serif';
      ctx.fillText(finalists[0].name, x + w / 2, y + 47, w - 24);
      ctx.restore();
      return;
    }
    const cellWidth = (w - 24) / finalists.length;
    const showDots = !showRoster || cellWidth >= 55;
    ctx.font = `700 ${showRoster ? Math.max(11, Math.min(20, cellWidth / 2.4)) : 22}px "Malgun Gothic", sans-serif`;
    ctx.textAlign = showDots ? 'left' : 'center';
    finalists.forEach((marble, i) => {
      const cellX = x + 12 + i * cellWidth;
      if (showDots) {
        ctx.fillStyle = marble.color;
        ctx.beginPath();
        ctx.arc(cellX + 8, y + (showRoster ? 43 : 46), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f9f5ef';
      ctx.fillText(marble.name, cellX + (showDots ? 20 : cellWidth / 2), y + (showRoster ? 43 : 46), Math.max(1, cellWidth - (showDots ? 26 : 4)));
    });
    if (cutoff) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f1ce8d';
      ctx.font = '700 14px "Malgun Gothic", sans-serif';
      ctx.fillText(cutoff, x + w / 2, y + h - 15, w - 20);
    }
    ctx.restore();
  }

  /** 결과 팝업 닫기 버튼을 눌렀는지 */
  getResultCloseHitAt(x: number, y: number): boolean {
    return inRect(this._resultCloseRect ?? undefined, x, y);
  }

  closeResultPopup(): void {
    this._resultPopupClosed = true;
  }

  /**
   * 여러명 모드에서 확정된 당첨자를 좌측 상단에 상시 표시한다.
   * 우측은 랭킹 리스트가 구슬 수만큼 내려오므로 겹친다. 좌측은 미니맵이 세로로 긴
   * 스트립이라 그 오른쪽에 붙인다.
   */
  private renderWinnerProgress({ stage, marbles, winners, winnerRange, result, isRunning, rankFromLast, hasMultipleEntries, finalRoster, cutoffAnnouncement }: RenderParameters) {
    const { start, end } = winnerRange;
    if (stage.finishCorridor && (result || (!finalRoster && marbles.length <= 2))) return;
    if (rankFromLast && hasMultipleEntries && !result && !finalRoster) return;
    if (end <= start || (!isRunning && !result)) return;

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    const total = end - start + 1;
    // 결승에서 같은 이름의 구슬이 아직 남아 있으면 그 사람의 순위는 미확정이다.
    const confirmed = result ?? (hasMultipleEntries && finalRoster
      ? pickLastUniqueWinners([...winners, ...finalRoster], total).slice(finalRoster.length).reverse()
      : winners.slice(start, end + 1));
    if (!confirmed.length) return;

    const panelY = finalRoster ? MINIMAP_INSET + (cutoffAnnouncement ? 98 : 75) : MINIMAP_INSET;
    const fitLineHeight = finalRoster ? (h - panelY - MINIMAP_INSET) / (Math.min(confirmed.length, 10) + 2.55) : Infinity;
    const lineHeight = Math.min(24, Math.max(14, h * 0.042), Math.max(12, fitLineHeight));
    const pad = lineHeight * 0.6;
    const rankWidth = lineHeight * 1.9;
    const headerFont = `bold ${lineHeight * 0.7}px sans-serif`;
    const rankFont = `${lineHeight * 0.6}px sans-serif`;
    const nameFont = `bold ${lineHeight * 0.72}px sans-serif`;

    const header = rankFromLast ? `당첨자 ${confirmed.length} / ${total}` : `Winners ${confirmed.length} / ${total}`;

    const maxRows = Math.max(1, Math.min(3, Math.floor((h * 0.4) / lineHeight) - 2));
    const hidden = finalRoster ? 0 : Math.max(0, confirmed.length - maxRows);
    const shown = confirmed.slice(hidden);
    const foldLabel = rankFromLast ? `외 ${hidden}명` : `+${hidden} more`;
    const rowsPerColumn = finalRoster ? Math.max(1, Math.floor((h - panelY - MINIMAP_INSET) / lineHeight - 2.55)) : shown.length;
    const columns = Math.ceil(shown.length / rowsPerColumn);

    ctx.save();

    ctx.font = headerFont;
    const headerWidth = ctx.measureText(header).width;
    ctx.font = nameFont;
    let contentW = 0;
    for (const marble of shown) {
      contentW = Math.max(contentW, rankWidth + ctx.measureText(marble.name).width);
    }
    if (hidden > 0) {
      ctx.font = rankFont;
      contentW = Math.max(contentW, ctx.measureText(foldLabel).width);
    }

    const maxPanelWidth = w * (columns > 1 ? 0.65 : PROGRESS_MAX_WIDTH_RATIO);
    const panelW = Math.min(Math.max(headerWidth, (contentW + pad) * columns - pad) + pad * 2, maxPanelWidth);
    const columnWidth = (panelW - pad) / columns;
    const rows = Math.min(shown.length, rowsPerColumn) + (hidden > 0 ? 1 : 0);
    // 헤더와 목록 사이 간격은 목록이 있을 때만 준다. 항상 주면 당첨자가 없을 때
    // 아래쪽에만 빈 공간이 남아 위아래 여백이 어긋난다
    const headerGap = rows > 0 ? lineHeight * 0.35 : 0;
    const panelH = pad * 2 + lineHeight + headerGap + rows * lineHeight;
    const panelX = MINIMAP_INSET + MINIMAP_WIDTH + pad;

    ctx.fillStyle = '#101926ed';
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 12);
    ctx.fill();
    ctx.strokeStyle = PROGRESS_ACCENT;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = headerFont;
    ctx.fillStyle = '#e7f0fa';
    ctx.fillText(header, panelX + pad, panelY + pad + lineHeight / 2, panelW - 2 * pad);

    let firstRowY = panelY + pad + lineHeight + headerGap + lineHeight / 2;
    if (hidden > 0) {
      ctx.font = rankFont;
      ctx.fillStyle = '#adc0d4';
      ctx.fillText(foldLabel, panelX + pad, firstRowY);
      firstRowY += lineHeight;
    }

    shown.forEach((marble, i) => {
      const x = panelX + Math.floor(i / rowsPerColumn) * columnWidth;
      const y = firstRowY + (i % rowsPerColumn) * lineHeight;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y - lineHeight / 2, columnWidth, lineHeight);
      ctx.clip();

      ctx.font = rankFont;
      ctx.fillStyle = '#ffe09a';
      const index = hidden + i;
      const label = rankFromLast ? `${result ? index + 1 : total - index}등` : `#${start + index + 1}`;
      ctx.fillText(label, x + pad, y);

      ctx.font = nameFont;
      ctx.fillStyle = '#e7f0fa';
      ctx.fillText(marble.name, x + pad + rankWidth, y, Math.max(1, columnWidth - pad - rankWidth));
      ctx.restore();
    });

    ctx.restore();
  }

  /** 1등과 나머지 당첨자를 발표 화면에 표시한다. */
  private renderWinnerList(winners: Marble[], { winnerRange, rankFromLast, resultMarbleRanks }: RenderParameters) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const lineHeight = Math.min(40, Math.max(18, h * 0.078));
    const padding = lineHeight * 0.62;
    const titleHeight = lineHeight * 1.45;
    const champion = rankFromLast ? winners[0] : undefined;
    const championHeight = champion ? lineHeight * 2.6 : 0;
    const listed = champion ? winners.slice(1) : winners;
    const availableRows = Math.max(1, Math.floor(
      (h * RESULT_PANEL_MAX_HEIGHT_RATIO - titleHeight - championHeight - padding) / lineHeight
    ));
    const cols = Math.max(champion && listed.length >= 7 ? 2 : 1, Math.ceil(listed.length / availableRows));
    const rows = Math.ceil(listed.length / cols);
    const maxColWidth = champion && cols <= 2 ? RESULT_COLUMN_MAX_WIDTH * 1.4 : RESULT_COLUMN_MAX_WIDTH;
    const colWidth = Math.min(maxColWidth, (w * RESULT_PANEL_MAX_WIDTH_RATIO - padding * 2) / cols);
    const panelW = colWidth * cols + padding * 2;
    const panelH = titleHeight + championHeight + rows * lineHeight + padding;
    const panelX = (w - panelW) / 2;
    const panelY = (h - panelH) / 2;

    ctx.save();
    ctx.fillStyle = '#08090bdb';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#141618';
    ctx.strokeStyle = '#735f43';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eee9df';
    ctx.font = `700 ${lineHeight * 0.81}px "Malgun Gothic", sans-serif`;
    const title = rankFromLast ? '최종 당첨자 · ' + winners.length + '명' : 'Winners · ' + winners.length;
    ctx.fillText(title, w / 2, panelY + titleHeight / 2, panelW - padding);
    if (!rankFromLast) this._resultCloseRect = drawCloseCircle(ctx, panelX + panelW, panelY, closeButtonSize(h), '#222');

    if (champion) {
      const top = panelY + titleHeight;
      const gold = ctx.createLinearGradient(0, top, 0, top + championHeight);
      gold.addColorStop(0, '#3b3021');
      gold.addColorStop(1, '#28231d');
      ctx.fillStyle = gold;
      ctx.strokeStyle = '#826842';
      ctx.beginPath();
      ctx.roundRect(panelX + padding, top, panelW - padding * 2, championHeight - padding * 0.45, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffdf90';
      ctx.font = '700 ' + lineHeight * 0.7 + 'px "Malgun Gothic", sans-serif';
      ctx.fillText('1등', w / 2, top + lineHeight * 0.48);
      ctx.fillStyle = '#fff5d7';
      ctx.font = '800 ' + lineHeight * 1.46 + 'px "Malgun Gothic", sans-serif';
      ctx.fillText(champion.name, w / 2, top + lineHeight * 1.55, panelW - padding * 3);
    }

    const rankWidth = lineHeight * 1.45;
    const avatarRadius = lineHeight * 0.3;
    listed.forEach((marble, i) => {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const x = panelX + padding + col * colWidth;
      const y = panelY + titleHeight + championHeight + row * lineHeight + lineHeight / 2;
      const rank = champion ? i + 2 : winnerRange.start + i + 1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y - lineHeight / 2, colWidth, lineHeight);
      ctx.clip();
      ctx.fillStyle = '#202225';
      ctx.beginPath();
      ctx.roundRect(x + 2, y - lineHeight * 0.43, colWidth - 4, lineHeight * 0.86, 6);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = rank === 2 ? '#d8e8fc' : rank === 3 ? '#efbf9d' : '#c5d7e9';
      ctx.font = '700 ' + lineHeight * 0.56 + 'px "Malgun Gothic", sans-serif';
      ctx.fillText(rankFromLast ? rank + '등' : '#' + rank, x + rankWidth / 2, y);

      const avatarX = x + rankWidth + avatarRadius;
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarX, y, avatarRadius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = marble.color;
      ctx.fill();
      const avatar = this.getMarbleImage(marble);
      if (avatar) ctx.drawImage(avatar, avatarX - avatarRadius, y - avatarRadius, avatarRadius * 2, avatarRadius * 2);
      ctx.restore();

      const marbleRank = resultMarbleRanks?.get(marble);
      let rankDetailWidth = 0;
      if (marbleRank !== undefined && marbleRank !== rank && colWidth > 140) {
        const label = `구슬 ${marbleRank}위`;
        ctx.textAlign = 'right';
        ctx.fillStyle = '#d2bb92';
        ctx.font = `600 ${lineHeight * 0.36}px "Malgun Gothic", sans-serif`;
        rankDetailWidth = ctx.measureText(label).width + 14;
        ctx.fillText(label, x + colWidth - 8, y);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f1f6fc';
      ctx.font = '700 ' + lineHeight * 0.69 + 'px "Malgun Gothic", sans-serif';
      const nameInset = rankWidth + avatarRadius * 2 + lineHeight * 0.26;
      ctx.fillText(marble.name, x + nameInset, y, Math.max(1, colWidth - nameInset - rankDetailWidth - 5));
      ctx.restore();
    });
    ctx.restore();
  }

  private renderWinner(winner: Marble, theme: ColorTheme) {
    this.ctx.save();
    this.ctx.fillStyle = theme.winnerBackground;
    this.ctx.fillRect(this.width / 2, this.height - winnerAreaHeight, this.width / 2, winnerAreaHeight);

    // Draw marble image or colored circle
    const marbleSize = 100;
    const marbleCenterX = this.width - marbleSize / 2 - 20;
    const marbleCenterY = this.height - winnerAreaHeight / 2;
    const marbleImage = this.getMarbleImage(winner);

    if (marbleImage) {
      this.ctx.drawImage(
        marbleImage,
        marbleCenterX - marbleSize / 2,
        marbleCenterY - marbleSize / 2,
        marbleSize,
        marbleSize
      );
    } else {
      this.ctx.beginPath();
      this.ctx.arc(marbleCenterX, marbleCenterY, marbleSize / 2, 0, Math.PI * 2);
      this.ctx.fillStyle = `hsl(${winner.hue} 100% ${theme.marbleLightness})`;
      this.ctx.fill();
    }

    this.ctx.fillStyle = theme.winnerText;
    this.ctx.strokeStyle = theme.winnerOutline;

    this.ctx.font = 'bold 48px sans-serif';
    this.ctx.textAlign = 'right';
    this.ctx.lineWidth = 4;
    const textRightX = marbleCenterX - marbleSize / 2 - 20;
    if (theme.winnerOutline) {
      this.ctx.strokeText('Winner', textRightX, this.height - 120 + WINNER_TEXT_OFFSET);
    }

    this.ctx.fillText('Winner', textRightX, this.height - 120 + WINNER_TEXT_OFFSET);
    this.ctx.font = 'bold 72px sans-serif';
    this.ctx.fillStyle = `hsl(${winner.hue} 100% ${theme.marbleLightness})`;
    if (theme.winnerOutline) {
      this.ctx.strokeText(winner.name, textRightX, this.height - 55 + WINNER_TEXT_OFFSET);
    }
    this.ctx.fillText(winner.name, textRightX, this.height - 55 + WINNER_TEXT_OFFSET);
    this.ctx.restore();
  }
}
