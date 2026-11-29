import { blue, heartBeatSeconds, red, type Flow, type FlowStages } from "./flow-types";

// Vessel anchors follow the normalized atlas mesh. Chamber centers describe
// the internal course because the mesh only contains the outer heart surface.
const venaCavaToRightVentricle: Flow = {
  color: blue, period: heartBeatSeconds, window: [0, 0.45], count: 11, size: 1.05,
  points: [
    [-0.52, 1.74, 0.57], [-0.476, 1.60, 0.54], [-0.46, 1.22, 0.49],
    [-0.57, 0.73, 0.38], [-0.67, 0.25, 0.31], [-0.52, -0.18, 0.39], [-0.37, -0.66, 0.42],
  ],
};

const pulmonaryVeinToLeftVentricle: Flow = {
  color: red, period: heartBeatSeconds, window: [0, 0.45], count: 10, size: 0.95,
  points: [
    [0.95, 0.71, -0.56], [0.74, 0.69, -0.56], [0.54, 0.38, -0.44],
    [0.45, 0.04, -0.34], [0.50, -0.37, -0.28], [0.54, -0.75, -0.24],
  ],
};

const rightVentricleToPulmonaryArtery: Flow = {
  color: blue, period: heartBeatSeconds, window: [0.52, 0.80], count: 11, size: 1.05,
  points: [
    [-0.37, -0.66, 0.42], [-0.22, -0.20, 0.45], [0.04, 0.34, 0.40],
    [0.24, 0.67, 0.22], [0.60, 0.84, -0.03], [0.75, 0.93, -0.21],
    [0.90, 0.95, -0.27], [1.13, 0.96, -0.30],
  ],
};

const leftVentricleToAorta: Flow = {
  color: red, period: heartBeatSeconds, window: [0.52, 0.80], count: 12, size: 1.15,
  points: [
    [0.54, -0.75, -0.24], [0.33, -0.16, -0.19], [0.06, 0.34, -0.03],
    [0.02, 0.77, 0.19], [0.04, 1.07, 0.23], [0.12, 1.33, 0.13],
    [0.22, 1.46, -0.15], [0.31, 1.47, -0.52], [0.28, 1.23, -0.64], [0.24, 0.85, -0.70],
  ],
};

const inflow = [venaCavaToRightVentricle, pulmonaryVeinToLeftVentricle];
const outflow = [rightVentricleToPulmonaryArtery, leftVentricleToAorta];

export const heartFlows: FlowStages = [inflow, outflow, [...inflow, ...outflow]];
