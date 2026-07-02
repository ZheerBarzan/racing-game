import type { RacingInput } from "../input/actions";
import { createRacingState, racingConfig, type RacingState, type TrafficCar } from "./state";

const minSpeed = 190;
const maxSpeed = 620;
const steerSpeed = 260;
const acceleration = 310;
const brakeForce = 420;
const drag = 48;
const laneClearDistance = 118;

export function updateRacingState(state: RacingState, input: RacingInput, deltaSeconds: number): RacingState {
  if (state.crashed) {
    if (input.restart) {
      return createRacingState(state.bestScore);
    }

    return state;
  }

  const next: RacingState = {
    ...state,
    player: { ...state.player },
    traffic: state.traffic.map((car) => ({ ...car })),
  };

  next.elapsed += deltaSeconds;

  if (input.accelerate) {
    next.speed += acceleration * deltaSeconds;
  } else if (input.brake) {
    next.speed -= brakeForce * deltaSeconds;
  } else {
    next.speed -= drag * deltaSeconds;
  }

  next.speed = clamp(next.speed, minSpeed, maxSpeed + next.elapsed * 8);

  const horizontal = Number(input.right) - Number(input.left);
  next.player.x += horizontal * steerSpeed * deltaSeconds;
  next.player.x = clamp(
    next.player.x,
    racingConfig.roadLeft + next.player.width / 2 + 8,
    racingConfig.roadRight - next.player.width / 2 - 8,
  );

  const trafficDrift = next.speed * deltaSeconds;
  next.traffic = next.traffic
    .map((car) => ({
      ...car,
      y: car.y + (next.speed + car.speed) * deltaSeconds,
    }))
    .filter((car) => car.y < racingConfig.height + car.height);

  next.roadScroll = (next.roadScroll + trafficDrift) % 96;
  next.distance += (next.speed * deltaSeconds) / 22;
  next.score = Math.floor(next.distance);

  const difficulty = Math.min(1, next.elapsed / 75);
  const spawnInterval = lerp(0.95, 0.42, difficulty);
  next.spawnTimer -= deltaSeconds;

  if (next.spawnTimer <= 0) {
    const spawned = createTrafficCar(next);

    if (spawned) {
      next.traffic.push(spawned);
    }

    next.spawnTimer = spawnInterval + randomRange(-0.16, 0.16);
  }

  const collision = next.traffic.find((car) => rectanglesOverlap(next.player, car));

  if (collision) {
    next.crashed = true;
    next.crashX = (next.player.x + collision.x) / 2;
    next.crashY = (next.player.y + collision.y) / 2;
    next.bestScore = Math.max(next.bestScore, next.score);
  }

  return next;
}

function createTrafficCar(state: RacingState): TrafficCar | null {
  const openLanes = racingConfig.lanes.filter((laneX) =>
    state.traffic.every((car) => Math.abs(car.x - laneX) > 8 || car.y > laneClearDistance),
  );

  if (openLanes.length === 0) {
    return null;
  }

  const lane = Math.floor(Math.random() * openLanes.length);
  const x = openLanes[lane];

  return {
    id: state.nextTrafficId++,
    lane,
    x,
    y: -58,
    width: 32,
    height: 52,
    speed: randomRange(12, 88) + state.elapsed * 0.9,
    variant: Math.floor(Math.random() * 3),
  };
}

function rectanglesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  const inset = 6;

  return (
    Math.abs(a.x - b.x) * 2 < a.width + b.width - inset * 2 &&
    Math.abs(a.y - b.y) * 2 < a.height + b.height - inset * 2
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
