import assert from "node:assert/strict";
import test from "node:test";
import { gsap } from "gsap";
import * as THREE from "three";
import { AnatomyAssetManager } from "../app/lib/three/loaders.ts";
import { HotspotLayer } from "../app/lib/three/hotspots.ts";
import { AnatomyViewer } from "../app/lib/three/viewer.ts";
import { OrganPerformance } from "../app/lib/three/organ-motion.ts";
import { heartBeatSeconds } from "../app/lib/three/flow-types.ts";

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function model(url, meshes = []) {
  const pivot = new THREE.Group();
  for (const mesh of meshes) pivot.add(mesh);
  return { url, pivot, meshes, mixer: null };
}

test("late decodes are disposed and cannot refill a disposed cache", async () => {
  const manager = new AnatomyAssetManager({ capabilities: { getMaxAnisotropy: () => 1 } });
  const pending = deferred();
  manager.parse = () => pending.promise;
  const result = manager.load("/model");
  manager.dispose();
  const geometry = new THREE.BoxGeometry();
  let released = false;
  geometry.addEventListener("dispose", () => { released = true; });
  pending.resolve(model("/model", [new THREE.Mesh(geometry)]));
  await assert.rejects(result, /disposed/);
  assert.equal(manager.cache.size, 0);
  assert.ok(released);
});

test("switching specimens aborts superseded downloads", async (context) => {
  const manager = new AnatomyAssetManager({ capabilities: { getMaxAnisotropy: () => 1 } });
  context.after(() => manager.dispose());
  let previousSignal;
  manager.parse = (url, signal) => {
    if (url !== "/previous") return Promise.resolve(model(url));
    previousSignal = signal;
    return new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));
  };
  const previous = assert.rejects(manager.load("/previous"), { name: "AbortError" });
  await Promise.resolve();
  const current = await manager.load("/current");
  await previous;
  assert.ok(previousSignal.aborted);
  assert.deepEqual([...manager.cache.keys()], ["/current"]);
  assert.equal(current.url, "/current");
});

test("only the latest organ switch attaches a model after the outgoing transition", async (context) => {
  const outgoing = model("/start"), latest = model("/latest");
  let finishTransition;
  const tween = context.mock.method(gsap, "to", (_target, { onComplete }) => {
    finishTransition = onComplete;
    return { kill() {} };
  });
  const play = { to() { return this; } };
  context.mock.method(gsap, "timeline", () => play);

  const scene = new THREE.Scene();
  scene.add(outgoing.pivot);
  const loads = [];
  const viewer = Object.assign(Object.create(AnatomyViewer.prototype), {
    organ: outgoing, scene, loadRequest: 0, selectedId: null, disposed: false, outgoingAnimation: null,
    callbacks: { onLoading() {}, onError: () => assert.fail("unexpected model failure") },
    assets: {
      release(organ) { organ.pivot.removeFromParent(); },
      activate(organ) { assert.equal(organ, latest); },
      async load(url) { loads.push(url); return latest; },
    },
    hotspots: { clear() {}, attach() {}, setPixelSize() {} },
    invalidate() {},
  });
  const first = viewer.setOrgan("/first", [], "#fff");
  const second = viewer.setOrgan("/second", [], "#fff");
  const third = viewer.setOrgan("/latest", [], "#fff");
  assert.equal(tween.mock.callCount(), 1);
  await Promise.resolve();
  assert.deepEqual(loads, ["/latest"], "the latest model downloads during the outgoing animation");
  assert.deepEqual(scene.children, [outgoing.pivot]);
  finishTransition();
  await Promise.all([first, second, third]);
  assert.deepEqual(loads, ["/latest"]);
  assert.deepEqual(scene.children, [latest.pivot]);
  assert.equal(viewer.organ, latest);
});

test("a superseded download failure cannot replace the current viewer state", async (context) => {
  const previous = deferred(), latest = model("/current");
  context.mock.method(gsap, "timeline", () => ({ to() { return this; }, kill() {} }));
  const failures = [];
  const viewer = Object.assign(Object.create(AnatomyViewer.prototype), {
    organ: null, scene: new THREE.Scene(), loadRequest: 0, selectedId: null, disposed: false,
    callbacks: { onLoading() {}, onError() { failures.push(true); } },
    assets: {
      activate() {},
      load(url) {
        if (url === "/old") return previous.promise;
        if (url === "/current") return Promise.resolve(latest);
        return Promise.reject(new Error("download failed"));
      },
      release(organ) { organ.pivot.removeFromParent(); },
    },
    hotspots: { clear() {}, attach() {}, setPixelSize() {} },
    invalidate() {},
  });
  const old = viewer.setOrgan("/old", [], "#fff");
  await Promise.resolve();
  await viewer.setOrgan("/current", [], "#fff");
  previous.reject(new Error("superseded"));
  await old;
  assert.equal(viewer.organ, latest);
  assert.deepEqual(failures, []);
  context.mock.method(gsap, "to", (_target, { onComplete }) => {
    queueMicrotask(onComplete);
    return { kill() {} };
  });
  await viewer.setOrgan("/missing", [], "#fff");
  assert.deepEqual(failures, [true]);
});

test("zoom follows the camera orbit and reset restores the solid model", () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  const viewer = Object.assign(Object.create(AnatomyViewer.prototype), {
    camera: new THREE.PerspectiveCamera(),
    controls: { target: new THREE.Vector3() },
    organ: model("/model", [mesh]),
    onControlStart() {},
    invalidate() {},
    selectedId: null, layers: false,
    tween(target, values) {
      for (const key of ["x", "y", "z", "opacity"]) if (key in values) target[key] = values[key];
    },
  });
  viewer.camera.position.set(8.2, 0, 0);
  viewer.zoom(-1);
  assert.ok(viewer.camera.position.distanceTo(new THREE.Vector3(7, 0, 0)) < 1e-9);
  assert.equal(viewer.toggleLayers(), true);
  assert.equal(mesh.material.wireframe, true);
  viewer.reset();
  assert.equal(mesh.material.wireframe, false);
});

test("the viewer stops queuing frames at rest and while suspended", (context) => {
  const frames = new Map();
  let next = 0;
  const draws = context.mock.fn();
  globalThis.requestAnimationFrame = (callback) => { frames.set(++next, callback); return next; };
  globalThis.cancelAnimationFrame = (id) => frames.delete(id);
  context.after(() => {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  const viewer = Object.assign(Object.create(AnatomyViewer.prototype), {
    renderer: { render: draws },
    controls: { update() { return this.autoRotate; } },
    assets: { hasAnimation: false },
    hotspots: { update: () => true },
    frame: 0, lastFrame: null, interactionUntil: 0, disposed: false, autoRotateWanted: false,
    isVisible: true, isPageVisible: true, suspended: false, selectedId: null, organ: model("/model"),
  });
  viewer.animate = viewer.animate.bind(viewer);
  const tick = (now) => {
    assert.equal(frames.size, 1);
    const [id, callback] = frames.entries().next().value;
    frames.delete(id);
    callback(now);
  };
  viewer.invalidate();
  viewer.invalidate();
  tick(100);
  assert.equal(draws.mock.callCount(), 1);
  assert.equal(frames.size, 0);
  viewer.setAutoRotate(true);
  tick(116);
  assert.equal(frames.size, 1);
  viewer.setSuspended(true);
  viewer.invalidate();
  assert.equal(frames.size, 0);
  viewer.setAutoRotate(false);
  viewer.setSuspended(false);
  tick(200);
  assert.equal(draws.mock.callCount(), 3);
  assert.equal(frames.size, 0);
});

test("markers hidden by the model cannot be selected", (context) => {
  const paint = { beginPath() {}, arc() {}, stroke() {} };
  globalThis.document = { createElement: () => ({ getContext: () => paint }) };
  context.after(() => { delete globalThis.document; });
  const layer = new HotspotLayer();
  const dot = new THREE.Sprite();
  dot.position.set(1, 0, 0);
  const marker = { dot, opacity: 1 };
  layer.markers = [marker];
  const occluder = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 1));
  occluder.position.set(0.6, 0, 2);
  occluder.updateMatrixWorld();
  layer.meshes = [occluder];
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.z = 8;
  camera.updateMatrixWorld();
  const ndc = dot.position.clone().project(camera);
  const x = (ndc.x * 0.5 + 0.5) * 600;
  assert.equal(layer.pick(x, 300, camera, 600, 600), null);
  layer.meshes = [];
  assert.equal(layer.pick(x, 300, camera, 600, 600), marker);
});


test("all shipped models attach their markers and play their function animation on the same mesh", async (context) => {
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async (blob) => {
    assert.ok(blob.size > 0);
    return { width: 1, height: 1, close() {} };
  };
  const paint = { createRadialGradient: () => ({ addColorStop() {} }), beginPath() {}, arc() {}, stroke() {}, fill() {} };
  globalThis.document = { createElement: () => ({ getContext: () => paint }) };
  context.after(() => {
    delete globalThis.self;
    delete globalThis.createImageBitmap;
    delete globalThis.document;
  });

  const { readFile } = await import("node:fs/promises");
  const { organStructures } = await import("../app/lib/anatomy-data.ts");
  const manager = new AnatomyAssetManager({ capabilities: { getMaxAnisotropy: () => 8 } });
  const expectedModels = new Set(organStructures.map(({ model }) => model));
  const fetchEmbeddedImage = globalThis.fetch;
  context.mock.method(globalThis, "fetch", async (request, options) => {
    const url = typeof request === "string" ? request : request.url;
    if (url.startsWith("blob:")) return fetchEmbeddedImage(request, options);
    assert.ok(expectedModels.has(url), url);
    const bytes = await readFile(new URL("../public" + url, import.meta.url));
    return new Response(bytes, { headers: { "Content-Length": String(bytes.byteLength) } });
  });
  const markers = new HotspotLayer();
  context.after(() => { markers.dispose(); manager.dispose(); });

  for (const entry of organStructures) {
    const organ = await manager.load(entry.model);
    manager.activate(organ);
    assert.ok(organ.meshes.length > 0, entry.id);
    organ.pivot.rotation.set(0, 0, 0);
    const box = new THREE.Box3().setFromObject(organ.pivot);
    assert.ok(Math.abs(Math.max(...box.getSize(new THREE.Vector3()).toArray()) - 3.8) < 1e-5, entry.id);
    markers.attach(organ.pivot, entry.hotspots, organ.meshes);
    assert.deepEqual(markers.list.map((marker) => marker.hotspot.id), entry.hotspots.map((hotspot) => hotspot.id));
    markers.clear();

    const materials = organ.meshes.map((mesh) => mesh.material);
    const geometries = organ.meshes.map((mesh) => mesh.geometry);
    const motion = new OrganPerformance(entry.id, organ);
    const overlay = organ.pivot.getObjectByName("organ-function");
    assert.ok(overlay, entry.id);
    assert.deepEqual(organ.meshes.map((mesh) => mesh.material), materials);

    const traces = new Map();
    for (const group of overlay.children) {
      const [trail, hidden, moving] = group.children;
      assert.equal(trail.material.depthTest, true);
      assert.equal(trail.material.depthFunc, THREE.LessEqualDepth);
      assert.equal(hidden.children[0].material.depthTest, true);
      assert.equal(hidden.children[0].material.depthFunc, THREE.GreaterDepth);
      if (moving.isInstancedMesh) {
        assert.equal(moving.instanceMatrix, hidden.children[1].instanceMatrix);
        traces.set(group, () => Array.from(moving.instanceMatrix.array));
      } else {
        const shader = {
          uniforms: {},
          vertexShader: THREE.ShaderLib.phong.vertexShader,
          fragmentShader: THREE.ShaderLib.phong.fragmentShader,
        };
        moving.material.onBeforeCompile(shader);
        assert.match(shader.vertexShader, /vAtlasFlowDistance = uv\.x/);
        assert.match(shader.fragmentShader, /diffuseColor\.a \*= leading \* trailing/);
        traces.set(group, () => shader.uniforms.atlasFlowSpan.value.toArray());
      }
    }
    motion.showInternalPaths(false);
    assert.ok(overlay.children.every((group) => !group.children[1].visible));
    motion.showInternalPaths(true);
    assert.ok(overlay.children.every((group) => group.children[1].visible));

    for (const stage of [0, 1, 2]) {
      motion.seek(stage, 0.15);
      const groups = overlay.children.filter((group) => group.visible);
      const frames = groups.map((group) => traces.get(group)());
      assert.ok(groups.length > 0, `${entry.id} stage ${stage}`);
      let changed = false;
      for (const seconds of [0.49, 0.68, 0.93, 1.31, 2.17, 3.42, 4.83]) {
        motion.seek(stage, seconds);
        const later = groups.map((group) => traces.get(group)());
        assert.ok(later.flat().every(Number.isFinite), entry.id);
        changed ||= later.some((frame, i) => frame.some((value, j) => value !== frames[i][j]));
      }
      assert.ok(changed, `${entry.id} stage ${stage}`);
    }
    if (entry.id === "heart") {
      const chambers = organ.pivot.getObjectByName("ventricular-blood-volumes");
      assert.equal(chambers.children.length, 2);
      motion.seek(0, heartBeatSeconds * 0.44);
      const filled = chambers.children[0].scale.x;
      assert.equal(organ.meshes[0].morphTargetInfluences[0], 0);
      const inBody = (group) => {
        const [tail, head] = traces.get(group)();
        return tail < 1 && head > 0;
      };
      motion.seek(2, heartBeatSeconds * 0.23);
      const heartbeat = overlay.children.filter((group) => group.visible);
      assert.deepEqual(heartbeat.map(inBody), [true, true, false, false]);
      motion.seek(2, heartBeatSeconds * 0.48);
      assert.deepEqual(heartbeat.map(inBody), [false, false, false, false]);
      motion.seek(2, heartBeatSeconds * 0.77);
      assert.ok(organ.meshes[0].morphTargetInfluences[0] > 0.99);
      assert.deepEqual(heartbeat.map(inBody), [false, false, true, true]);
      assert.ok(chambers.children[0].scale.x > 0 && chambers.children[0].scale.x < filled);
      motion.showInternalPaths(false);
      assert.equal(chambers.visible, false);
      const displacement = organ.meshes[0].geometry.morphAttributes.position[0];
      assert.ok(displacement.array.some((value) => Math.abs(value) > 0.01));
      assert.ok(displacement.array.some((value) => value === 0));
    }
    motion.dispose();
    assert.equal(organ.pivot.getObjectByName("organ-function"), undefined);
    assert.deepEqual(organ.meshes.map((mesh) => mesh.geometry), geometries);
    manager.release(organ);
  }
  assert.equal(manager.cache.size, 3);
});
