import type { MapEntity } from '../types/MapEntity.type';
import { blueVaultStage, midnightTreeStage, mgSymbolStage, yearEndStage } from './yearEndStage';

export type AdBoard = {
  x: number;
  y: number;
  w?: number;
  h?: number;
};

type CourseSign = { w: number; heading: string; caption: string };

export type CourseMascotArt = {
  source: string;
  grid?: { columns: number; rows: number };
  opacity?: number;
  placements: { tile?: number; x: number; y: number; size: number }[];
};

export type StageDef = {
  title: string;
  entities?: MapEntity[];
  goalY: number;
  zoomY: number;
  /** 참가자 수에 맞춰 출발 폭을 넓히고 이 높이에서 기존 코스로 연결한다. */
  singleRowStart?: { left: number; right: number; mergeY: number };
  /** 라운드마다 구슬과 코스 배경에 무작위로 배정할 캐릭터 이미지. */
  randomMascots?: CourseMascotArt & {
    grid: NonNullable<CourseMascotArt['grid']>;
    backgroundSources?: Pick<CourseMascotArt, 'source' | 'grid'>[];
  };
  /** 내장 맵에서 결승 후보 대신 가장 많은 구슬이 모인 무리를 따라간다. */
  cameraFollowCrowd?: boolean;
  /** 결승선을 포함하는 통로의 양쪽 벽. 좌표는 위에서 아래 순이다. */
  finishCorridor?: { left: [number, number][]; right: [number, number][]; retryStartY: number };
  /** 맵의 고정 위치에 표시하는 이미지. */
  courseArtwork?: (CourseMascotArt & { anchor?: 'start' })[];
  /** 내장 맵의 소규모·대규모 경주 재생 속도. 물리 스텝 크기는 유지한다. */
  replaySpeed?: { smallRace: number; largeRace: number };
  /** 구슬 도착 후 열리는 문과, 같은 도착 시점부터 따로 시간을 재는 후속 차단막. */
  timedGate?: {
    triggerY: number;
    seconds: number;
    barrier?: MapEntity;
    wallClock?: boolean;
    followUp?: { seconds: number; barriers: MapEntity[] };
  };
  /** 내장 맵에서 수평으로 왕복하는 물리 장애물. */
  movingObstacles?: { entity: MapEntity; travel: number; period: number; phase?: number }[];
  /** 내장 맵의 배경과 코스 안내판. 물리에는 영향을 주지 않는다. */
  courseStyle?: {
    background: [string, string];
    accent: string;
    /** 구간별 지옥 분위기를 코스 뒤에 은은하게 덧입힌다. */
    hellZones?: { start: number; end: number; tint: string }[];
    mascots?: CourseMascotArt[];
    silhouette?: { path: string; color: string };
    startSign: CourseSign;
    signs: (CourseSign & { x: number; y: number })[];
  };
  adBoards?: AdBoard[];
  /** 순위 계산 보조 정보 (물리에는 영향 없음) */
  progress?: ProgressHints;
  /** 연출 구역. 있으면 zoomY 대신 이 구역들로 줌인과 슬로모션을 건다 */
  zoomZones?: ZoomZone[];
  /** 카메라 구역. 카메라가 주목하는 구슬이 구역 안에 있으면 구슬 대신 구역 전체를 화면에 담는다 (결승 줌인 중에는 쓰지 않는다) */
  cameraZones?: CameraZone[];
};

/** 연출 구역 (x, y 는 가운데, w, h 는 전체 크기). 가운데로 갈수록 연출이 세진다 */
export type ZoomZone = {
  x: number;
  y: number;
  w: number;
  h: number;
};

/** 카메라 구역 (x, y 는 가운데, w, h 는 전체 크기) */
export type CameraZone = {
  x: number;
  y: number;
  w: number;
  h: number;
};

/** 일방통행 선: 시작점 → 끝점 방향의 오른쪽으로만 통과할 수 있다고 보고 순위를 계산한다 */
export type OneWayLine = {
  from: [number, number];
  to: [number, number];
};

export type ProgressHints = {
  oneWays?: OneWayLine[];
};

const potOfGreedStage: StageDef = {
  title: 'Pot of greed',
  goalY: 91,
  zoomY: 92.5,
  adBoards: [{ x: 13.0, y: 75.5, w: 9.5, h: 2.375 }],
  // 바닥에 빠졌다 양옆으로 올라오는 구슬을 따라가면 화면 아래 빈 곳만 보이니 항아리 전체를 보여 준다
  cameraZones: [{ x: 13, y: 74, w: 24, h: 28 }],
  zoomZones: [{ x: 13, y: 77, w: 8, h: 10 }],
  entities: [
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [17, -300],
          [9, -300],
          [9, 8.5],
          [2, 15],
          [6, 61.5],
        ],
      },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [7, 67.2],
          [9, 85.2],
          [8, 84.9],
          [6, 84.6],
          [5, 78.6],
          [4, 66.6],
          [7, 67.2],
        ],
      },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [17, -300],
          [17, 8.5],
          [24, 15],
          [20, 61.5],
        ],
      },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [19, 67.2],
          [17, 85.2],
          [18, 84.9],
          [20, 84.6],
          [21, 78.6],
          [22, 66.6],
          [19, 67.2],
        ],
      },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [11, 77.4],
          [12, 78.6],
          [12, 91.8],
        ],
      },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [15, 77.4],
          [14, 78.6],
          [14, 91.8],
        ],
      },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [12, 85.8],
          [11, 86.4],
          [9, 87],
          [8, 87],
          [6, 86.4],
          [5, 85.8],
          [4, 84.6],
          [3, 78.6],
          [2, 66.6],
          [3, 63.6],
          [4, 62.4],
          [5, 61.8],
          [6, 61.5],
        ],
      },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [14, 85.8],
          [15, 86.4],
          [17, 87],
          [18, 87],
          [20, 86.4],
          [21, 85.8],
          [22, 84.6],
          [23, 78.6],
          [24, 66.6],
          [23, 63.6],
          [22, 62.4],
          [21, 61.8],
          [20, 61.5],
        ],
      },
    },
    {
      position: { x: 13, y: 20 },
      type: 'static',
      shape: {
        type: 'box',
        width: 3,
        height: 3,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 13, y: 55 },
      type: 'static',
      shape: {
        type: 'box',
        width: 3,
        height: 3,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 8, y: 37 },
      type: 'static',
      shape: {
        type: 'box',
        width: 2,
        height: 2,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 18, y: 37 },
      type: 'static',
      shape: {
        type: 'box',
        width: 2,
        height: 2,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 11, y: 12 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -3, restitution: 0 },
    },
    {
      position: { x: 15, y: 12 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 3, restitution: 0 },
    },
    {
      position: { x: 8, y: 87 },
      type: 'kinematic',
      shape: { type: 'box', width: 1, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -10, restitution: 0 },
    },
    {
      position: { x: 6, y: 86.4 },
      type: 'kinematic',
      shape: { type: 'box', width: 1.5, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -10, restitution: 0 },
    },
    {
      position: { x: 4, y: 84.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 1.5, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -10, restitution: 0 },
    },
    {
      position: { x: 3.5, y: 81.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -10, restitution: 0 },
    },
    {
      position: { x: 3, y: 78.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -10, restitution: 0 },
    },
    {
      position: { x: 2.75, y: 75.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -10, restitution: 0 },
    },
    {
      position: { x: 2.5, y: 72.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -10, restitution: 0 },
    },
    {
      position: { x: 2.25, y: 69.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -10, restitution: 0 },
    },
    {
      position: { x: 2, y: 66.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -10, restitution: 0 },
    },
    {
      position: { x: 18, y: 87 },
      type: 'kinematic',
      shape: { type: 'box', width: 1, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 10, restitution: 0 },
    },
    {
      position: { x: 20, y: 86.4 },
      type: 'kinematic',
      shape: { type: 'box', width: 1.5, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 10, restitution: 0 },
    },
    {
      position: { x: 22, y: 84.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 1.5, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 10, restitution: 0 },
    },
    {
      position: { x: 22.5, y: 81.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 10, restitution: 0 },
    },
    {
      position: { x: 23, y: 78.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 10, restitution: 0 },
    },
    {
      position: { x: 23.25, y: 75.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 10, restitution: 0 },
    },
    {
      position: { x: 23.5, y: 72.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 10, restitution: 0 },
    },
    {
      position: { x: 23.75, y: 69.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 10, restitution: 0 },
    },
    {
      position: { x: 24, y: 66.6 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 10, restitution: 0 },
    },
  ],
};

const nightFunnelY = 248;
const nightStageTitle = 'Yoru ni Kakeru';
const nightStart = { left: 3, right: 20, mergeY: 8 };
const potOffsetX = -1.5;
const potOffsetY = nightFunnelY - 38;
const potExitWidening = 0.6;
const potExitLeft = 12 - potExitWidening;
const potExitRight = 14 + potExitWidening;

// 항아리 바닥의 안쪽 턱을 내려 중앙 출구로 굴러갈 수 있게 한다.
const nightPotEntities = (potOfGreedStage.entities ?? [])
  .filter(({ shape, position }) =>
    shape.type === 'polyline' ? shape.points.every(([, y]) => y >= 61.5) : position.y >= 55
  )
  .map((entity): MapEntity => {
    const { shape, position } = entity;
    const shifted = {
      ...entity,
      position: { x: position.x + potOffsetX, y: position.y + potOffsetY },
    };
    // 입구 다이아몬드를 줄여 양옆으로 내려가는 통로를 같은 폭으로 넓힌다.
    if (entity.type === 'static' && shape.type === 'box' && position.y === 55) {
      return {
        ...shifted,
        shape: {
          ...shape,
          width: 2.2,
          height: 2.2,
          color: '#bfefff',
          fillColor: '#fff',
          bloomColor: '#52b7e555',
          decal: {
            source: new URL('../../assets/images/kfcc-official-mark.jpg', import.meta.url).toString(),
            width: 3.6,
          },
        },
      };
    }
    if (shape.type !== 'polyline') return shifted;

    const points = shape.points.map(([x, y]): [number, number] => {
      const distance = Math.abs(x - 13);
      if (y === 87 && distance === 4) return [x, 87.45];
      if (distance > 2 || y < 77.4) return [x, y];

      const exitX = x + Math.sign(x - 13) * potExitWidening;
      if (y === 85.8) return [exitX, 88.6];
      if (y === 86.4) return [exitX, 88.1];
      return [exitX, y];
    });
    return { ...shifted, shape: { ...shape, points } };
  });

// 바닥 턱에 멈춘 구슬에 닿는 두 줄만 남긴다.
const nightPotExitPaddles: MapEntity[] = [
  { x: 10.37, y: 87.75, halfWidth: 0.92, speed: 23.92 * 0.83 },
  { x: 10.17, y: 85.65, halfWidth: 0.84, speed: 20.93 * 0.95 },
].flatMap(({ x, y, halfWidth, speed }, index) =>
  [false, true].map((right): MapEntity => ({
    type: 'kinematic',
    position: { x: (right ? 26 - x : x) + potOffsetX, y: y + potOffsetY },
    shape: {
      type: 'box',
      width: halfWidth,
      height: 0.1,
      rotation: (right ? -1 : 1) * (index % 3) * 0.42,
      color: '#00e5f0',
    },
    props: { density: 1, angularVelocity: right ? speed : -speed, restitution: 0.05 },
  }))
);

// 회전 막대기에 눌려 얇은 항아리 바닥을 통과하는 구슬이 없도록 바닥 바로 밑을 보강한다.
const nightPotFloorBacking = [false, true].flatMap((right) => {
  const edge = [[8, 87], [9, 87.45], [10.4, 88.1], [potExitLeft, 88.6]];
  return edge.slice(1).map(([endX, endY], index): MapEntity => {
    const [startX, startY] = edge[index];
    const dx = endX - startX;
    const dy = endY - startY;
    const x = (startX + endX) / 2;
    const rotation = Math.atan2(dy, right ? -dx : dx);
    return {
      type: 'static',
      position: { x: (right ? 26 - x : x) + potOffsetX, y: (startY + endY) / 2 + potOffsetY + 0.38 },
      shape: { type: 'box', width: Math.hypot(dx, dy) / 2 + 0.05, height: 0.34, rotation, color: 'transparent' },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    };
  });
});

const nightPotEntrances: MapEntity[] = [
  { wallX: 3, potX: 6 },
  { wallX: 20, potX: 20 },
].map(({ wallX, potX }) => ({
  type: 'static',
  position: { x: 0, y: 0 },
  props: { density: 1, angularVelocity: 0, restitution: 0 },
  shape: {
    type: 'polyline',
    rotation: 0,
    color: '#818fb4',
    points: [
      [wallX, nightFunnelY],
      [potX + potOffsetX, 61.5 + potOffsetY],
    ],
  },
}));

// 양쪽에서 번갈아 튀어나온 경사로가 항아리 직행 낙하를 막는다.
const nightPotBaffles: MapEntity[] = [
  [[3, nightFunnelY + 1.5], [14.7, nightFunnelY + 5]],
  [[20, nightFunnelY + 7.4], [8.8, nightFunnelY + 11.3]],
].map((points): MapEntity => ({
  type: 'static',
  position: { x: 0, y: 0 },
  shape: { type: 'polyline', rotation: 0, points: points as [number, number][], color: '#a6b8e8' },
  props: { density: 1, angularVelocity: 0, restitution: 0 },
}));

const nightPotBlueLines: MapEntity[] = [
  [[12.8, 92], [14.4, 90]],
  [[13.2, 90], [11.6, 88]],
].map((points): MapEntity => ({
  type: 'static',
  position: { x: potOffsetX, y: potOffsetY },
  shape: { type: 'polyline', rotation: 0, points: points as [number, number][], color: '#5268ff', bloomColor: '#5268ff' },
  props: { density: 1, angularVelocity: 0, restitution: 0.12 },
}));

// 기존 사선의 안쪽 끝을 위쪽 바깥으로 연장하고 중앙 틈은 열어 둔다.
const nightPotRoofSides: MapEntity[] = ([
  [[9.75, 64.55], [11.52, 67.05]],
  [[9.65, 69], [11.52, 67.05]],
  [[14.48, 67.05], [16.25, 64.55]],
  [[14.48, 67.05], [16.35, 69]],
] as [number, number][][]).map((points) => ({
  type: 'static',
  position: { x: potOffsetX, y: potOffsetY },
  shape: {
    type: 'polyline',
    rotation: 0,
    points,
    // 위에서 내려오는 구슬은 막고 양쪽 날개가 들어 올린 구슬은 통과시킨다.
    oneSided: true,
    color: '#a6b8e8',
  },
  props: { density: 1, angularVelocity: 0, restitution: 0 },
}));

const wheelOfFortuneStage: StageDef = {
  title: 'Wheel of fortune',
  goalY: 111,
  zoomY: 106.75,
  adBoards: [{ x: 15.92, y: 104.3, w: 5, h: 1.25 }],
  entities: [
    // polyline
    {
      position: { x: 0, y: 0 },
      shape: {
        type: 'polyline',
        points: [
          [16.5, -300],
          [9.25, -300],
          [9.25, 8.5],
          [2, 19.25],
          [2, 26],
          [9.75, 30],
          [9.75, 33.5],
          [1.25, 41],
          [1.25, 53.75],
          [8.25, 58.75],
          [8.25, 63],
          [9.25, 64],
          [8.25, 65],
          [8.25, 99.25],
          [15.1, 106.75],
          [15.1, 111.75],
        ],
        rotation: 0,
      },
      type: 'static',
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [16.5, -300],
          [16.5, 9.25],
          [9.5, 20],
          [9.5, 22.5],
          [17.5, 26],
          [17.5, 33.5],
          [24, 38.5],
          [19, 45.5],
          [19, 55.5],
          [24, 59.25],
          [24, 63],
          [23, 64],
          [24, 65],
          [24, 100.5],
          [16, 106.75],
          [16, 111.75],
        ],
      },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [12.75, 37.5],
          [7, 43.5],
          [7, 49.75],
          [12.75, 53.75],
          [12.75, 37.5],
        ],
      },
    },
    {
      type: 'static',
      position: { x: 0, y: 0 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
      shape: {
        type: 'polyline',
        rotation: 0,
        points: [
          [14.75, 37.5],
          [14.75, 43],
          [17.5, 40.25],
          [14.75, 37.5],
        ],
      },
    },
    // boxes
    {
      position: { x: 15.5, y: 30.0 },
      shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45 },
      type: 'static',
      props: { density: 1, angularVelocity: 0, restitution: 1 },
    },
    {
      position: { x: 15.5, y: 32 },
      type: 'static',
      shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 15.5, y: 28 },
      type: 'static',
      shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 12.5, y: 30 },
      type: 'static',
      shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 12.5, y: 32 },
      type: 'static',
      shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 12.5, y: 28 },
      type: 'static',
      shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 9.4, y: 66.6 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: 45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 11.3, y: 66.6 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: 45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 13.2, y: 66.6 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: 45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 15.1, y: 66.6 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: 45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 17, y: 66.6 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: 45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 18.9, y: 66.6 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: 45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 20.699999999999996, y: 66.6 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: 45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 22.7, y: 66.6 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: 45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 9.4, y: 69.1 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 11.3, y: 69.1 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 13.2, y: 69.1 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 15.1, y: 69.1 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 17, y: 69.1 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 18.9, y: 69.1 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 20.699999999999996, y: 69.1 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 22.7, y: 69.1 },
      type: 'static',
      shape: { type: 'box', width: 0.6, height: 0.1, rotation: -45 },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 9.5, y: 92 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 12.75, y: 92 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 16, y: 92 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 19.25, y: 92 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 22.5, y: 92 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 11, y: 95 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 14.25, y: 95 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 17.5, y: 95 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 20.75, y: 95 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 9.5, y: 98 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 12.75, y: 98 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 16, y: 98 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 19.25, y: 98 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },
    {
      position: { x: 22.5, y: 98 },
      type: 'static',
      shape: {
        type: 'box',
        width: 0.25,
        height: 0.25,
        rotation: 0.7853981633974483,
      },
      props: { density: 1, angularVelocity: 0, restitution: 0 },
    },

    // wheels
    {
      position: { x: 8, y: 75 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 3.5, restitution: 0 },
    },
    {
      position: { x: 12, y: 75 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -3.5, restitution: 0 },
    },
    {
      position: { x: 16, y: 75 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 3.5, restitution: 0 },
    },
    {
      position: { x: 20, y: 75 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -3.5, restitution: 0 },
    },
    {
      position: { x: 24, y: 75 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: 3.5, restitution: 0 },
    },
    {
      position: { x: 14, y: 106.75 },
      type: 'kinematic',
      shape: { type: 'box', width: 2, height: 0.1, rotation: 0 },
      props: { density: 1, angularVelocity: -1.2, restitution: 0 },
    },
  ],
};

const wheelEntryY = 88;
const potExitY = potOffsetY + 91.8;
const wheelOffsetY = potExitY + 12 - wheelEntryY;
const wheelOffsetX = -4.625;
const wheelGridExtension = 8.8;
const wheelFinishOffsetY = wheelOffsetY + wheelGridExtension;
const wheelExitLeft = 14.8;
const wheelExitRight = 17.15;
const nightGatherGate = { y: potExitY - 8.4, halfHeight: 0.1 };
const nightPotSideBarriers: MapEntity[] = ([
  [[7.75, 74.22], [potExitLeft, 78.6]],
  [[potExitRight, 78.6], [18.25, 74.22]],
] as [number, number][][]).map((points) => ({
  type: 'static',
  position: { x: potOffsetX, y: potOffsetY },
  // 위에서 내려오는 구슬은 가운데로 유도하고 아래쪽 구슬은 올라올 수 있게 한다.
  shape: { type: 'polyline', rotation: 0, points, oneSided: true, color: '#ff3d4d', bloomColor: '#ff304c' },
  props: { density: 1, angularVelocity: 0, restitution: 0 },
}));

// 항아리 출구에서 수레바퀴의 마지막 핀 구간으로 양쪽 벽을 벌린다.
const nightWheelWalls = (wheelOfFortuneStage.entities ?? []).slice(0, 2).flatMap((entity, side): MapEntity[] => {
  if (entity.shape.type !== 'polyline') return [];
  const lowerWall = entity.shape.points.filter(([, y]) => y >= wheelEntryY);
  const entryX = lowerWall[0][0];
  const exitX = side === 0 ? wheelExitLeft : wheelExitRight;
  return [
    {
      ...entity,
      position: { x: wheelOffsetX, y: wheelOffsetY },
      shape: {
        ...entity.shape,
        points: [
          [(side === 0 ? potExitLeft : potExitRight) + potOffsetX - wheelOffsetX, potExitY - wheelOffsetY],
          [entryX, wheelEntryY],
          ...lowerWall.map(([x, y]): [number, number] => [y >= 106.75 ? exitX : x, y + wheelGridExtension]),
        ],
      },
    },
  ];
});

const nightPotOuterRails = nightPotEntities.filter(({ shape }) =>
  shape.type === 'polyline' && shape.points[0][1] === 88.6 && shape.points[shape.points.length - 1][1] === 61.5
);
const [nightFinishLeft, nightFinishRight] = nightWheelWalls.map(({ shape, position }, side): [number, number][] => {
  if (shape.type !== 'polyline') return [];
  const points: [number, number][] = shape.points.map(([x, y]) => [x + position.x, y + position.y]);
  const pot = nightPotOuterRails[side];
  if (pot?.shape.type !== 'polyline') return points;
  return [
    [side === 0 ? nightStart.left : nightStart.right, nightFunnelY],
    ...[...pot.shape.points].reverse().map(([x, y]): [number, number] => [x + pot.position.x, y + pot.position.y]),
    ...points,
  ];
});

const nightKickbackPaddle: MapEntity = {
  type: 'kinematic',
  position: { x: 14.5 + wheelOffsetX, y: 110.9 + wheelOffsetY },
  shape: { type: 'box', width: 2.6, height: 0.14, rotation: Math.PI / 5, color: '#ffd083' },
  // 시계 방향으로 돌면 왼쪽 팔에 닿은 구슬이 위로 튕긴다.
  props: { density: 1, angularVelocity: 7.8, restitution: 0.42 },
};

const nightFinishRampLines: { from: [number, number]; to: [number, number] }[] = [
  { from: [8.15, 91.8], to: [18.55, 95.3] },
  { from: [24.1, 100.1], to: [13.7, 103.6] },
];

const nightFinishRamps: MapEntity[] = nightFinishRampLines.map(({ from, to }) => ({
    type: 'static',
    position: { x: wheelOffsetX, y: wheelOffsetY },
    shape: {
      type: 'polyline',
      rotation: 0,
      color: '#b4eaf2a8',
      bloomColor: 'transparent',
      points: [from, to],
    },
    props: { density: 1, angularVelocity: 0, restitution: 0 },
  }));

// 폭탄은 경사로 사이에 교차 배치하고, 벽이 좁아지는 끝에서는 바깥 열을 접는다.
const nightFinishBombRows: [y: number, xs: number[]][] = [
  [89.55, [11, 16.15, 21.25]],
  [91.55, [12.8, 15.1, 17.4, 19.7, 22]],
  [93.55, [9.35, 11.65, 18.55, 20.85, 23.15]],
  [95.55, [10.5, 12.8, 15.1, 17.4, 19.7, 22]],
  [97.55, [16.25, 20.85]],
  [99.55, [10.5, 15.1, 22]],
  [101.55, [9.35, 11.65, 13.95, 16.25, 23.15]],
  [103.55, [10.5, 12.8, 17.4, 19.7, 22]],
  [105.55, [11.65, 16.25, 20.85]],
  [107.55, [10.5, 22]],
  [109.55, [11.65, 15.1, 18.55, 21.5]],
  [111.55, [13.4, 18.2]],
];

function nightSplashBomb(x: number, y: number, radius: number, impulse: number): MapEntity {
  return {
    type: 'static',
    position: { x, y },
    shape: { type: 'circle', radius: 0.45, color: '#ffce76', bloomColor: '#ff7647' },
    props: { density: 1, angularVelocity: 0, restitution: 0.35, life: 1, burst: { radius, impulse } },
  };
}

const nightCourseBombs = [
  [7.1, 21], [12.1, 21], [16.7, 21],
  [8.5, 41], [14.6, 41], [17.5, 41],
  [7.1, 58], [12.1, 58], [16.7, 58],
  [9, 81], [14.6, 81], [17.5, 81],
  [7.6, 105], [12.1, 105], [15.2, 105],
  [9, 126], [14.1, 126], [17.5, 124],
  [8.1, 145], [12.1, 146],
  [9, 168], [14.6, 168], [17.5, 168],
  [8, 212], [14.6, 212], [17.5, 212],
  [7.1, 234], [12.1, 234], [16.7, 234],
].map(([x, y]) => nightSplashBomb(x, y, 3.7, 1.65));

const nightFinalCrossX = 10.1 + wheelOffsetX;
const nightFinalCrossY = 94 + wheelFinishOffsetY;

const nightWheelObstacles: MapEntity[] = [
  ...nightFinishRamps,
  ...nightFinishBombRows.flatMap(([y, xs]) =>
    xs.map((x) => nightSplashBomb(x + wheelOffsetX, y + wheelOffsetY, 4.8, 2.4))
  ),
  ...(wheelOfFortuneStage.entities ?? [])
    .filter(({ type, position }) => type === 'kinematic' && position.y >= wheelEntryY)
    .map((entity) => ({
      ...entity,
      position: { x: entity.position.x + wheelOffsetX, y: entity.position.y + wheelFinishOffsetY },
    })),
  // 마지막 다이아몬드 대신 같은 자리에서 함께 회전하는 십자 막대를 둔다.
  ...[0, Math.PI / 2].map((rotation): MapEntity => ({
    type: 'kinematic',
    position: { x: nightFinalCrossX, y: nightFinalCrossY },
    shape: { type: 'box', width: 3.0, height: 0.14, rotation, color: '#b3ccff' },
    props: { density: 1, angularVelocity: 2.8, restitution: 0.3 },
  })),
];

const nightFinishPaddle: MapEntity = {
  type: 'kinematic',
  // 한쪽 벽 가까이에서 돌려 가장 길게 뻗어도 반대쪽 통로가 남게 한다.
  position: { x: wheelExitRight - 0.1 + wheelOffsetX, y: 108.55 + wheelFinishOffsetY },
  shape: { type: 'box', width: 1.52, height: 0.1, rotation: Math.PI / 6 },
  props: { density: 1, angularVelocity: 1.5, restitution: 0 },
};

export const stages: StageDef[] = [
  wheelOfFortuneStage,
  {
    title: 'BubblePop',
    goalY: 83,
    zoomY: 78,
    adBoards: [
      { y: 80.5, x: 10 },
      { y: 80.5, x: 15.05 },
    ],
    entities: [
      {
        type: 'static',
        position: { x: 10.375, y: -108.5 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [6.125, -191.5],
            [-1.125, -191.5],
            [-1.125, 108.5],
            [-1.125, 151.5],
            [-6.125, 158.5],
            [-1.125, 161.5],
            [-1.125, 179.5],
            [-0.9128679656440362, 179.7498817789222],
            [-1.125, 179.9997635578444],
            [-1.125, 183.5],
            [1.625, 188.5],
            [1.625, 191.5],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 16.25, y: -108.5 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [0.25, -191.5],
            [0.25, 158.5],
            [3.25, 162.5],
            [2.25, 164.5],
            [3.25, 166.5],
            [0.25, 169.5],
            [0.25, 179.5],
            [0.03786796564403616, 179.75925677892224],
            [0.25, 179.9997635578444],
            [0.25, 183.5],
            [-3.25, 188.5],
            [-3.25, 191.5],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 16.5, y: 55.75 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [0, -3.25],
            [1, -1.75],
            [0, 0.25],
            [1, 2.25],
            [0, 3.25],
            [-1, 0.25],
            [0, -3.25],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 10.375, y: 48.25 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [-1.125, -2.75],
            [-4.125, 1.25],
            [-1.125, 2.75],
            [4.125, 2.25],
            [-1.125, -2.75],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 10.15625, y: 26.75 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [-0.90625, -0.75],
            [0.90625, 0.75],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 15.59375, y: 26.75 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [0.90625, -0.75],
            [-0.90625, 0.75],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 12.875, y: 29.25 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [-1.8125, 0.75],
            [0, -0.75],
            [1.8125, 0.75],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 10.15625, y: 31.75 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [-0.90625, -0.75],
            [0.90625, 0.75],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 15.59375, y: 31.75 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [0.90625, -0.75],
            [-0.90625, 0.75],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 12.875, y: 34.25 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: {
          type: 'polyline',
          rotation: 0,
          points: [
            [-1.8125, 0.75],
            [0, -0.75],
            [1.8125, 0.75],
          ],
        },
      },
      {
        type: 'static',
        position: { x: 9.25, y: 18 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 11.25, y: 18 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 13.25, y: 18 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 15.25, y: 18 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 10.5, y: 19 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 12.5, y: 19 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 14.5, y: 19 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 16.5, y: 19 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 9.25, y: 20 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 11.25, y: 20 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 13.25, y: 20 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 15.25, y: 20 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 10.5, y: 21 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 12.5, y: 21 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 14.5, y: 21 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 16.5, y: 21 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 9.25, y: 22 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 11.25, y: 22 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 13.25, y: 22 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 15.25, y: 22 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 10.5, y: 23 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 12.5, y: 23 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 14.5, y: 23 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 16.5, y: 23 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 0.15, height: 0.15 },
      },
      {
        type: 'static',
        position: { x: 9.400000000000002, y: 39 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 3, height: 3 },
      },
      {
        type: 'static',
        position: { x: 16.5, y: 43 },
        props: { angularVelocity: 0, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0.7853981633974483, width: 3, height: 3 },
      },
      {
        type: 'kinematic',
        position: { x: 10.7, y: 10 },
        props: { angularVelocity: 10, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0, width: 0.5, height: 0.1 },
      },
      {
        type: 'kinematic',
        position: { x: 14.7, y: 10 },
        props: { angularVelocity: -10, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0, width: 0.5, height: 0.1 },
      },
      {
        type: 'kinematic',
        position: { x: 12.7, y: 10 },
        props: { angularVelocity: 10, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0, width: 0.5, height: 0.1 },
      },
      {
        type: 'kinematic',
        position: { x: 10.7, y: 14 },
        props: { angularVelocity: -3, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0, width: 2, height: 0.1 },
      },
      {
        type: 'kinematic',
        position: { x: 14.7, y: 14 },
        props: { angularVelocity: 3, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0, width: 2, height: 0.1 },
      },
      {
        type: 'kinematic',
        position: { x: 11.2, y: 44 },
        props: { angularVelocity: -5, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0, width: 0.5, height: 0.1 },
      },
      {
        type: 'kinematic',
        position: { x: 10.3, y: 75 },
        props: { angularVelocity: 8, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0, width: 1, height: 0.1 },
      },
      {
        type: 'kinematic',
        position: { x: 15.462132034355964, y: 75 },
        props: { angularVelocity: -8, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0, width: 1, height: 0.1 },
      },
      {
        type: 'static',
        position: { x: 11, y: 65 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.5 },
      },
      {
        type: 'static',
        position: { x: 13, y: 65 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.5 },
      },
      {
        type: 'static',
        position: { x: 15, y: 65 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.5 },
      },
      {
        type: 'static',
        position: { x: 12, y: 67.5 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.5 },
      },
      {
        type: 'static',
        position: { x: 14, y: 67.5 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.5 },
      },
      {
        type: 'static',
        position: { x: 13, y: 69.77058813837772 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.8 },
      },
      {
        type: 'static',
        position: { x: 10.7, y: 77.5 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.8 },
      },
      {
        type: 'static',
        position: { x: 14.7, y: 77.5 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.8 },
      },
      {
        type: 'static',
        position: { x: 12.625, y: 80 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 1.5 },
      },
      {
        type: 'static',
        position: { x: 12.625, y: 80 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 1.2 },
      },
      {
        type: 'kinematic',
        position: { x: 12.625, y: 56.00000000000001 },
        props: { angularVelocity: -8, density: 1, restitution: 0 },
        shape: { type: 'box', rotation: 0, width: 1, height: 0.1 },
      },
      {
        type: 'static',
        position: { x: 9.947604593262161, y: 62.59581680393866 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.5 },
      },
      {
        type: 'static',
        position: { x: 11.947604593262161, y: 62.59581680393866 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.5 },
      },
      {
        type: 'static',
        position: { x: 13.947604593262161, y: 62.59581680393866 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.5 },
      },
      {
        type: 'static',
        position: { x: 15.828283102570442, y: 62.59581680393866 },
        props: { angularVelocity: 0, density: 1, restitution: 1.5, life: 1 },
        shape: { type: 'circle', radius: 0.5 },
      },
    ],
  },
  potOfGreedStage,
  {
    title: nightStageTitle,
    singleRowStart: nightStart,
    timedGate: {
      triggerY: nightGatherGate.y - nightGatherGate.halfHeight,
      seconds: 10,
      wallClock: true,
      followUp: { seconds: 10, barriers: nightPotSideBarriers },
    },
    cameraFollowCrowd: true,
    finishCorridor: { left: nightFinishLeft, right: nightFinishRight, retryStartY: wheelOffsetY + wheelEntryY },
    courseArtwork: [
      {
        source: new URL('../../assets/images/night-finish-cheer-25.png', import.meta.url).toString(),
        opacity: 1,
        anchor: 'start',
        placements: [{ x: (nightStart.left + nightStart.right) / 2, y: -4.5, size: 13.5 }],
      },
      {
        source: new URL('../../assets/images/night-finish-winners.png', import.meta.url).toString(),
        opacity: 1,
        placements: [{ x: wheelExitRight + wheelOffsetX + 7.45, y: nightFinishPaddle.position.y, size: 13.5 }],
      },
    ],
    randomMascots: {
      source: new URL('../../assets/images/mg-digital-friends-sprites.png', import.meta.url).toString(),
      grid: { columns: 2, rows: 2 },
      opacity: 0.39,
      backgroundSources: [
        {
          source: new URL('../../assets/images/night-mg-blue-trio-cutouts.png', import.meta.url).toString(),
          grid: { columns: 3, rows: 1 },
        },
        {
          source: new URL('../../assets/images/night-mg-cat-cutout.png', import.meta.url).toString(),
        },
        {
          source: new URL('../../assets/images/night-mg-bluebird-cutouts.png', import.meta.url).toString(),
          grid: { columns: 2, rows: 2 },
        },
      ],
      placements: [
        { x: 11.5, y: 10, size: 17 },
        { x: 7, y: 36, size: 20 },
        { x: 16, y: 68, size: 21 },
        { x: 6.5, y: 103, size: 19 },
        { x: 16.5, y: 137, size: 20 },
        { x: 7, y: 167, size: 21 },
        { x: 16.5, y: 198, size: 19 },
        { x: 7, y: 231, size: 21 },
        { x: 15, y: 258, size: 19 },
        { x: 7.5, y: 288, size: 18 },
        { x: 7, y: 307, size: 17 },
        { x: 15.2, y: 324, size: 21 },
      ],
    },
    goalY: wheelOfFortuneStage.goalY + wheelFinishOffsetY,
    zoomY: wheelOfFortuneStage.zoomY + wheelFinishOffsetY,
    cameraZones: [
      ...(potOfGreedStage.cameraZones ?? []).map((zone) => ({
        ...zone,
        x: zone.x + potOffsetX,
        y: zone.y + potOffsetY,
      })),
      { x: 11.5, y: 103 + wheelOffsetY, w: 20, h: 35 },
    ],
    zoomZones: [
      ...(potOfGreedStage.zoomZones ?? []).map((zone) => ({
        ...zone,
        x: zone.x + potOffsetX,
        y: zone.y + potOffsetY,
      })),
      { x: (wheelExitLeft + wheelExitRight) / 2 + wheelOffsetX, y: wheelOfFortuneStage.zoomY + wheelFinishOffsetY, w: 8, h: 10 },
    ],
    adBoards: [
      { x: 11.5, y: 12, w: 16, h: 4 },
      { x: 11.5, y: 155, w: 16, h: 4 },
    ],
    entities: [
      {
        position: { x: nightStart.left - 1, y: (nightFunnelY + nightStart.mergeY) / 2 },
        shape: {
          type: 'box',
          width: 1,
          height: (nightFunnelY - nightStart.mergeY) / 2,
          rotation: 0,
          color: '#222',
          bloomColor: '#777',
        },
        type: 'static',
        props: { density: 500, angularVelocity: 0, restitution: 0 },
      },
      {
        type: 'static',
        position: { x: nightStart.right + 1, y: (nightFunnelY + nightStart.mergeY) / 2 },
        props: { density: 500, angularVelocity: 0, restitution: 0 },
        shape: {
          type: 'box',
          rotation: 0,
          width: 1,
          height: (nightFunnelY - nightStart.mergeY) / 2,
          color: '#222',
          bloomColor: '#777',
        },
      },
      {
        position: { x: 4.0, y: 25.0 },
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        type: 'static',
        props: { density: 1, angularVelocity: 0, restitution: 1 },
      },
      {
        position: { x: 4.0, y: 30.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 4.0, y: 35.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 4.0, y: 40.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 9.0, y: 25.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 9.0, y: 30.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 9.0, y: 35.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 9.0, y: 40.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 14.0, y: 25.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 14.0, y: 30.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 14.0, y: 35.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 14.0, y: 40.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 19.0, y: 25.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 19.0, y: 30.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 19.0, y: 35.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },
      {
        position: { x: 19.0, y: 40.0 },
        type: 'static',
        shape: { type: 'box', width: 0.2, height: 0.2, rotation: -45, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0 },
      },

      {
        position: { x: 6.5, y: 27.5 },
        type: 'kinematic',
        shape: { type: 'box', width: 2, height: 0.1, rotation: 0, color: '#9bec00' },
        props: { density: 1, angularVelocity: 2.0, restitution: 0 },
      },
      {
        position: { x: 6.5, y: 37.5 },
        type: 'kinematic',
        shape: { type: 'box', width: 2, height: 0.1, rotation: 0, color: '#ff6868' },
        props: { density: 1, angularVelocity: 2.0, restitution: 0 },
      },
      {
        position: { x: 11.5, y: 32.5 },
        type: 'kinematic',
        shape: { type: 'box', width: 2, height: 0.1, rotation: 0, color: '#80b3ff' },
        props: { density: 2, angularVelocity: 4.0, restitution: 0 },
      },
      {
        position: { x: 16.5, y: 27.5 },
        type: 'kinematic',
        shape: { type: 'box', width: 2, height: 0.1, rotation: 0, color: '#ff6868' },
        props: { density: 1, angularVelocity: -2.0, restitution: 0 },
      },
      {
        position: { x: 16.5, y: 37.5 },
        type: 'kinematic',
        shape: { type: 'box', width: 2, height: 0.1, rotation: 0, color: '#9bec00' },
        props: { density: 1, angularVelocity: -2.0, restitution: 0 },
      },

      {
        position: { x: 10.0, y: 26.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 11.5, y: 26.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 13.0, y: 26.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 10.0, y: 27.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 11.5, y: 27.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 13.0, y: 27.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 10.0, y: 29.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 11.5, y: 29.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 13.0, y: 29.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 5.0, y: 31.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 6.5, y: 31.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 8.0, y: 31.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 5.0, y: 32.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 6.5, y: 32.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 8.0, y: 32.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 5.0, y: 34.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 6.5, y: 34.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 8.0, y: 34.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 15.0, y: 31.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 16.5, y: 31.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 18.0, y: 31.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 15.0, y: 32.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 16.5, y: 32.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 18.0, y: 32.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 15.0, y: 34.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 16.5, y: 34.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 18.0, y: 34.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 10.0, y: 36.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 11.5, y: 36.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 13.0, y: 36.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 10.0, y: 37.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 11.5, y: 37.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 13.0, y: 37.5 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 10.0, y: 39.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 11.5, y: 39.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 13.0, y: 39.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 11.5, y: 50.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 6.5, height: 0.1, rotation: 0, color: '#5c5470' },
        props: { density: 1, angularVelocity: -2.0, restitution: 0 },
      },

      {
        position: { x: 3.5, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 5.0, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 6.5, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 8.0, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 9.5, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 11.0, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 12.5, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 14.0, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 15.5, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 17.0, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 18.5, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 20.0, y: 60.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 3.0, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 4.5, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 6.0, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 7.5, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 9.0, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 10.5, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 12.0, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 13.5, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 15.0, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 16.5, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 18.0, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 19.5, y: 63.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe227' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 3.5, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 5.0, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 6.5, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 8.0, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 9.5, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 11.0, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 12.5, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 14.0, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 15.5, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 17.0, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 18.5, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 20.0, y: 66.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#fff4b7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 4.5, y: 75.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 4.0, height: 0.1, rotation: 0, color: '#ff577f' },
        props: { density: 1, angularVelocity: -4.0, restitution: 0 },
      },
      {
        position: { x: 18.5, y: 75.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 4.0, height: 0.1, rotation: 0, color: '#ff577f' },
        props: { density: 1, angularVelocity: 4.0, restitution: 0 },
      },

      {
        position: { x: 3.8, y: 90.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.0, restitution: 0 },
      },
      {
        position: { x: 19.2, y: 90.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.0, restitution: 0 },
      },
      {
        position: { x: 5.8, y: 92.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.2, restitution: 0 },
      },
      {
        position: { x: 17.2, y: 92.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.2, restitution: 0 },
      },
      {
        position: { x: 7.8, y: 94.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.4, restitution: 0 },
      },
      {
        position: { x: 15.2, y: 94.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.4, restitution: 0 },
      },
      {
        position: { x: 9.8, y: 96.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.6, restitution: 0 },
      },
      {
        position: { x: 13.2, y: 96.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.6, restitution: 0 },
      },

      {
        position: { x: 3.8, y: 94.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.2, restitution: 0 },
      },
      {
        position: { x: 19.2, y: 94.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.2, restitution: 0 },
      },
      {
        position: { x: 5.8, y: 96.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.4, restitution: 0 },
      },
      {
        position: { x: 17.2, y: 96.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.4, restitution: 0 },
      },
      {
        position: { x: 7.8, y: 98.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.6, restitution: 0 },
      },
      {
        position: { x: 15.2, y: 98.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.6, restitution: 0 },
      },
      {
        position: { x: 9.8, y: 100.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.8, restitution: 0 },
      },
      {
        position: { x: 13.2, y: 100.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.8, restitution: 0 },
      },

      {
        position: { x: 10.0, y: 90.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe3fe' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 12.0, y: 90.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe3fe' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 8.0, y: 92.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe3fe' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 14.0, y: 92.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe3fe' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 6.0, y: 94.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe3fe' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 16.0, y: 94.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe3fe' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 4.0, y: 96.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe3fe' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 18.0, y: 96.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ffe3fe' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 10.0, y: 94.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ff94cc' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 12.0, y: 94.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ff94cc' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 8.0, y: 96.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ff94cc' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 14.0, y: 96.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ff94cc' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 6.0, y: 98.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ff94cc' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 16.0, y: 98.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ff94cc' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 4.0, y: 100.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ff94cc' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 18.0, y: 100.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#ff94cc' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 4.5, y: 100.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 5.0, height: 0.1, rotation: 0, color: '#5c8374' },
        props: { density: 1, angularVelocity: -2.5, restitution: 0 },
      },
      {
        position: { x: 18.5, y: 100.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 5.0, height: 0.1, rotation: 0, color: '#5c8374' },
        props: { density: 1, angularVelocity: 2.5, restitution: 0 },
      },

      {
        position: { x: 3.8, y: 104.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.4, restitution: 0 },
      },
      {
        position: { x: 19.2, y: 104.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.4, restitution: 0 },
      },
      {
        position: { x: 5.8, y: 106.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.6, restitution: 0 },
      },
      {
        position: { x: 17.2, y: 106.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.6, restitution: 0 },
      },
      {
        position: { x: 7.8, y: 108.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.8, restitution: 0 },
      },
      {
        position: { x: 15.2, y: 108.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 1.8, restitution: 0 },
      },
      {
        position: { x: 9.8, y: 110.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 2.0, restitution: 0 },
      },
      {
        position: { x: 13.2, y: 110.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#c7ffd8' },
        props: { density: 1, angularVelocity: 2.0, restitution: 0 },
      },

      {
        position: { x: 3.8, y: 108.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.6, restitution: 0 },
      },
      {
        position: { x: 19.2, y: 108.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.6, restitution: 0 },
      },
      {
        position: { x: 5.8, y: 110.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.8, restitution: 0 },
      },
      {
        position: { x: 17.2, y: 110.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 1.8, restitution: 0 },
      },
      {
        position: { x: 7.8, y: 112.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 2.0, restitution: 0 },
      },
      {
        position: { x: 15.2, y: 112.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 2.0, restitution: 0 },
      },
      {
        position: { x: 9.8, y: 114.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 2.2, restitution: 0 },
      },
      {
        position: { x: 13.2, y: 114.0 },
        type: 'static',
        shape: { type: 'box', width: 0.1, height: 0.1, rotation: -90, color: '#98ded9' },
        props: { density: 1, angularVelocity: 2.2, restitution: 0 },
      },

      {
        position: { x: 3.5, y: 105.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 19.5, y: 105.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 3.5, y: 107.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 19.5, y: 107.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 5.5, y: 107.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 17.5, y: 107.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 3.5, y: 109.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 19.5, y: 109.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 5.5, y: 109.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 17.5, y: 109.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 7.5, y: 109.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 15.5, y: 109.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.5, color: '#edeef7' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 5.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.4, color: '#e6176d' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 5 },
      },
      {
        position: { x: 17.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.4, color: '#e6176d' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 5 },
      },
      {
        position: { x: 5.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 1.2, color: '#e64588' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 4 },
      },
      {
        position: { x: 17.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 1.2, color: '#e64588' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 4 },
      },
      {
        position: { x: 5.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 2.0, color: '#e673a3' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 3 },
      },
      {
        position: { x: 17.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 2.0, color: '#e673a3' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 3 },
      },
      {
        position: { x: 5.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 2.8, color: '#e6a1bd' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 2 },
      },
      {
        position: { x: 17.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 2.8, color: '#e6a1bd' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 2 },
      },
      {
        position: { x: 5.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 3.8, color: '#e6cfd8' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },
      {
        position: { x: 17.5, y: 115.0 },
        type: 'static',
        shape: { type: 'circle', radius: 3.8, color: '#e6cfd8' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 11.5, y: 120.0 },
        type: 'static',
        shape: { type: 'circle', radius: 0.4, color: '#e6176d' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 5 },
      },
      {
        position: { x: 11.5, y: 120.0 },
        type: 'static',
        shape: { type: 'circle', radius: 1.2, color: '#e64588' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 4 },
      },
      {
        position: { x: 11.5, y: 120.0 },
        type: 'static',
        shape: { type: 'circle', radius: 2.0, color: '#e673a3' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 3 },
      },
      {
        position: { x: 11.5, y: 120.0 },
        type: 'static',
        shape: { type: 'circle', radius: 2.8, color: '#e6a1bd' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 2 },
      },
      {
        position: { x: 11.5, y: 120.0 },
        type: 'static',
        shape: { type: 'circle', radius: 3.8, color: '#e6cfd8' },
        props: { angularVelocity: 0.0, density: 1, restitution: 1.5, life: 1 },
      },

      {
        position: { x: 4.5, y: 130.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 5.0, height: 0.1, rotation: 0, color: '#435585' },
        props: { density: 1, angularVelocity: 0.75, restitution: 0 },
      },
      {
        position: { x: 18.5, y: 130.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 5.0, height: 0.1, rotation: 0, color: '#5c8374' },
        props: { density: 1, angularVelocity: -0.96, restitution: 0 },
      },
      {
        position: { x: 4.5, y: 140.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 4.0, height: 0.1, rotation: 30, color: '#610c9f' },
        props: { density: 1, angularVelocity: 0.96, restitution: 0 },
      },
      {
        position: { x: 18.5, y: 140.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 4.0, height: 0.1, rotation: -30, color: '#872341' },
        props: { density: 1, angularVelocity: -0.96, restitution: 0 },
      },
      {
        position: { x: 4.5, y: 150.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 5.0, height: 0.1, rotation: 60, color: '#503c3c' },
        props: { density: 1, angularVelocity: 0.96, restitution: 0 },
      },
      {
        position: { x: 18.5, y: 150.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 5.0, height: 0.1, rotation: -60, color: '#5c5470' },
        props: { density: 1, angularVelocity: -0.96, restitution: 0 },
      },
      {
        position: { x: 4.5, y: 160.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 4.0, height: 0.1, rotation: 90, color: '#1a3636' },
        props: { density: 1, angularVelocity: 0.96, restitution: 0 },
      },
      {
        position: { x: 18.5, y: 160.0 },
        type: 'kinematic',
        shape: { type: 'box', width: 4.0, height: 0.1, rotation: -90, color: '#522258' },
        props: { density: 1, angularVelocity: -0.96, restitution: 0 },
      },

      ...[135, 140, 144, 147, 149, 150].flatMap((y, row) =>
        Array.from({ length: 13 }, (_, col): MapEntity => ({
          position: { x: 3.65 + col * 1.25 + (row % 2) * 0.55, y },
          type: 'static',
          shape: { type: 'circle', radius: 0.2, color: '#e6e1ae' },
          props: { angularVelocity: 0, density: 1, restitution: 0.5, life: 1 },
        }))
      ),

      {
        position: { x: 11.5, y: 168 },
        type: 'static',
        shape: { type: 'circle', radius: 0.8, color: '#e6e1ae' },
        props: { density: 1, angularVelocity: 0, restitution: 0.6 },
      },
      ...[7, 16].map((x): MapEntity => ({
        position: { x, y: 172 },
        type: 'static',
        shape: { type: 'circle', radius: 0.55, color: '#e6e1ae' },
        props: { density: 1, angularVelocity: 0, restitution: 0.55 },
      })),
      ...[
        { x: 2.6, y: 180, width: 8.1, angle: 0, speed: 3.2, color: '#ccb1b1' },
        { x: 20.4, y: 181.5, width: 8.1, angle: Math.PI / 4, speed: -3.2, color: '#b1ccb1' },
        { x: 11.5, y: 194, width: 8.1, angle: Math.PI / 6, speed: 2.2, color: '#b3ccff' },
      ].flatMap(({ x, y, width, angle, speed, color }) =>
        [angle, angle + Math.PI / 2].map((rotation): MapEntity => ({
          position: { x, y },
          type: 'kinematic',
          shape: { type: 'box', width, height: 0.13, rotation, color },
          props: { density: 1, angularVelocity: speed, restitution: 0 },
        }))
      ),
      ...[[10.8, 185.5], [5.6, 198.4], [17.4, 198.4]].map(([x, y]): MapEntity => ({
        type: 'static',
        position: { x, y },
        shape: { type: 'circle', radius: 0.72, color: '#ffb24d', bloomColor: '#ff624d' },
        props: { density: 1, angularVelocity: 0, restitution: 1.3, life: 1 },
      })),
      // 번갈아 놓인 사선과 회전 막대 사이에 여러 통로를 남긴다.
      ...[
        { y: 205, xs: [5, 8.25, 11.5, 14.75, 18] },
        { y: 219.5, xs: [6.6, 9.85, 13.15, 16.4] },
        { y: 232, xs: [5, 8.25, 11.5, 14.75, 18] },
      ].flatMap(({ y, xs }, row) =>
        xs.map((x): MapEntity => ({
          type: 'static',
          position: { x, y },
          shape: {
            type: 'box',
            width: 0.52,
            height: 0.52,
            rotation: Math.PI / 4,
            color: row % 2 === 0 ? '#79e7ef' : '#cbc4ff',
          },
          props: { density: 1, angularVelocity: 0, restitution: 0.45 },
        }))
      ),
      {
        position: { x: 7.447, y: 210.5 },
        type: 'static',
        shape: { type: 'box', width: 5.1, height: 0.12, rotation: 0.42, color: '#818fb4' },
        props: { density: 1, angularVelocity: 0, restitution: 0.15 },
      },
      // 같은 중심의 막대 두 개가 십자로 돌며 구슬의 진행 방향을 가른다.
      ...[
        { x: 7, y: 225, width: 1.9, speed: -2.8 },
        { x: 16, y: 226.5, width: 1.9, speed: 2.8 },
        { x: 6.3, y: 243, width: 1.45, speed: 3.3 },
        { x: 11.5, y: 242, width: 1.2, speed: -2.4 },
        { x: 16.7, y: 243, width: 1.45, speed: 3.3 },
      ].flatMap(({ x, y, width, speed }) =>
        [0, Math.PI / 2]
          .map((rotation): MapEntity => ({
          position: { x, y },
          type: 'kinematic',
          shape: { type: 'box', width, height: 0.11, rotation, color: '#b3ccff' },
          props: { density: 1, angularVelocity: speed, restitution: 0.25 },
          }))
      ),
      ...[5.5, 9.5, 13.5, 17.5].map((x, index): MapEntity => ({
        position: { x, y: 237 + (index % 2) * 2 },
        type: 'static',
        shape: { type: 'circle', radius: 0.45, color: '#e6e1ae' },
        props: { density: 1, angularVelocity: 0, restitution: 0.6 },
      })),
      ...nightCourseBombs,
      ...nightPotEntrances,
      ...nightPotBaffles,
      ...nightPotBlueLines,
      ...nightPotRoofSides,
      ...nightPotEntities,
      ...nightPotFloorBacking,
      ...nightPotExitPaddles,
      ...nightWheelWalls,
      ...nightWheelObstacles,
      nightKickbackPaddle,
      nightFinishPaddle,
    ],
  },
  yearEndStage,
  blueVaultStage,
  midnightTreeStage,
  mgSymbolStage,
];

export const defaultStageIndex = stages.findIndex(({ title }) => title === nightStageTitle);
