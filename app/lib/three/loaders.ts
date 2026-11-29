import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { disposeObject } from "./dispose";

/** Edge length of the cube every organ is normalised into, so hotspot
 *  coordinates authored in `anatomy-data` mean the same thing for each model. */
export const FIT_SIZE = 3.8;

const CACHE_LIMIT = 3;

export type LoadedOrgan = {
  url: string;
  /** Hotspot space: the fitted model, centred on the origin, spanning FIT_SIZE. */
  pivot: THREE.Group;
  meshes: THREE.Mesh[];
  mixer: THREE.AnimationMixer | null;
};

type PendingOrgan = {
  url: string;
  controller: AbortController;
  promise: Promise<LoadedOrgan>;
  onProgress?: (progress: number) => void;
};

async function downloadModel(url: string, signal: AbortSignal, onProgress: (progress: number) => void) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Model request failed (${response.status})`);
  const total = Number(response.headers.get("Content-Length"));
  if (!response.body || !total || response.headers.has("Content-Encoding")) return response.arrayBuffer();

  const chunks: Uint8Array[] = [];
  let length = 0;
  let lastPercent = 0;
  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      chunks.push(chunk);
      length += chunk.length;
      const percent = Math.min(99, Math.floor(length * 100 / total));
      if (percent !== lastPercent) onProgress(percent / 100);
      lastPercent = percent;
    }
  } finally {
    reader.releaseLock();
  }
  const buffer = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.length;
  }
  return buffer.buffer;
}

export class AnatomyAssetManager {
  private loader: GLTFLoader;
  private cache = new Map<string, LoadedOrgan>();
  private pending: PendingOrgan | null = null;
  private requestedUrl: string | null = null;
  private disposed = false;
  private current: LoadedOrgan | null = null;
  private maxAnisotropy: number;

  constructor(renderer: THREE.WebGLRenderer) {
    // Anisotropy is what stops the texture detail from crawling at grazing
    // angles, which is most of the shimmer on a rotating organ.
    this.maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  }

  get hasAnimation() {
    return Boolean(this.current?.mixer);
  }

  async load(url: string, onProgress?: (progress: number) => void): Promise<LoadedOrgan> {
    if (this.disposed) throw new Error("Model loader is disposed");
    this.requestedUrl = url;
    if (this.pending?.url === url) {
      this.pending.onProgress = onProgress;
      return this.pending.promise;
    }
    this.pending?.controller.abort();
    this.pending = null;
    const cached = this.cache.get(url);
    if (cached) {
      this.cache.delete(url);
      this.cache.set(url, cached);
      this.resetMaterials(cached);
      onProgress?.(1);
      return cached;
    }

    const controller = new AbortController();
    const promise = Promise.resolve().then(() => this.parse(url, controller.signal, (value) => {
      pending.onProgress?.(value);
    })).then((organ) => {
      if (this.disposed || controller.signal.aborted) {
        this.destroy(organ);
        if (this.disposed) throw new Error("Model loader is disposed");
        controller.signal.throwIfAborted();
      }
      this.cache.set(url, organ);
      this.evict();
      return organ;
    }).finally(() => {
      if (this.pending === pending) this.pending = null;
    });
    const pending = this.pending = { url, controller, promise, onProgress };
    return promise;
  }

  private async parse(url: string, signal: AbortSignal, onProgress: (progress: number) => void): Promise<LoadedOrgan> {
    const bytes = await downloadModel(url, signal, onProgress);
    signal.throwIfAborted();
    const gltf = await this.loader.parseAsync(bytes, THREE.LoaderUtils.extractUrlBase(url));

    const model = gltf.scene;
    if (signal.aborted) {
      disposeObject(model);
      signal.throwIfAborted();
    }
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = FIT_SIZE / Math.max(size.x, size.y, size.z, 0.001);
    model.scale.setScalar(scale);
    model.position.copy(center.multiplyScalar(-scale));

    // The pivot is what the viewer animates and what hotspots are parented to,
    // so hotspot coordinates stay in the normalised FIT_SIZE space.
    const pivot = new THREE.Group();
    pivot.name = "organ-pivot";
    pivot.add(model);
    pivot.rotation.set(0.05, -0.28, 0);

    const meshes: THREE.Mesh[] = [];
    model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      meshes.push(child);
      // One mesh per organ, always centred in frame — culling can only ever
      // cost a wrong answer here, never save work.
      child.frustumCulled = false;
      // Real-time shadow casting is replaced by a baked contact shadow, which
      // saves a full extra pass over the mesh every frame.
      child.castShadow = false;
      child.receiveShadow = false;
      this.forEachMaterial(child, (material) => {
        material.transparent = false;
        material.opacity = 1;
        material.depthWrite = true;
        material.depthTest = true;
        material.side = THREE.FrontSide;
        if (material instanceof THREE.MeshStandardMaterial) {
          // A tighter specular lobe sparkles on any surface with normal detail;
          // holding roughness a little higher keeps highlights stable while the
          // model turns.
          material.roughness = THREE.MathUtils.clamp(material.roughness ?? 0.5, 0.42, 0.62);
          material.metalness = 0;
          material.envMapIntensity = 0.32;
          material.emissive.set(0x000000);
          material.emissiveIntensity = 0;
          if ("clearcoat" in material) {
            const physical = material as THREE.MeshPhysicalMaterial;
            // A second, sharper specular lobe is the main source of crawling
            // highlights, so keep it faint and broad.
            physical.clearcoat = Math.min(Math.max(physical.clearcoat, 0.08), 0.12);
            physical.clearcoatRoughness = 0.62;
            // Volume/transmission are per-pixel expensive and invisible here.
            physical.transmission = 0;
            physical.thickness = 0;
          }
          if (material.map) material.map.colorSpace = THREE.SRGBColorSpace;
          if (material.normalMap) material.normalScale.multiplyScalar(0.62);
          // Every sampled map needs anisotropy, not just the base colour —
          // an aliasing normal or roughness map shimmers just as badly.
          for (const map of [
            material.map,
            material.normalMap,
            material.roughnessMap,
            material.metalnessMap,
            material.aoMap,
            material.emissiveMap,
          ]) {
            if (!map) continue;
            map.anisotropy = this.maxAnisotropy;
            map.generateMipmaps = true;
            map.minFilter = THREE.LinearMipmapLinearFilter;
            map.magFilter = THREE.LinearFilter;
            map.needsUpdate = true;
          }
        }
        material.needsUpdate = true;
      });
    });

    let mixer: THREE.AnimationMixer | null = null;
    if (gltf.animations.length) {
      mixer = new THREE.AnimationMixer(model);
      gltf.animations.forEach((clip) => mixer?.clipAction(clip).play());
    }

    return { url, pivot, meshes, mixer };
  }

  /** Restores the surface material before a cached organ returns. */
  private resetMaterials(organ: LoadedOrgan) {
    organ.pivot.rotation.set(0.05, -0.28, 0);
    organ.pivot.position.set(0, 0, 0);
    organ.meshes.forEach((mesh) => {
      this.forEachMaterial(mesh, (material) => {
        material.transparent = false;
        material.opacity = 1;
        material.depthWrite = true;
        if (material instanceof THREE.MeshStandardMaterial) material.wireframe = false;
        material.needsUpdate = true;
      });
    });
  }

  private forEachMaterial(mesh: THREE.Mesh, fn: (material: THREE.Material) => void) {
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach(fn);
  }

  activate(organ: LoadedOrgan) {
    this.current = organ;
  }

  private evict() {
    while (this.cache.size > CACHE_LIMIT) {
      const oldest = [...this.cache].find(([url, organ]) => url !== this.requestedUrl && organ !== this.current);
      if (!oldest) return;
      this.cache.delete(oldest[0]);
      this.destroy(oldest[1]);
    }
  }

  private destroy(organ: LoadedOrgan) {
    organ.mixer?.stopAllAction();
    organ.mixer?.uncacheRoot(organ.mixer.getRoot());
    organ.pivot.removeFromParent();
    disposeObject(organ.pivot);
  }

  update(delta: number) {
    this.current?.mixer?.update(delta);
  }

  /** Detaches from the scene but keeps the organ warm for the next visit. */
  release(organ: LoadedOrgan | null = this.current) {
    if (!organ) return;
    organ.mixer?.stopAllAction();
    organ.pivot.removeFromParent();
    if (organ === this.current) this.current = null;
  }

  dispose() {
    this.disposed = true;
    this.release();
    this.pending?.controller.abort();
    this.pending = null;
    this.cache.forEach((organ) => this.destroy(organ));
    this.cache.clear();
  }
}
