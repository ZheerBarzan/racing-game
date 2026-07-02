export const TextureKey = {
  PlayerCar: "player-car",
  TrafficBlue: "traffic-blue",
  TrafficRed: "traffic-red",
  TrafficYellow: "traffic-yellow",
  RoadTile: "road-tile",
  GrassTile: "grass-tile",
  LaneDash: "lane-dash",
  Explosion: "explosion",
} as const;

export type TextureKey = (typeof TextureKey)[keyof typeof TextureKey];
