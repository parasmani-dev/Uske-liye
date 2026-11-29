import * as THREE from "three";
import type { OrganId } from "../anatomy-data";
import type { LoadedOrgan } from "./loaders";
import { blue, red, type Flow, type FlowStages, heartBeatSeconds } from "./flow-types";
import { heartFlows } from "./flows-heart";
import { sensoryFlows } from "./flows-sensory";
import { bodyFlows } from "./flows-body";

type Deform = (point: THREE.Vector3) => void;

const flows: Record<OrganId, FlowStages> = {
  heart: heartFlows,
  ...sensoryFlows,
  ...bodyFlows,
};

function makeCurve(flow: Flow) {
  return new THREE.CatmullRomCurve3(flow.points.map((point) => new THREE.Vector3(...point)));
}

const bowelFlow = bodyFlows.intestine[0][0];
const bowelPath = makeCurve(bowelFlow);
const bowelAnchors = [0.04, 0.21, 0.38, 0.55, 0.72, 0.89];
const bowelDeforms: Deform[] = bowelAnchors.map((progress) => {
  const center = bowelPath.getPointAt(progress);
  const tangent = bowelPath.getTangentAt(progress);
  const radial = new THREE.Vector3();
  return (point) => {
    radial.copy(point).sub(center);
    const along = radial.dot(tangent);
    radial.addScaledVector(tangent, -along);
    const weight = Math.exp(-14 * radial.lengthSq() - 23 * along * along);
    point.addScaledVector(radial, -0.38 * weight);
  };
});

const deforms: Partial<Record<OrganId, Deform[]>> = {
  heart: [(point) => {
    const weight = 1 - THREE.MathUtils.smoothstep(point.y, -0.8, 0.43);
    const twist = 0.15 * weight;
    const x = point.x * (1 - 0.16 * weight);
    const z = point.z * (1 - 0.14 * weight);
    point.x = x * Math.cos(twist) + z * Math.sin(twist);
    point.z = z * Math.cos(twist) - x * Math.sin(twist);
    point.y += Math.max(0, 0.33 - point.y) * 0.15 * weight;
  }],
  lungs: [(point) => {
    const weight = THREE.MathUtils.smoothstep(Math.abs(point.x), 0.12, 0.78);
    point.x += Math.sign(point.x) * 0.13 * weight;
    point.y += Math.min(0, point.y - 0.6) * 0.11 * weight;
    point.z *= 1 + 0.16 * weight;
  }],
  intestine: bowelDeforms,
  skin: [(point) => {
    const x = point.x - 0.26;
    const y = point.y - 0.85;
    point.y -= 0.18 * Math.exp(-8 * x * x - 6 * y * y);
  }],
};

function morphPositions(geometry: THREE.BufferGeometry, changes: Deform[], toModel: THREE.Matrix4) {
  const positions = geometry.getAttribute("position");
  const toLocal = toModel.clone().invert();
  const local = new THREE.Vector3();
  const changed = new THREE.Vector3();
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = changes.map((change) => {
    const offsets = new Float32Array(positions.count * 3);
    for (let index = 0; index < positions.count; index += 1) {
      local.fromBufferAttribute(positions, index);
      changed.copy(local).applyMatrix4(toModel);
      change(changed);
      changed.applyMatrix4(toLocal).sub(local).toArray(offsets, index * 3);
    }
    return new THREE.BufferAttribute(offsets, 3);
  });
}

/** Builds unsaved morphs in the same normalized coordinate space as the atlas's labels. */
function addMorphs(organ: LoadedOrgan, shapeChanges: Deform[]) {
  organ.pivot.updateWorldMatrix(true, true);
  const modelInverse = organ.pivot.matrixWorld.clone().invert();
  return organ.meshes.map((mesh) => {
    const original = mesh.geometry;
    const geometry = original.clone();
    const hadMorphs = mesh.morphTargetInfluences?.slice();
    const toModel = modelInverse.clone().multiply(mesh.matrixWorld);
    morphPositions(geometry, shapeChanges, toModel);
    mesh.geometry = geometry;
    mesh.updateMorphTargets();
    return {
      mesh,
      restore() {
        mesh.geometry = original;
        mesh.morphTargetInfluences = undefined;
        mesh.morphTargetDictionary = undefined;
        mesh.updateMorphTargets();
        if (hadMorphs) mesh.morphTargetInfluences = hadMorphs;
        geometry.dispose();
      },
    };
  });
}

const surfaceDepth = THREE.LessEqualDepth;
const internalDepth = THREE.GreaterDepth;

function streamMaterial(color: string, depthFunc: THREE.DepthModes, opacity: number, span: { value: THREE.Vector2 }) {
  const material = new THREE.MeshPhongMaterial({
    color, emissive: new THREE.Color(color).multiplyScalar(0.28), shininess: 48,
    depthFunc, opacity, transparent: true, depthWrite: false, toneMapped: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.atlasFlowSpan = span;
    shader.vertexShader = `varying float vAtlasFlowDistance;\n${shader.vertexShader}`
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAtlasFlowDistance = uv.x;");
    shader.fragmentShader = `uniform vec2 atlasFlowSpan;\nvarying float vAtlasFlowDistance;\n${shader.fragmentShader}`
      .replace("#include <alphatest_fragment>", `
        float leading = 1.0 - smoothstep(atlasFlowSpan.y - 0.065, atlasFlowSpan.y, vAtlasFlowDistance);
        float trailing = smoothstep(atlasFlowSpan.x, atlasFlowSpan.x + 0.075, vAtlasFlowDistance);
        diffuseColor.a *= leading * trailing;
        if (diffuseColor.a < 0.008) discard;
        #include <alphatest_fragment>
      `);
  };
  return material;
}

function buildFlow(flow: Flow, changes: Deform[], weights: number[], fluid: boolean) {
  const path = makeCurve(flow);
  const tubeGeometry = new THREE.TubeGeometry(path, 38, 0.016, 6, false);
  if (changes.length) morphPositions(tubeGeometry, changes, new THREE.Matrix4());
  const settings = {
    color: flow.color, toneMapped: false, transparent: true, depthWrite: false,
  };
  const tube = new THREE.Mesh(tubeGeometry, new THREE.MeshBasicMaterial({ ...settings, opacity: fluid ? 0.32 : 0.72, depthFunc: surfaceDepth }));
  const hiddenTube = new THREE.Mesh(tubeGeometry, new THREE.MeshBasicMaterial({ ...settings, opacity: fluid ? 0.14 : 0.26, depthFunc: internalDepth }));
  hiddenTube.renderOrder = 6;
  tube.renderOrder = 8;
  if (changes.length) tube.morphTargetInfluences = hiddenTube.morphTargetInfluences = weights;
  const group = new THREE.Group();
  const hidden = new THREE.Group();
  group.add(tube, hidden);
  hidden.add(hiddenTube);

  const disposeTubes = () => {
    tubeGeometry.dispose();
    tube.material.dispose();
    hiddenTube.material.dispose();
  };

  if (fluid) {
    const span = { value: new THREE.Vector2(-1, -1) };
    const volume = new THREE.TubeGeometry(path, 56, 0.078 * (flow.size ?? 1), 12, false);
    if (changes.length) morphPositions(volume, changes, new THREE.Matrix4());
    const stream = new THREE.Mesh(volume, streamMaterial(flow.color, surfaceDepth, 0.96, span));
    const hiddenStream = new THREE.Mesh(volume, streamMaterial(flow.color, internalDepth, 0.58, span));
    if (changes.length) stream.morphTargetInfluences = hiddenStream.morphTargetInfluences = weights;
    stream.renderOrder = 9;
    hiddenStream.renderOrder = 7;
    group.add(stream);
    hidden.add(hiddenStream);
    return {
      flow, group, path, hidden, span, beads: null,
      dispose() {
        disposeTubes();
        volume.dispose();
        stream.material.dispose();
        hiddenStream.material.dispose();
      },
    };
  }

  const beadGeometry = new THREE.SphereGeometry(0.063, 12, 8);
  const beads = new THREE.InstancedMesh(beadGeometry, new THREE.MeshPhongMaterial({
    ...settings, emissive: new THREE.Color(flow.color).multiplyScalar(0.4), shininess: 44, opacity: 0.96, depthFunc: surfaceDepth,
  }), flow.count ?? 6);
  const hiddenBeads = new THREE.InstancedMesh(
    beadGeometry, new THREE.MeshBasicMaterial({ ...settings, opacity: 0.54, depthFunc: internalDepth }), beads.count,
  );

  hiddenBeads.renderOrder = 7;
  beads.renderOrder = 9;
  beads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hiddenBeads.instanceMatrix = beads.instanceMatrix;
  beads.frustumCulled = hiddenBeads.frustumCulled = false;
  hidden.add(hiddenBeads);
  group.add(beads);
  return {
    flow, group, beads, path, hidden, span: null,
    dispose() {
      disposeTubes();
      beads.dispose();
      hiddenBeads.dispose();
      beadGeometry.dispose();
      beads.material.dispose();
      hiddenBeads.material.dispose();
    },
  };
}

function buildVentricles() {
  const volume = new THREE.SphereGeometry(1, 24, 16);
  const group = new THREE.Group();
  group.name = "ventricular-blood-volumes";
  const centers = [new THREE.Vector3(-0.37, -0.66, 0.42), new THREE.Vector3(0.54, -0.75, -0.24)];
  const chambers = [blue, red].map((color, index) => {
    const mesh = new THREE.Mesh(volume, new THREE.MeshPhongMaterial({
      color, emissive: new THREE.Color(color).multiplyScalar(0.18), shininess: 32, opacity: 0.21,
      transparent: true, depthWrite: false, depthFunc: internalDepth, toneMapped: false,
    }));
    mesh.rotation.z = index === 0 ? 0.36 : -0.19;
    mesh.renderOrder = 5;
    group.add(mesh);
    return mesh;
  });
  const endDiastolicSize = [new THREE.Vector3(0.39, 0.55, 0.33), new THREE.Vector3(0.33, 0.57, 0.33)];
  const deformed = new THREE.Vector3();
  return {
    group,
    seek(phase: number, contraction: number, deform: Deform) {
      const filled = THREE.MathUtils.smoothstep(phase, 0.015, 0.43);
      const expelled = THREE.MathUtils.smoothstep(phase, 0.52, 0.8);
      const size = Math.cbrt(0.47 + 0.53 * (filled - expelled));
      chambers.forEach((mesh, index) => {
        deformed.copy(centers[index]);
        deform(deformed);
        mesh.position.copy(centers[index]).lerp(deformed, contraction);
        mesh.scale.copy(endDiastolicSize[index]).multiplyScalar(size);
      });
    },
    dispose() {
      volume.dispose();
      chambers.forEach(({ material }) => material.dispose());
    },
  };
}

/** Adds teaching overlays and optional surface motion to the existing display mesh. */
export class OrganPerformance {
  private scene = new THREE.Group();
  private stages;
  private changes;
  private weights;
  private morphs;
  private ventricles;
  private bead = new THREE.Object3D();
  private pathPoint = new THREE.Vector3();
  private changedPoint = new THREE.Vector3();
  private lastStage = -1;

  constructor(private readonly id: OrganId, organ: LoadedOrgan) {
    this.scene.name = "organ-function";
    this.changes = deforms[id] ?? [];
    this.weights = this.changes.map(() => 0);
    this.stages = flows[id].map((stage) => stage.map((flow) => buildFlow(flow, this.changes, this.weights, id === "heart" || !!flow.stream)));
    this.stages.flat().forEach(({ group }) => this.scene.add(group));
    this.morphs = this.changes.length ? addMorphs(organ, this.changes) : [];
    this.ventricles = id === "heart" ? buildVentricles() : null;
    if (this.ventricles) organ.pivot.add(this.ventricles.group);
    organ.pivot.add(this.scene);
  }

  showInternalPaths(visible: boolean) {
    this.stages.flat().forEach(({ hidden }) => { hidden.visible = visible; });
    if (this.ventricles) this.ventricles.group.visible = visible;
  }

  seek(stage: number, seconds: number) {
    if (stage !== this.lastStage) {
      this.stages.forEach((tracks, index) => tracks.forEach(({ group }) => { group.visible = index === stage; }));
      this.lastStage = stage;
    }

    const phase = (seconds / heartBeatSeconds) % 1;
    if (this.id === "heart") {
      const shortening = THREE.MathUtils.smoothstep(phase, 0.45, 0.76);
      this.weights[0] = shortening * (1 - THREE.MathUtils.smoothstep(phase, 0.79, 0.98));
      this.ventricles?.seek(phase, this.weights[0], this.changes[0]);
    }
    if (this.id === "lungs") {
      const breath = THREE.MathUtils.smoothstep(seconds, 0, 4.6);
      this.weights[0] = stage === 1 ? 1 : stage === 0 ? breath : 1 - breath;
    }
    if (this.id === "intestine") {
      const bolus = seconds / (bowelFlow.period ?? 3) % 1;
      const behindBolus = bolus - 0.08;
      const envelope = THREE.MathUtils.smoothstep(bolus, 0.04, 0.12) * (1 - THREE.MathUtils.smoothstep(bolus, 0.88, 0.99));
      this.weights.forEach((_, index) => {
        const offset = (behindBolus - bowelAnchors[index]) / 0.145;
        this.weights[index] = stage === 0 ? envelope * Math.exp(-offset * offset) : 0;
      });
    }
    if (this.id === "skin") {
      const touchPhase = seconds / 2.3 % 1;
      const press = THREE.MathUtils.smoothstep(touchPhase, 0.27, 0.4);
      this.weights[0] = stage === 1 ? press * (1 - THREE.MathUtils.smoothstep(touchPhase, 0.43, 0.72)) : 0;
    }
    for (const { mesh } of this.morphs) {
      this.weights.forEach((weight, index) => { mesh.morphTargetInfluences![index] = weight; });
    }

    for (const track of this.stages[stage]) {
      const progress = seconds / (track.flow.period ?? 1.6) % 1;
      const window = track.flow.window;
      const eventProgress = window ? (progress - window[0]) / (window[1] - window[0]) : progress;
      if (track.span) {
        const length = 0.48;
        const head = eventProgress * (1 + length);
        track.span.value.set(head - length, head);
      }
      const { beads } = track;
      if (!beads) continue;
      for (let index = 0; index < beads.count; index += 1) {
        const offset = index / beads.count;
        const distance = window
          ? eventProgress * (1 + (1 - 1 / beads.count) * 0.42) - offset * 0.42
          : (progress + offset) % 1;
        const shown = distance > 0 && distance < 1;
        if (shown) {
          track.path.getPointAt(distance, this.pathPoint);
          this.bead.position.copy(this.pathPoint);
          this.changes.forEach((change, i) => {
            if (this.weights[i] === 0) return;
            this.changedPoint.copy(this.pathPoint);
            change(this.changedPoint);
            this.bead.position.addScaledVector(this.changedPoint.sub(this.pathPoint), this.weights[i]);
          });
        } else this.bead.position.set(0, 0, 0);
        const fade = shown ? Math.min(1, distance * 10, (1 - distance) * 10) : 0;
        this.bead.scale.setScalar(fade * (track.flow.size ?? 1));
        this.bead.updateMatrix();
        beads.setMatrixAt(index, this.bead.matrix);
      }
      beads.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this.morphs.forEach(({ restore }) => restore());
    this.stages.flat().forEach((track) => track.dispose());
    this.ventricles?.dispose();
    this.ventricles?.group.removeFromParent();
    this.scene.removeFromParent();
  }
}
