// STRUCTURE ONLY — no translatable prose lives here.
// Every organ and hotspot is identified by a stable id plus its Terminologia
// Anatomica (TA2) Latin term, which is the canonical key locale files translate
// against. Positions, colours, and model paths are locale-independent.

export type OrganId =
  | "heart"
  | "brain"
  | "lungs"
  | "liver"
  | "kidneys"
  | "eyeball"
  | "intestine"
  | "pancreas"
  | "skin";

export type HotspotStructure = {
  id: string;
  /** Terminologia Anatomica term — the canonical identity across all locales. */
  ta: string;
  position: [number, number, number];
  color: string;
};

export type OrganStructure = {
  id: OrganId;
  model: string;
  comparisonId: OrganId;
  accent: string;
  /** Latin binomial — intentionally identical in every locale. */
  scientificName: string;
  hotspots: HotspotStructure[];
};

export const organStructures: OrganStructure[] = [
  {
    id: "heart",
    comparisonId: "brain",
    model: "/models/heart.glb",
    accent: "#ee7c6a",
    scientificName: "Cor",
    hotspots: [
      { id: "aorta", ta: "Aorta", position: [0.459, 1.483, -0.347], color: "#ee7c6a" },
      { id: "left-atrium", ta: "Atrium sinistrum", position: [0.82, 0.65, 0.5], color: "#f2a33b" },
      { id: "right-atrium", ta: "Atrium dextrum", position: [-0.9, 0.35, 0.55], color: "#6393d8" },
      { id: "left-ventricle", ta: "Ventriculus sinister", position: [0.7, -0.75, 0.65], color: "#f2a33b" },
      { id: "right-ventricle", ta: "Ventriculus dexter", position: [-0.65, -0.68, 0.66], color: "#ee7c6a" },
      { id: "apex", ta: "Apex cordis", position: [0.508, -1.761, 0.391], color: "#d89bc4" },
    ],
  },
  {
    id: "brain",
    comparisonId: "eyeball",
    model: "/models/brain.glb",
    accent: "#c58696",
    scientificName: "Encephalon",
    hotspots: [
      { id: "frontal", ta: "Lobus frontalis", position: [-0.7, 0.65, 0.8], color: "#ee7c6a" },
      { id: "parietal", ta: "Lobus parietalis", position: [0.15, 1.1, 0.65], color: "#f2a33b" },
      { id: "temporal", ta: "Lobus temporalis", position: [0.75, -0.1, 0.82], color: "#6393d8" },
      { id: "cerebellum", ta: "Cerebellum", position: [0.72, -0.9, 0.55], color: "#d89bc4" },
    ],
  },
  {
    id: "lungs",
    comparisonId: "heart",
    model: "/models/lungs.glb",
    accent: "#dd8f8b",
    scientificName: "Pulmones",
    hotspots: [
      { id: "trachea", ta: "Trachea", position: [0.003, 1.09, 0.134], color: "#6393d8" },
      { id: "right-lung", ta: "Pulmo dexter", position: [-1.2, 0.1, 0.7], color: "#ee7c6a" },
      { id: "left-lung", ta: "Pulmo sinister", position: [1.2, 0.1, 0.7], color: "#f2a33b" },
      { id: "bronchus", ta: "Bronchus principalis", position: [-0.03, 0.3, 0.35], color: "#d89bc4" },
      { id: "base", ta: "Basis pulmonis", position: [-1.052, -1.437, 0.16], color: "#7fa88a" },
    ],
  },
  {
    id: "liver",
    comparisonId: "intestine",
    model: "/models/liver.glb",
    accent: "#b86858",
    scientificName: "Hepar",
    hotspots: [
      { id: "right-lobe", ta: "Lobus hepatis dexter", position: [-0.75, 0.35, 0.75], color: "#ee7c6a" },
      { id: "left-lobe", ta: "Lobus hepatis sinister", position: [0.85, 0.25, 0.75], color: "#f2a33b" },
      { id: "inferior-border", ta: "Margo inferior hepatis", position: [-0.2709, -1.4221, 0.5166], color: "#6393d8" },
    ],
  },
  {
    id: "kidneys",
    comparisonId: "liver",
    model: "/models/kidneys.glb",
    accent: "#c96963",
    scientificName: "Renes",
    hotspots: [
      { id: "surface", ta: "Ren", position: [-1.251, 0.379, 0.683], color: "#ee7c6a" },
      { id: "hilum", ta: "Hilum renale", position: [0.85, 0.2, 0.7], color: "#f2a33b" },
      { id: "ureter", ta: "Ureter", position: [0.4, -1.1, 0.5], color: "#6393d8" },
    ],
  },
  {
    id: "eyeball",
    comparisonId: "brain",
    model: "/models/eyeball.glb",
    accent: "#7294b9",
    scientificName: "Oculus",
    hotspots: [
      { id: "cornea", ta: "Cornea", position: [-0.94, 0.05, 1.47], color: "#6393d8" },
      { id: "iris", ta: "Iris", position: [-1.22, -0.53, 1.15], color: "#f2a33b" },
      { id: "optic", ta: "Nervus opticus", position: [1.62, -0.24, -1.1], color: "#d89bc4" },
    ],
  },
  {
    id: "intestine",
    comparisonId: "liver",
    model: "/models/intestine.glb",
    accent: "#d78b77",
    scientificName: "Intestinum",
    hotspots: [
      { id: "small-intestine", ta: "Intestinum tenue", position: [0.0659, 0.2537, 0.6033], color: "#ee7c6a" },
      { id: "appendix", ta: "Appendix vermiformis", position: [-0.9264, -0.7325, 0.2806], color: "#f2a33b" },
      { id: "colon", ta: "Colon", position: [0.75, -0.55, 0.72], color: "#6393d8" },
    ],
  },
  {
    id: "pancreas",
    comparisonId: "liver",
    model: "/models/pancreas.glb",
    accent: "#c69a5e",
    scientificName: "Pancreas",
    hotspots: [
      { id: "head", ta: "Caput pancreatis", position: [-1.32, -0.36, 0.55], color: "#ee7c6a" },
      { id: "body", ta: "Corpus pancreatis", position: [0.05, 0.25, 0.45], color: "#f2a33b" },
      { id: "tail", ta: "Cauda pancreatis", position: [1.55, 0.3, 0.35], color: "#6393d8" },
      { id: "superior-border", ta: "Margo superior pancreatis", position: [0.3732, 0.829, 0.1007], color: "#d89bc4" },
    ],
  },
  {
    id: "skin",
    comparisonId: "intestine",
    model: "/models/skin.glb",
    accent: "#c99277",
    scientificName: "Integumentum",
    hotspots: [
      { id: "epidermis", ta: "Epidermis", position: [-0.05, 0.88, 1.4], color: "#ee7c6a" },
      { id: "dermis", ta: "Dermis", position: [0.29, 0.05, 1.4], color: "#f2a33b" },
      { id: "hypodermis", ta: "Tela subcutanea", position: [-0.388, -1.297, 1.415], color: "#6393d8" },
      { id: "follicle", ta: "Folliculus pili", position: [0.89, -0.44, 1.4], color: "#d89bc4" },
    ],
  },
];

export const organIds = organStructures.map((organ) => organ.id);
export const structureById = Object.fromEntries(
  organStructures.map((organ) => [organ.id, organ]),
) as Record<OrganId, OrganStructure>;
