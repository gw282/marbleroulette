import type { MapEntity } from '../types/MapEntity.type';
import type { StageDef } from './maps';

const lightBlue = '#44c7f4';
const blue = '#0071bc';
const white = '#e9f8ff';
const gold = '#f7cd7a';

function rail(color: string, points: [number, number][]): MapEntity {
  return {
    type: 'static',
    position: { x: 0, y: 0 },
    shape: { type: 'polyline', points, rotation: 0, color },
    props: { density: 1, restitution: 0, angularVelocity: 0 },
  };
}

function bumper(x: number, y: number, radius: number, color: string): MapEntity {
  return {
    type: 'static',
    position: { x, y },
    shape: { type: 'circle', radius, color },
    props: { density: 1, restitution: 0.55, angularVelocity: 0 },
  };
}

function spinner(x: number, y: number, angularVelocity: number, color: string, width = 1.75, rotation = 0): MapEntity {
  return {
    type: 'kinematic',
    position: { x, y },
    shape: { type: 'box', width, height: 0.18, rotation, color },
    props: { density: 1, restitution: 0.25, angularVelocity },
  };
}

function vaultWheel(x: number, y: number, radius: number, speed: number, color: string): MapEntity[] {
  // 같은 각속도의 막대 세 개가 여섯 갈래 날개를 이룬다.
  return [0, Math.PI / 3, (2 * Math.PI) / 3].map((angle) => spinner(x, y, speed, color, radius, angle));
}

export const yearEndStage: StageDef = {
  title: 'MG새마을금고중앙회 송년회',
  goalY: 92,
  zoomY: 89,
  courseStyle: {
    background: ['#0b386a', '#04162f'],
    accent: lightBlue,
    startSign: { w: 8.6, heading: 'MG새마을금고중앙회', caption: '송년회 구슬 추첨' },
    signs: [{ x: 13, y: 92.7, w: 4.6, heading: '결승선', caption: '송년회 파이널' }],
  },
  cameraZones: [
    { x: 13, y: 21, w: 24, h: 22 },
    { x: 13, y: 54, w: 25, h: 22 },
  ],
  zoomZones: [{ x: 13, y: 89, w: 7, h: 10 }],
  entities: [
    // 출발대를 넓힌 뒤 양쪽 코스를 감싸고, 결승 직전에는 한 통로로 좁힌다.
    rail(lightBlue, [
      [8.5, -300],
      [8.5, 7],
      [2, 17],
      [2, 35],
      [5, 46],
      [2, 58],
      [3, 71],
      [11.25, 87],
      [11.25, 94],
    ]),
    rail(blue, [
      [17.5, -300],
      [17.5, 7],
      [24, 17],
      [24, 35],
      [21, 46],
      [24, 58],
      [23, 71],
      [14.75, 87],
      [14.75, 94],
    ]),
    // 느티나무 수관을 본뜬 중앙 장애물이 구슬을 양쪽으로 나눈다.
    rail(lightBlue, [
      [12.8, 13],
      [15.2, 15.7],
      [16.8, 20.1],
      [17.6, 25],
      [16.3, 30.4],
      [14.4, 34.2],
      [13.2, 39],
      [11.9, 34.2],
      [9.6, 30.4],
      [8.4, 25],
      [9.2, 20.1],
      [10.7, 15.7],
      [12.8, 13],
    ]),
    bumper(5.5, 22.5, 0.55, white),
    bumper(20.5, 22.5, 0.55, white),
    spinner(5.8, 31, 2.2, lightBlue),
    spinner(20.2, 31, -2.2, blue),
    bumper(9.5, 40, 0.55, lightBlue),
    bumper(16.5, 40, 0.55, blue),

    // 두 코스가 합류하는 구간의 회전판과 지그재그 범퍼.
    spinner(9.2, 50, -2.6, lightBlue),
    spinner(16.8, 50, 2.6, blue),
    bumper(6, 57, 0.75, lightBlue),
    bumper(13, 57, 0.85, white),
    bumper(20, 57, 0.75, blue),
    bumper(9.5, 63, 0.65, white),
    bumper(16.5, 63, 0.65, white),
    bumper(6, 69, 0.55, lightBlue),
    bumper(13, 69, 0.75, white),
    bumper(20, 69, 0.55, blue),
    spinner(13, 77, 2.8, lightBlue),
  ],
};

export const blueVaultStage: StageDef = {
  title: 'MG 블루 금고',
  goalY: 121,
  zoomY: 118,
  courseStyle: {
    background: ['#0a315a', '#030d20'],
    accent: gold,
    startSign: { w: 8.6, heading: 'MG 블루 금고', caption: 'MG새마을금고중앙회 송년회' },
    signs: [
      { x: 13, y: 48, w: 5.2, heading: '금고문', caption: '회전문 통과' },
      { x: 13, y: 121.8, w: 5, heading: '결승선', caption: '최종 합류' },
    ],
  },
  cameraZones: [
    { x: 13, y: 27, w: 27, h: 30 },
    { x: 13, y: 53, w: 27, h: 26 },
    { x: 13, y: 90, w: 27, h: 32 },
  ],
  zoomZones: [{ x: 13, y: 119.5, w: 7, h: 8 }],
  entities: [
    rail(lightBlue, [
      [8.5, -300],
      [8.5, 7],
      [0.8, 20],
      [0.8, 48],
      [3, 59],
      [1.1, 74],
      [2.5, 91],
      [6.5, 104],
      [11.35, 116],
      [11.35, 124],
    ]),
    rail(lightBlue, [
      [17.5, -300],
      [17.5, 7],
      [25.2, 20],
      [25.2, 48],
      [23, 59],
      [24.9, 74],
      [23.5, 91],
      [19.5, 104],
      [14.65, 116],
      [14.65, 124],
    ]),
    // 두 개의 분리벽으로 출발 구슬을 세 갈래로 보낸다.
    rail(blue, [
      [11.05, 12],
      [11.2, 22],
      [10, 34],
      [7, 47],
      [4.8, 35],
      [5.2, 26],
      [11.05, 12],
    ]),
    rail(blue, [
      [12.9, 12],
      [20.8, 26],
      [21.2, 35],
      [19, 47],
      [16, 34],
      [14.8, 22],
      [12.9, 12],
    ]),
    ...vaultWheel(2.65, 36, 1.23, 2.5, lightBlue),
    ...vaultWheel(23.35, 36, 1.23, -2.5, lightBlue),
    spinner(13, 30, 2.2, white),

    // 금고문 양쪽에 통과 폭을 남겨 날개가 구슬을 옆으로 쳐낼 수 있게 한다.
    bumper(7, 54, 0.78, white),
    bumper(19, 54, 0.78, white),
    ...vaultWheel(13, 55, 3.6, 1.6, gold),
    bumper(9.2, 62, 0.85, lightBlue),
    bumper(16.8, 62, 0.85, lightBlue),
    bumper(5.3, 67, 0.78, white),
    bumper(20.7, 67, 0.78, white),

    // 중앙 구조물을 돌아 나온 구슬이 양쪽 경사로에서 결승 통로로 합류한다.
    rail(gold, [
      [13, 71],
      [18.2, 86],
      [18, 92],
      [15.5, 101],
      [13, 108],
      [10.5, 101],
      [8, 92],
      [7.8, 86],
      [13, 71],
    ]),
    spinner(4.3, 82, -2.4, lightBlue),
    spinner(21.7, 82, 2.4, lightBlue),
    bumper(6.2, 97, 0.42, white),
    bumper(19.8, 97, 0.42, white),
  ],
};

const canopyGreen = '#6de0b3';

export const midnightTreeStage: StageDef = {
  title: '자정의 금고 · 느티나무',
  goalY: 113,
  zoomY: 110,
  timedGate: {
    triggerY: 78,
    seconds: 3,
    barrier: {
      type: 'static',
      position: { x: 13, y: 92 },
      shape: { type: 'box', width: 7.25, height: 0.25, rotation: 0, color: gold },
      props: { density: 1, restitution: 0.1, angularVelocity: 0 },
    },
  },
  courseStyle: {
    background: ['#102e3e', '#050d1f'],
    accent: gold,
    silhouette: {
      color: '#6de0b330',
      // 수관의 둥근 가지와 주변으로 퍼지는 뿌리를 레일 뒤에 그린다.
      path: `M 13 8
        C 9 3, 3 8, 3 15 C -2 13, -5 20, -3 27 C -8 31, -6 42, -2 44
        C -4 52, 2 59, 8 58 Q 10 61, 11.8 60
        L 11.8 82 C 11.8 89, 8 95, 3 99 Q 8 99, 13 96 Q 18 99, 23 99
        C 18 95, 14.2 89, 14.2 82 L 14.2 60 Q 16 61, 18 58
        C 24 59, 30 52, 28 44 C 32 42, 34 31, 29 27 C 31 20, 28 13, 23 15
        C 23 8, 17 3, 13 8 Z`,
    },
    startSign: { w: 8.6, heading: '자정의 금고', caption: 'MG새마을금고중앙회 · 느티나무 코스' },
    signs: [
      { x: 13, y: 73, w: 5.2, heading: '자정의 금고', caption: '문이 열리면 결승' },
      { x: 13, y: 113.8, w: 5, heading: '결승선', caption: '느티나무 뿌리' },
    ],
  },
  cameraZones: [
    { x: 13, y: 33, w: 28, h: 40 },
    { x: 13, y: 86, w: 18, h: 23 },
  ],
  zoomZones: [{ x: 13, y: 111, w: 8, h: 8 }],
  entities: [
    // 완만한 굴곡을 이어 넓은 수관과 좁은 줄기의 윤곽을 만든다.
    rail(canopyGreen, [
      [8.65, -300],
      [8.65, 6],
      [5.4, 11],
      [4.2, 17],
      [1.65, 23],
      [0.95, 32],
      [2.15, 40],
      [1.85, 46],
      [4.6, 53],
      [7.1, 59],
      [8.4, 64],
    ]),
    rail(canopyGreen, [
      [17.35, -300],
      [17.35, 6],
      [20.6, 11],
      [21.8, 17],
      [24.35, 23],
      [25.05, 32],
      [23.85, 40],
      [24.15, 46],
      [21.4, 53],
      [18.9, 59],
      [17.6, 64],
    ]),
    // 잎맥처럼 굽은 분리벽이 구슬을 세 갈래 가지로 나눈다.
    rail(lightBlue, [
      [11, 13],
      [11.45, 24],
      [10.65, 34],
      [9.1, 45],
      [10.1, 53],
      [6.7, 45],
      [5.15, 35],
      [6.1, 26],
      [8.9, 19],
      [11, 13],
    ]),
    rail(lightBlue, [
      [12.9, 13],
      [17.6, 19],
      [20.05, 26],
      [20.85, 35],
      [19.7, 45],
      [15.9, 53],
      [16.9, 45],
      [15.35, 34],
      [14.8, 24],
      [12.9, 13],
    ]),
    ...vaultWheel(3.2, 33, 1.14, 2.25, canopyGreen),
    ...vaultWheel(22.8, 33, 1.14, -2.25, canopyGreen),
    bumper(13, 44, 0.58, white),
    bumper(6.1, 50, 0.48, canopyGreen),
    bumper(19.9, 50, 0.48, canopyGreen),
    spinner(13, 57, 2.2, white),

    // 줄기 끝에서 뿌리처럼 벌어진 공간에 구슬이 모였다가 결승으로 내려간다.
    rail(gold, [
      [8.4, 64],
      [8.7, 77],
      [7.3, 86],
      [6.2, 95],
      [8.1, 101],
      [11.35, 108.5],
      [11.35, 116],
    ]),
    rail(gold, [
      [17.6, 64],
      [17.3, 77],
      [18.7, 86],
      [19.8, 95],
      [17.9, 101],
      [14.65, 108.5],
      [14.65, 116],
    ]),
    spinner(10.6, 87.8, 3.1, gold, 1.55),
    spinner(15.6, 88.1, -3.1, gold, 1.72),
  ],
};

const hellFire = '#00f2f2';
const hellBlood = '#00c9d8';
const hellMist = '#00a7b8';
const hellIce = '#48e6f4';
const hellBone = '#f4f000';
const hellWall = '#eaf4f8';

function pinRow(y: number, positions: number[], radius = 0.5): MapEntity[] {
  return positions.map((x) => bumper(x, y, radius, hellBone));
}

function dashRow(y: number, positions = [5, 8, 11, 15, 18, 21]): MapEntity[] {
  return positions.map((x, index) =>
    rail(index % 2 === 0 ? hellFire : hellIce, [
      [x - 0.18, y],
      [x + 0.18, y + 0.45],
    ])
  );
}

function crossGate(y: number, gap = 4.2, color = hellFire): MapEntity[] {
  const leftEnd = 13 - gap / 2;
  const rightStart = 13 + gap / 2;
  return [
    rail(color, [
      [3.45, y],
      [leftEnd, y],
    ]),
    rail(color, [
      [rightStart, y],
      [22.55, y],
    ]),
  ];
}

function wavePaddle(y: number, rotation: number, color: string): MapEntity {
  return {
    type: 'kinematic',
    position: { x: 13, y },
    shape: { type: 'box', width: 5.1, height: 0.32, rotation, color },
    props: { density: 1, restitution: 0.55, angularVelocity: 0 },
  };
}

export const mgSymbolStage: StageDef = {
  title: '신과함께: 저승 7지옥',
  goalY: 550,
  zoomY: 546,
  replaySpeed: { smallRace: 0.66, largeRace: 0.61 },
  movingObstacles: [
    { entity: wavePaddle(397, 0.23, hellFire), travel: 6.2, period: 2.2 },
    { entity: wavePaddle(412, -0.23, hellIce), travel: 6.2, period: 2.2, phase: Math.PI },
  ],
  courseStyle: {
    background: ['#05070b', '#000000'],
    accent: hellFire,
    hellZones: [
      { start: 8, end: 82, tint: '#ff2c1a0b' },
      { start: 82, end: 156, tint: '#c44bff0b' },
      { start: 156, end: 230, tint: '#00d9ff0a' },
      { start: 230, end: 304, tint: '#ff3e120f' },
      { start: 304, end: 378, tint: '#ff17440c' },
      { start: 378, end: 452, tint: '#ffd21b0b' },
      { start: 452, end: 526, tint: '#6feaff0d' },
    ],
    mascots: [
      {
        source: new URL('../../assets/images/mg-digital-friends-sprites.png', import.meta.url).toString(),
        grid: { columns: 2, rows: 2 },
        placements: [
          { tile: 0, x: 9.4, y: 2.75, size: 3.15 },
          { tile: 1, x: 11.8, y: 2.85, size: 2.95 },
          { tile: 2, x: 14.2, y: 2.85, size: 2.95 },
          { tile: 3, x: 16.5, y: 2.75, size: 3.15 },
          { tile: 0, x: 5.4, y: 29, size: 12 },
          { tile: 1, x: 22.2, y: 66, size: 14 },
          { tile: 2, x: 7.6, y: 159, size: 14 },
          { tile: 3, x: 19.6, y: 343, size: 14 },
          { tile: 0, x: 5.6, y: 372, size: 14 },
          { tile: 1, x: 19.7, y: 386, size: 13 },
          { tile: 2, x: 7.3, y: 514, size: 11 },
          { tile: 3, x: 18.7, y: 518, size: 11 },
        ],
      },
      {
        // 블루대장과 양옆의 미루·파루가 함께 있는 조합을 쓴다.
        source: new URL('../../assets/images/mg-blue-expedition.png', import.meta.url).toString(),
        opacity: 0.16,
        placements: [
          { x: 4.5, y: 64, size: 17 },
          { x: 18.8, y: 229, size: 17.5 },
          { x: 7.5, y: 442, size: 16 },
        ],
      },
    ],
    startSign: { w: 8.6, heading: '저승 7지옥 대모험', caption: 'MG새마을금고중앙회 송년회 레이스' },
    signs: [
      { x: 13, y: 74, w: 7, heading: '제1 관문 · 살인지옥', caption: '칼날 회전문' },
      { x: 13, y: 149, w: 7, heading: '제2 관문 · 나태지옥', caption: '늪과 핀볼' },
      { x: 13, y: 224, w: 7, heading: '제3 관문 · 거짓지옥', caption: '거울 미로' },
      { x: 13, y: 299, w: 7, heading: '제4 관문 · 불의지옥', caption: '용암 방벽' },
      { x: 13, y: 374, w: 7, heading: '제5 관문 · 배신지옥', caption: '엇갈린 함정' },
      { x: 13, y: 449, w: 7, heading: '제6 관문 · 폭력지옥', caption: '쌍파도 해머' },
      { x: 13, y: 524, w: 7, heading: '제7 관문 · 천륜지옥', caption: '얼음 심판대' },
      { x: 13, y: 550.8, w: 5, heading: '저승 탈출 · 결승선', caption: '송년회 최종 당첨자 10명' },
    ],
  },
  cameraZones: [
    { x: 13, y: 44, w: 24, h: 36 },
    { x: 13, y: 118, w: 24, h: 36 },
    { x: 13, y: 192, w: 24, h: 36 },
    { x: 13, y: 266, w: 24, h: 36 },
    { x: 13, y: 340, w: 24, h: 36 },
    { x: 13, y: 414, w: 24, h: 36 },
    { x: 13, y: 488, w: 24, h: 36 },
  ],
  zoomZones: [{ x: 13, y: 546, w: 7.5, h: 8 }],
  entities: [
    rail(hellWall, [
      [10, -300],
      [10, 8],
      [7.4, 14],
      [3.6, 24],
      [3.6, 510],
      [8.6, 527],
      [12, 545],
      [12, 553],
    ]),
    rail(hellWall, [
      [16, -300],
      [16, 8],
      [18.6, 14],
      [22.4, 24],
      [22.4, 510],
      [17.4, 527],
      [14, 545],
      [14, 553],
    ]),

    // 일곱 지옥을 열 개의 짧은 관문으로 쪼개며 리듬을 만든다.
    ...dashRow(20, [7, 10, 16, 19]),
    ...crossGate(32, 4.5),
    ...pinRow(45, [6, 10, 13, 16, 20], 0.55),
    ...vaultWheel(13, 61, 2.5, 2.7, hellFire),
    ...dashRow(76),
    ...crossGate(88, 3.3, hellIce),
    ...pinRow(101, [4.8, 8.2, 11.6, 15, 18.4, 21.2], 0.48),
    ...vaultWheel(6.3, 118, 1.8, -2.8, hellMist),
    ...vaultWheel(19.7, 118, 1.8, 2.8, hellMist),
    ...dashRow(131, [5.5, 8.5, 11.5, 14.5, 17.5, 20.5]),
    ...crossGate(145, 5.2),
    ...pinRow(158, [5.5, 9, 13, 17, 20.5], 0.52),

    // 거울 지옥: 좌우로 꺾이는 톱니 벽과 교차 바가 길을 갈라놓는다.
    rail(hellWall, [
      [3.6, 168],
      [8.8, 172],
    ]),
    rail(hellWall, [
      [17.2, 181],
      [22.4, 185],
    ]),
    rail(hellWall, [
      [3.6, 192],
      [8.8, 188],
    ]),
    rail(hellWall, [
      [17.2, 196],
      [22.4, 192],
    ]),
    ...crossGate(177, 5.6, hellFire),
    ...dashRow(218),
    ...pinRow(231, [4.8, 8.5, 12.2, 15.8, 19.5, 21.3], 0.45),

    // 불의 지옥: 두 갈래 용암 레일이 중앙의 회전 칼날로 모인다.
    rail(hellFire, [
      [3.6, 242],
      [7.5, 248],
      [10.2, 256],
    ]),
    rail(hellFire, [
      [15.8, 256],
      [18.5, 248],
      [22.4, 242],
    ]),
    ...crossGate(249, 6.2),
    ...vaultWheel(6.2, 272, 2.3, 3.1, hellBlood),
    ...vaultWheel(19.8, 272, 2.3, -3.1, hellBlood),
    ...pinRow(286, [5.5, 9.2, 13, 16.8, 20.5], 0.54),
    ...dashRow(300),
    ...crossGate(312, 4, hellIce),

    // 배신 지옥: 높이가 다른 칸막이와 지그재그 벽으로 길을 뒤집는다.
    rail(hellFire, [
      [3.6, 322],
      [8, 322],
      [8, 336],
      [10.8, 336],
    ]),
    rail(hellIce, [
      [22.4, 350],
      [18, 350],
      [18, 336],
      [15.2, 336],
    ]),
    rail(hellIce, [
      [22.4, 329],
      [19, 329],
      [19, 343],
      [15.5, 343],
    ]),
    rail(hellFire, [
      [3.6, 357],
      [7.2, 357],
      [7.2, 343],
      [10.5, 343],
    ]),
    ...pinRow(326, [5, 8, 18, 21], 0.48),
    ...vaultWheel(13, 344, 2.5, 3.5, hellMist),
    ...crossGate(365, 5.2),
    ...dashRow(378),

    // 폭력 지옥: 서로 반대로 휘두르는 왕복 벽과 촘촘한 격자 구간.
    ...crossGate(388, 6.5, hellFire),
    ...pinRow(426, [5, 8.5, 17.5, 21], 0.52),
    ...vaultWheel(13, 438, 2.8, -3.4, hellBlood),
    ...dashRow(452),
    ...crossGate(464, 4.5, hellIce),

    // 천륜 지옥: 얼음 핀볼과 여섯 갈래 최종 회전문을 통과한다.
    ...pinRow(477, [4.8, 8.2, 11.6, 15, 18.4, 21.2], 0.52),
    ...vaultWheel(6.3, 492, 2.35, -3.2, hellIce),
    ...vaultWheel(19.7, 492, 2.35, 3.2, hellIce),
    ...dashRow(507),
    ...crossGate(520, 5.5, hellFire),
    ...pinRow(533, [9, 17], 0.58),
    spinner(13, 539, 3.5, hellFire, 3.1),
  ],
};
