export type TrafficCar = {
  id: number;
  lane: number;
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  variant: number;
};

export type PlayerCar = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type RacingState = {
  player: PlayerCar;
  traffic: TrafficCar[];
  roadScroll: number;
  score: number;
  bestScore: number;
  distance: number;
  speed: number;
  elapsed: number;
  crashed: boolean;
  crashX: number;
  crashY: number;
  nextTrafficId: number;
  spawnTimer: number;
};

export type RacingConfig = {
  width: number;
  height: number;
  roadLeft: number;
  roadRight: number;
  lanes: number[];
};

export const racingConfig: RacingConfig = {
  width: 480,
  height: 640,
  roadLeft: 96,
  roadRight: 384,
  lanes: [144, 216, 288, 360],
};

const playerWidth = 32;
const playerHeight = 52;

export function createRacingState(bestScore = 0): RacingState {
  return {
    player: {
      x: racingConfig.width / 2,
      y: racingConfig.height - 86,
      width: playerWidth,
      height: playerHeight,
    },
    traffic: [],
    roadScroll: 0,
    score: 0,
    bestScore,
    distance: 0,
    speed: 280,
    elapsed: 0,
    crashed: false,
    crashX: racingConfig.width / 2,
    crashY: racingConfig.height - 86,
    nextTrafficId: 1,
    spawnTimer: 0.6,
  };
}
