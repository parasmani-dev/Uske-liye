import { blue, gold, mint, motionStepMs, red, violet, type FlowStages, type Point } from "./flow-types";

// The centerline follows the GLB's trachea and divides at its visible carina.
const trachea: Point[] = [
  [0, 2.12, -0.09], [0, 1.82, -0.04], [0.008, 1.45, 0],
  [0.009, 1.04, 0], [0.006, 0.56, 0.035], [0, 0.29, 0.11],
];
const bronchi = [-1, 1].map((side): Point[] => [
  [0, 0.29, 0.11], [side * 0.29, 0.22, 0.17], [side * 0.59, -0.04, 0.12],
  [side * 0.91, -0.34, 0.18], [side * 1.21, -0.65, 0.28],
]);
const breathPeriod = motionStepMs / 1000;

// These adjacent paths enlarge a single air-sac/capillary interface on the left lung.
const oxygenTransfer: Point[] = [
  [1.28, -0.80, 0.83], [1.23, -0.68, 0.93], [1.14, -0.54, 1.01], [1.045, -0.45, 1.07],
];
const carbonDioxideTransfer: Point[] = [
  [1.02, -0.50, 1.06], [1.1, -0.65, 1.02], [1.19, -0.78, 0.96], [1.27, -0.89, 0.84],
];

// The electrical signal and chemical gap are an enlarged illustration on the cortex.
const sender: Point[] = [
  [-1.44, 0.57, 1.09], [-1.11, 0.83, 1.33], [-0.84, 0.86, 1.40],
  [-0.58, 0.67, 1.59], [-0.31, 0.60, 1.594],
];
const receiver: Point[] = [
  [-0.08, 0.60, 1.54], [0.14, 0.57, 1.45], [0.35, 0.47, 1.37],
  [0.64, 0.49, 1.17], [0.89, 0.27, 1.2], [1.24, 0.4, 0.85], [1.46, 0.19, 0.76],
];
const signalPeriod = 2.2;

// The pupil and the nerve run diagonally across the model's X/Z plane.
const pupil: Point = [-1.154, 0.026, 1.168];
const focus: Point = [0.547, 0.032, -0.988];
const opticNerve: Point[] = [
  focus, [0.72, -0.035, -0.9], [0.9, -0.1, -0.69],
  [1.11, -0.15, -0.43], [1.38, -0.21, -0.75], [1.62, -0.24, -1.10],
  [1.85, -0.26, -1.26], [2.02, -0.28, -1.38],
];

export const sensoryFlows = {
  lungs: [
    [
      { color: mint, points: trachea, period: breathPeriod, window: [0.03, 0.46], count: 5, size: 0.84 },
      ...bronchi.map((points) => ({
        color: mint, points, period: breathPeriod, window: [0.29, 0.86] as [number, number], count: 4, size: 0.81,
      })),
    ],
    [
      { color: blue, points: [[0.74, -0.88, 1.01], [0.8, -0.7, 1.1], [0.9, -0.54, 1.13], [1.045, -0.45, 1.07]], period: 2.15, count: 3, size: 0.72 },
      { color: red, points: [[1.045, -0.45, 1.07], [1.13, -0.36, 1.01], [1.25, -0.28, 0.94], [1.4, -0.23, 0.78]], period: 2.15, count: 3, size: 0.72 },
      { color: mint, points: oxygenTransfer, period: 1.75, window: [0.07, 0.64], count: 3, size: 0.68 },
      { color: violet, points: carbonDioxideTransfer, period: 1.75, window: [0.23, 0.8], count: 3, size: 0.68 },
    ],
    [
      ...bronchi.map((points) => ({
        color: violet, points: [...points].reverse(), period: breathPeriod, window: [0.05, 0.53] as [number, number], count: 4, size: 0.81,
      })),
      { color: violet, points: [...trachea].reverse(), period: breathPeriod, window: [0.38, 0.96], count: 5, size: 0.84 },
    ],
  ],
  brain: [
    [{ color: violet, points: sender, period: signalPeriod, window: [0.07, 0.70], count: 3, size: 1.05 }],
    [
      { color: violet, points: sender.slice(-2), period: signalPeriod, window: [0.02, 0.37], count: 2, size: 0.88 },
      ...[-0.095, 0, 0.095].map((offset) => ({
        color: gold, period: signalPeriod, window: [0.31, 0.74] as [number, number], count: 2, size: 0.60,
        points: [sender[sender.length - 1], [-0.2, 0.60 + offset, 1.66], receiver[0]] as Point[],
      })),
      { color: violet, points: receiver.slice(0, 2), period: signalPeriod, window: [0.66, 0.96], count: 2, size: 0.7 },
    ],
    [{ color: violet, points: receiver, period: signalPeriod, window: [0.26, 0.88], count: 3, size: 1.05 }],
  ],
  eyeball: [
    [-0.38, 0, 0.38].map((offset) => ({
      color: gold, period: 2.4, window: [0.05, 0.73] as [number, number], count: 3, size: 0.66,
      points: [
        [-1.98, 0.026 + offset, 2.22],
        [pupil[0], pupil[1] + offset * 0.28, pupil[2]],
        [-0.91, 0.028 + offset * 0.23, 0.87],
        focus,
      ] as Point[],
    })),
    [
      { color: gold, points: [[-0.91, 0.028, 0.87], [-0.23, 0.03, 0.025], focus], period: 2.4, window: [0.02, 0.51], count: 3, size: 0.68 },
      { color: violet, points: [[0.49, 0.23, -1.04], focus, [0.66, -0.13, -0.97]], period: 2.4, window: [0.39, 0.84], count: 3, size: 0.85 },
    ],
    [{ color: violet, points: opticNerve, period: 2.4, window: [0.04, 0.8], count: 4, size: 0.97 }],
  ],
} satisfies Record<"lungs" | "brain" | "eyeball", FlowStages>;
