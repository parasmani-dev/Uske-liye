import { blue, gold, mint, red, violet, type Flow, type FlowStages, type Point } from "./flow-types";

const colonPath: Point[] = [
  [-1.36, 0.41, -0.27], [-1.35, 0.79, -0.45], [-1.30, 1.10, -0.49],
  [-1.21, 1.39, -0.36], [-0.96, 1.46, 0.01], [-0.61, 1.35, 0.15],
  [-0.24, 1.23, 0.23], [0.18, 1.20, 0.30], [0.57, 1.28, 0.32],
  [0.91, 1.48, 0.23], [1.17, 1.59, 0.03], [1.34, 1.42, -0.18],
  [1.40, 1.13, -0.40], [1.42, 0.82, -0.45],
];

// One magnified transport cue within the kidney. The GLB shows the outer
// cortex, renal vessels and ureters. Its texture does not depict nephrons.
const nephron: Point[] = [
  [-1.41, 0.46, 0.54], [-1.55, 0.36, 0.54], [-1.51, 0.05, 0.55],
  [-1.45, -0.20, 0.54], [-1.26, -0.18, 0.53], [-1.23, 0.13, 0.50],
  [-1.14, 0.23, 0.45],
];

const venousReturn: Flow = {
  color: blue, period: 2.6, stream: true, size: 0.60, window: [0.52, 1],
  points: [[-1.37, 0.32, 0.59], [-1.13, 0.18, 0.39], [-0.74, 0.14, 0.11], [-0.43, 0.07, 0.06], [0.02, 0.03, -0.03]],
};

const isletBranches: Point[][] = [
  [[0.98, 0.39, 0.27], [0.85, 0.63, 0.41], [0.58, 0.81, 0.45], [0.25, 0.87, 0.51]],
  [[0.05, 0.37, 0.53], [0.09, 0.66, 0.55], [0.25, 0.87, 0.51]],
  [[-0.61, 0.43, 0.48], [-0.55, 0.65, 0.54], [-0.21, 0.84, 0.54], [0.25, 0.87, 0.51]],
];

function endocrineRelease(color: string): Flow[] {
  return [
    ...isletBranches.map((points): Flow => ({ color, points, period: 2.7, window: [0.06, 0.55], count: 2, size: 0.68 })),
    {
      color, period: 2.7, window: [0.45, 0.98], count: 3,
      points: [[0.25, 0.87, 0.51], [0.54, 1.01, 0.57], [0.9, 1.12, 0.63], [1.44, 1.16, 0.64]],
    },
  ];
}

export const bodyFlows = {
  liver: [
    [
      // The lower painted blue trunk resembles the vena cava.
      // Begin the portal cue at the hilum and show the two supplies merging.
      {
        color: blue, period: 3, stream: true, size: 0.59, window: [0.02, 0.55], count: 3,
        points: [[-0.38, -0.84, 0.57], [-0.32, -0.60, 0.60], [-0.26, -0.44, 0.64], [-0.22, -0.31, 0.60]],
      },
      {
        color: red, period: 3, window: [0, 0.55], stream: true, size: 0.53,
        points: [[0.10, -1.78, 0.20], [0.09, -1.16, 0.20], [0.21, -0.60, 0.41], [0.02, -0.48, 0.55], [-0.22, -0.31, 0.60]],
      },
      {
        color: violet, period: 3, window: [0.44, 0.99], stream: true, size: 0.48,
        points: [[-0.22, -0.31, 0.60], [-0.58, -0.08, 0.65], [-0.86, 0.04, 0.60], [-1.20, 0.16, 0.51]],
      },
      {
        color: violet, period: 3, window: [0.44, 0.99], stream: true, size: 0.48,
        points: [[-0.22, -0.31, 0.60], [0.09, -0.32, 0.48], [0.49, -0.08, 0.55], [0.96, 0.23, 0.52]],
      },
    ],
    [
      {
        color: violet, period: 3.2, stream: true, size: 0.57,
        points: [[-1.22, -0.40, 0.65], [-0.88, 0.10, 0.71], [-0.50, 0.32, 0.64], [-0.18, 0.50, 0.19], [-0.08, 1.27, -0.16], [-0.05, 1.77, -0.20]],
      },
      {
        color: violet, period: 3.2, stream: true, size: 0.55,
        points: [[1.22, 0.67, 0.50], [0.68, 0.60, 0.58], [0.29, 0.48, 0.23], [-0.18, 0.50, 0.19], [-0.08, 1.27, -0.16]],
      },
    ],
    [
      {
        color: gold, period: 3.1, window: [0.04, 0.58], stream: true, size: 0.34,
        points: [[-1.08, -0.25, 0.71], [-0.71, -0.39, 0.66], [-0.38, -0.50, 0.53], [-0.21, -0.58, 0.50]],
      },
      {
        color: gold, period: 3.1, window: [0.04, 0.58], stream: true, size: 0.34,
        points: [[0.90, 0.40, 0.54], [0.52, -0.09, 0.51], [0.15, -0.42, 0.49], [-0.21, -0.58, 0.50]],
      },
      {
        color: gold, period: 3.1, window: [0.42, 0.98], stream: true, size: 0.48,
        points: [[-0.21, -0.58, 0.50], [-0.30, -0.82, 0.59], [-0.27, -1.08, 0.48], [-0.22, -1.47, 0.40]],
      },
    ],
  ],
  kidneys: [
    [
      {
        color: red, period: 2.6, window: [0, 0.68], stream: true, size: 0.55,
        points: [[0.00, 0.22, 0.27], [-0.40, 0.27, 0.30], [-0.73, 0.30, 0.23], [-1.02, 0.43, 0.44], [-1.41, 0.46, 0.54]],
      },
      {
        color: red, period: 2.6, window: [0, 0.68], stream: true, size: 0.55,
        points: [[0.00, 0.22, 0.27], [0.46, 0.16, 0.24], [0.75, 0.24, 0.19], [1.05, 0.42, 0.40], [1.39, 0.48, 0.53]],
      },
      { color: gold, period: 2.6, window: [0.30, 1], count: 4, size: 0.70, points: nephron },
    ],
    [
      { color: gold, period: 2.6, count: 3, size: 0.66, points: nephron },
      {
        color: mint, period: 2.6, window: [0.24, 0.72], count: 2, size: 0.82,
        points: [[-1.51, 0.00, 0.55], [-1.42, 0.11, 0.62], [-1.37, 0.32, 0.59]],
      },
      venousReturn,
    ],
    [
      {
        color: gold, period: 2.8, stream: true, size: 0.54,
        points: [[-1.15, 0.19, 0.38], [-0.77, 0.08, 0.28], [-0.57, -0.03, 0.29], [-0.52, -0.18, 0.27], [-0.48, -0.50, 0.33], [-0.53, -0.80, 0.36], [-0.61, -1.20, 0.34], [-0.60, -1.37, 0.33]],
      },
      {
        color: gold, period: 2.9, stream: true, size: 0.54,
        points: [[1.18, 0.19, 0.37], [0.89, 0.06, 0.25], [0.72, -0.01, 0.24], [0.50, -0.18, 0.17], [0.42, -0.50, 0.24], [0.46, -0.80, 0.27], [0.48, -1.20, 0.25], [0.47, -1.39, 0.24]],
      },
    ],
  ],
  intestine: [
    [{ color: gold, points: colonPath, period: 3, count: 1, size: 1.7 }],
    [
      {
        color: gold, period: 2.5, window: [0, 0.64], count: 2, size: 0.85,
        points: [[-0.45, 0.18, 0.32], [-0.44, 0.25, 0.56], [-0.47, 0.31, 0.79]],
      },
      {
        color: gold, period: 2.5, window: [0.13, 0.78], count: 2, size: 0.85,
        points: [[0.46, 0.31, 0.30], [0.45, 0.33, 0.58], [0.50, 0.36, 0.80]],
      },
      {
        color: red, period: 2.5, window: [0.42, 0.98], count: 3, size: 0.80,
        points: [[-0.47, 0.31, 0.79], [-0.14, 0.31, 0.86], [0.20, 0.33, 0.86], [0.50, 0.36, 0.80], [0.84, 0.48, 0.74]],
      },
    ],
    [
      {
        color: mint, period: 2.4, window: [0.02, 0.85], count: 2, size: 0.82,
        points: [[-1.29, 0.20, -0.01], [-1.42, 0.19, 0.25], [-1.57, 0.18, 0.52]],
      },
      {
        color: mint, period: 2.4, window: [0.14, 0.98], count: 2, size: 0.82,
        points: [[1.28, 0.03, -0.02], [1.41, 0.07, 0.25], [1.58, 0.10, 0.53]],
      },
    ],
  ],
  pancreas: [
    [{
      color: gold, period: 3.2, stream: true, size: 0.52,
      points: [[1.69, 0.73, -0.15], [1.37, 0.51, 0.05], [0.96, 0.43, 0.16], [0.48, 0.35, 0.27], [0.05, 0.42, 0.29], [-0.50, 0.42, 0.22], [-1.01, 0.32, 0.15], [-1.46, -0.12, 0.26], [-1.76, -0.50, 0.07], [-2.04, -0.59, 0.05]],
    }],
    endocrineRelease(violet),
    endocrineRelease(mint),
  ],
  skin: [
    [-1.26, -0.28, 0.91].map((x) => ({
      color: violet, period: 2.35, window: [0.1, 0.92],
      points: [[x - 0.21, 1.66, 1.32], [x - 0.12, 1.19, 1.32], [x, 0.81, 1.31], [x + 0.13, 1.03, 1.37], [x + 0.25, 1.39, 1.41]],
      count: 2, size: 0.78,
    })),
    [
      {
        color: violet, period: 2.3, window: [0.04, 0.37], count: 1, size: 1.25,
        points: [[0.26, 1.72, 1.11], [0.26, 1.13, 1.13], [0.26, 0.76, 1.14]],
      },
      {
        color: gold, period: 2.3, window: [0.40, 0.95], count: 4, size: 0.82,
        points: [[0.26, 0.66, 1.30], [0.37, 0.42, 1.32], [0.30, 0.08, 1.32], [0.15, -0.27, 1.38], [-0.25, -0.56, 1.33], [-0.56, -0.74, 1.47], [-1.68, -0.75, 1.06]],
      },
    ],
    [
      // The duct and vapor use separate timed segments on either side of the pore.
      {
        color: mint, period: 2.7, window: [0.02, 0.72], stream: true, size: 0.42,
        points: [[-1.03, -0.44, 1.43], [-1.14, -0.40, 1.43], [-1.06, -0.32, 1.41], [-1.10, -0.24, 1.42], [-1.14, -0.04, 1.40], [-1.20, 0.28, 1.40], [-1.22, 0.55, 1.37], [-1.16, 0.79, 1.35]],
      },
      {
        color: blue, period: 2.7, window: [0.58, 0.99], count: 2, size: 0.64,
        points: [[-1.16, 0.79, 1.35], [-1.18, 0.99, 1.37], [-1.29, 1.22, 1.42], [-1.42, 1.52, 1.45]],
      },
    ],
  ],
} satisfies Record<"liver" | "kidneys" | "intestine" | "pancreas" | "skin", FlowStages>;
