export type Point = [number, number, number];

export type Flow = {
  points: Point[];
  color: string;
  period?: number;
  /** The portion of a cycle during which a packet may traverse this path. */
  window?: [start: number, end: number];
  count?: number;
  size?: number;
  stream?: boolean;
};

export type FlowStages = [Flow[], Flow[], Flow[]];

export const blue = "#58a9f3";
export const red = "#ff656d";
export const gold = "#ffc758";
export const mint = "#72ead0";
export const violet = "#c5a1fc";
export const heartBeatSeconds = 1.08;
export const motionStepMs = Math.round(heartBeatSeconds * 5000);
