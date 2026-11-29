import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { structureById } from "../anatomy-data";
import { bodyStructures, initialBodyLayers, type BodyLayer } from "../body-anatomy";
import { getBodyPart, getBodyParts, type BodyPart } from "../body-atlas-model";
import { createBodyGeometryLayer, createSelection, partBounds, visibleInOverview, type BodyGeometryLayer, type StructureMesh } from "./body-geometry";
import { disposeObject } from "./dispose";

function getSelectionParts(selected: string | null): BodyPart[] {
  if (!selected || selected === "lungs") return [];
  const exact = getBodyPart(selected);
  if (exact) return [exact];
  const group = bodyStructures.find(({ id }) => id === selected);
  return (group?.nodes ?? []).map(getBodyPart).filter((part) => part !== undefined);
}

export class BodyViewer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1, 0.01, 10);
  private controls: OrbitControls;
  private resizeObserver: ResizeObserver;
  private request = new AbortController();
  private ray = new THREE.Raycaster();
  private pickMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
  private wholeBounds = new THREE.Box3();
  private geometryLayers = new Map<BodyLayer, BodyGeometryLayer>();
  private incomingLayers = new Map<BodyLayer, Promise<void>>();
  private highlight = new THREE.Group();
  private lungModel?: THREE.Group;
  private lungMeshes: StructureMesh[] = [];
  private viewRevision = 0;
  private selected: string | null = null;
  private isolated = false;
  private frame = 0;
  private disposed = false;
  private press: { id: number; x: number; y: number } | null = null;

  constructor(private mount: HTMLElement, label: string, private onSelect: (id: string) => void) {
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    const canvas = this.renderer.domElement;
    canvas.setAttribute("aria-label", label);
    canvas.setAttribute("role", "img");
    mount.appendChild(canvas);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointerup", this.onPointerUp);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.zoomToCursor = true;
    this.controls.minDistance = 0.045;
    this.controls.maxDistance = 6;
    this.controls.addEventListener("change", this.render);
    canvas.addEventListener("wheel", this.onWheel, { capture: true, passive: true });
    this.scene.add(new THREE.HemisphereLight(0xfff3e7, 0x62474b, 1.6));
    const key = new THREE.DirectionalLight(0xffede0, 2.65);
    key.position.set(1.6, 3.35, 2.6);
    const rim = new THREE.DirectionalLight(0xffe5cd, 1.1);
    rim.position.set(-1.4, 2.8, -2.4);
    this.scene.add(key, rim, this.highlight);
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(mount);
    this.resize();
  }

  async load() {
    for (const part of getBodyParts("skin")) this.wholeBounds.union(partBounds(part));
    await Promise.all([...initialBodyLayers.map((layer) => this.loadLayer(layer)), this.loadLungs()]);
    if (!this.disposed) this.reset();
  }

  private loadLayer(layer: BodyLayer) {
    if (this.geometryLayers.has(layer)) return Promise.resolve();
    const current = this.incomingLayers.get(layer);
    if (current) return current;
    const incoming = createBodyGeometryLayer(layer, this.request.signal)
      .then((geometry) => {
        if (this.disposed) {
          disposeObject(geometry.mesh);
          return;
        }
        this.geometryLayers.set(layer, geometry);
        this.scene.add(geometry.mesh);
      })
      .finally(() => this.incomingLayers.delete(layer));
    this.incomingLayers.set(layer, incoming);
    return incoming;
  }

  private async loadLungs() {
    const response = await fetch(structureById.lungs.model, { signal: this.request.signal });
    if (!response.ok) throw new Error("Lung specimen could not be loaded");
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const { scene: lungs } = await loader.parseAsync(await response.arrayBuffer(), "");
    if (this.disposed) {
      disposeObject(lungs);
      return;
    }

    const bounds = new THREE.Box3().setFromObject(lungs);
    const size = bounds.getSize(new THREE.Vector3());
    // Both reference datasets use BodyParts3D's adult male pose in metres.
    const chest = new THREE.Vector3(0, 1.295, -0.008);
    lungs.scale.set(0.252 / size.x, 0.296 / size.y, 0.188 / size.z);
    lungs.position.copy(chest).sub(bounds.getCenter(new THREE.Vector3()).multiply(lungs.scale));
    lungs.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) this.lungMeshes.push(obj);
    });
    lungs.name = "lungs";
    lungs.visible = false;
    this.lungModel = lungs;
    this.scene.add(lungs);
    lungs.updateMatrixWorld(true);
  }

  async setView(layers: readonly BodyLayer[], selected: string | null, isolated: boolean) {
    const revision = ++this.viewRevision;
    const selection = getSelectionParts(selected);
    const requested = new Set<BodyLayer>(isolated ? selection.map(({ layer }) => layer) : ["skin", ...layers]);
    await Promise.all([...requested].map((layer) => this.loadLayer(layer)));
    if (this.disposed || revision !== this.viewRevision) return;

    const focusChanged = this.isolated !== isolated || (isolated && this.selected !== selected);
    this.selected = selected;
    this.isolated = isolated;
    disposeObject(this.highlight);
    this.highlight.clear();
    for (const [layer, geometry] of this.geometryLayers) {
      geometry.mesh.visible = !isolated && requested.has(layer);
      if (!geometry.mesh.visible && !isolated) continue;
      // Leave the overview skin translucent when it is selected.
      if (!isolated && layer === "skin") continue;
      const parts = selection.filter((part) => part.layer === layer);
      if (parts.length) this.highlight.add(createSelection(geometry, parts, isolated));
    }
    if (this.lungModel) {
      this.lungModel.visible = isolated ? selected === "lungs" : layers.includes("organs");
    }
    for (const mesh of this.lungMeshes) {
      mesh.material.emissive.setHex(selected === "lungs" && !isolated ? 0xb04833 : 0);
      mesh.material.emissiveIntensity = 0.24;
    }
    if (focusChanged) this.reset();
    else this.render();
  }

  reset() {
    const bounds = this.isolated ? this.selectedBounds() : this.wholeBounds;
    if (bounds.isEmpty()) return;
    const size = bounds.getSize(new THREE.Vector3());
    const radius = Math.max(size.y, size.x / Math.min(1, this.camera.aspect), size.z);
    const distance = 0.59 * radius / Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    bounds.getCenter(this.controls.target);
    const direction = new THREE.Vector3(0.14, 0.035, 1).setLength(distance);
    this.camera.position.copy(this.controls.target).add(direction);
    this.controls.update();
    this.render();
  }

  focusSelected() {
    const bounds = this.selectedBounds();
    if (bounds.isEmpty()) return;
    const { center, radius } = bounds.getBoundingSphere(new THREE.Sphere());
    const vertical = THREE.MathUtils.degToRad(this.camera.getEffectiveFOV() / 2);
    const horizontal = Math.atan(Math.tan(vertical) * this.camera.aspect);
    const distance = 1.12 * radius / Math.sin(Math.min(vertical, horizontal));
    const direction = this.camera.getWorldDirection(new THREE.Vector3()).negate();

    this.controls.target.copy(center);
    this.camera.position.copy(center).addScaledVector(direction, Math.max(this.controls.minDistance, distance));
    this.controls.update();
    this.render();
  }

  private selectedBounds() {
    const bounds = new THREE.Box3();
    if (this.selected === "lungs" && this.lungModel?.visible) return bounds.setFromObject(this.lungModel);
    for (const part of getSelectionParts(this.selected)) {
      if (this.isolated || this.geometryLayers.get(part.layer)?.mesh.visible) bounds.union(partBounds(part));
    }
    return bounds;
  }

  private render = () => {
    if (this.frame || this.disposed) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.renderer.render(this.scene, this.camera);
    });
  };

  private resize = () => {
    const width = Math.max(this.mount.clientWidth, 1);
    const height = Math.max(this.mount.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.render();
  };

  private onPointerDown = (event: PointerEvent) => {
    // OrbitControls supplies page coordinates for touch but expects client
    // coordinates for cursor zoom. Pinch around the current orbit target.
    this.controls.zoomToCursor = event.pointerType !== "touch";
    this.press = event.isPrimary && event.button === 0 ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
  };

  private onWheel = () => {
    this.controls.zoomToCursor = true;
  };

  private onPointerUp = (event: PointerEvent) => {
    const press = this.press;
    this.press = null;
    if (!press || event.pointerId !== press.id || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const point = new THREE.Vector2(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    this.ray.setFromCamera(point, this.camera);
    const selection = this.pickVisibleStructure();
    if (selection) this.onSelect(selection);
  };

  private pickVisibleStructure() {
    if (this.isolated) return null;
    this.ray.far = Infinity;
    const lung = this.lungModel?.visible ? this.ray.intersectObjects(this.lungMeshes, false)[0] : undefined;
    let closest = lung?.distance ?? Infinity;
    let selected = lung ? "lungs" : null;
    const geometry = this.pickMesh.geometry;
    const point = new THREE.Vector3();
    const hits: THREE.Intersection[] = [];
    for (const [layer, batch] of this.geometryLayers) {
      if (!batch.mesh.visible || layer === "skin") continue;
      geometry.setAttribute("position", batch.position);
      geometry.setIndex(batch.index);
      for (const { part, bounds } of batch.parts) {
        if (!visibleInOverview(part) && this.selected !== part.id) continue;
        const entry = this.ray.ray.intersectBox(bounds, point);
        if (!entry || (!bounds.containsPoint(this.ray.ray.origin) && entry.distanceTo(this.ray.ray.origin) > closest)) continue;
        geometry.boundingBox = bounds;
        geometry.boundingSphere = bounds.getBoundingSphere(geometry.boundingSphere ?? new THREE.Sphere());
        geometry.setDrawRange(part.indexStart, part.indexCount);
        this.ray.far = closest;
        hits.length = 0;
        this.ray.intersectObject(this.pickMesh, false, hits);
        if (hits[0] && hits[0].distance < closest) {
          closest = hits[0].distance;
          selected = part.id;
        }
      }
    }
    return selected;
  };

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.request.abort();
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.onPointerDown);
    canvas.removeEventListener("pointerup", this.onPointerUp);
    canvas.removeEventListener("wheel", this.onWheel, true);
    canvas.remove();
    disposeObject(this.scene);
    this.pickMesh.geometry.dispose();
    this.pickMesh.material.dispose();
    this.geometryLayers.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
