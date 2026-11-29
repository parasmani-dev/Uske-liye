import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { organIds, structureById } from "../app/lib/anatomy-data.ts";
import { bodyLayers, bodyStructures, getBodyLabel } from "../app/lib/body-anatomy.ts";
import { bodyLayerUrl, getBodyPart, getBodyParts, loadBodyLayer } from "../app/lib/body-atlas-model.ts";
import { getDictionary } from "../app/i18n/dictionaries.ts";
import { BodyViewer } from "../app/lib/three/body-viewer.ts";
import { disposeObject } from "../app/lib/three/dispose.ts";

async function localAsset(url) {
  return new Response(await readFile(new URL(`../public${url}`, import.meta.url)));
}

function mountViewer(context) {
  const scene = new THREE.Scene();
  const highlight = new THREE.Group();
  scene.add(highlight);
  context.after(() => disposeObject(scene));
  return Object.assign(Object.create(BodyViewer.prototype), {
    scene, highlight, request: new AbortController(), wholeBounds: new THREE.Box3(),
    geometryLayers: new Map(), incomingLayers: new Map(), lungMeshes: [],
    viewRevision: 0, disposed: false, selected: null, isolated: false,
    render() {}, reset() {},
  });
}

function mockDefaultAssets(context, viewer) {
  const fetchEmbeddedImage = globalThis.fetch;
  const fetched = [];
  context.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.startsWith("blob:")) return fetchEmbeddedImage(url, options);
    assert.equal(options.signal, viewer.request.signal);
    fetched.push(url);
    return localAsset(url);
  });
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async (blob) => {
    assert.ok(blob.size > 0);
    return { width: 1, height: 1, close() {} };
  };
  context.after(() => {
    delete globalThis.self;
    delete globalThis.createImageBitmap;
  });
  return fetched;
}

test("all 2,234 shipped ImliStack meshes are addressable by their layer and individual ID", async (context) => {
  const request = new AbortController();
  const urls = new Set(bodyLayers.map(bodyLayerUrl));
  context.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(urls.has(url));
    assert.equal(options.signal, request.signal);
    return localAsset(url);
  });

  const ids = new Set();
  for (const layer of bodyLayers) {
    const { positions, normals, indices } = await loadBodyLayer(layer, request.signal);
    assert.equal(positions.length, normals.length);
    let vertexStart = 0;
    let indexStart = 0;
    for (const part of getBodyParts(layer)) {
      assert.equal(part.layer, layer);
      assert.equal(getBodyPart(part.id), part);
      assert.ok(!ids.has(part.id), `duplicate mesh ${part.id}`);
      ids.add(part.id);
      assert.equal(part.vertexStart, vertexStart);
      assert.equal(part.indexStart, indexStart);
      vertexStart += part.vertexCount;
      assert.ok(indices.subarray(indexStart, indexStart + part.indexCount).every(
        (index) => index >= part.vertexStart && index < vertexStart,
      ), `indices outside ${part.id}`);
      indexStart += part.indexCount;
    }
    assert.equal(positions.length, vertexStart * 3);
    assert.equal(indices.length, indexStart);
  }
  assert.equal(ids.size, 2234);
  for (const structure of bodyStructures) {
    assert.ok(structure.nodes.length > 0, structure.id);
    for (const id of structure.nodes) assert.ok(ids.has(id), `${structure.id} points to missing mesh ${id}`);
  }
});

test("the body viewer loads its default layers and preserves familiar specimen selections", async (context) => {
  const viewer = mountViewer(context);
  const fetched = mockDefaultAssets(context, viewer);

  await viewer.load();
  assert.deepEqual(fetched, [bodyLayerUrl("organs"), bodyLayerUrl("skin"), structureById.lungs.model]);
  assert.deepEqual(new Set(viewer.geometryLayers.keys()), new Set(["organs", "skin"]));

  const { min, max } = viewer.wholeBounds;
  const { x: width, y: height, z: depth } = viewer.wholeBounds.getSize(new THREE.Vector3());
  assert.ok(Math.abs(min.y) < 0.01 && max.y > 1.6 && max.y < 1.9, "the body's feet are at the origin and its height is measured in metres");
  assert.ok(height > width && width > depth && depth > 0.2, "the reference body is upright with plausible extents");

  await viewer.setView(["organs"], null, false);
  const organs = viewer.geometryLayers.get("organs");
  const skin = viewer.geometryLayers.get("skin").mesh;
  assert.ok(organs.mesh.visible && skin.visible && viewer.lungModel.visible);
  assert.ok(organs.mesh.geometry.index.count < organs.index.count, "airways remain addressable behind the overview lungs");
  assert.ok(skin.material.transparent && skin.material.opacity < 1);

  await viewer.setView(["organs", "skeleton"], null, false);
  assert.equal(fetched.at(-1), bodyLayerUrl("skeleton"));
  const skeleton = viewer.geometryLayers.get("skeleton").mesh;
  assert.ok(skeleton.visible && skin.visible);

  await viewer.setView(["organs"], "kidneys", true);
  assert.ok(!organs.mesh.visible && !skin.visible && !skeleton.visible && !viewer.lungModel.visible);
  const kidneys = bodyStructures.find(({ id }) => id === "kidneys").nodes.map(getBodyPart);
  const [kidneyMesh] = viewer.highlight.children;
  assert.equal(viewer.highlight.children.length, 1);
  const kidneyPositions = kidneyMesh.geometry.getAttribute("position");
  assert.equal(kidneyPositions.count, kidneys.reduce((sum, part) => sum + part.vertexCount, 0));
  assert.ok(kidneyPositions.getX(0) * kidneyPositions.getX(kidneys[0].vertexCount) < 0, "both sides of the kidney pair are shown");

  await viewer.setView(["organs"], "lungs", true);
  assert.equal(viewer.highlight.children.length, 0);
  assert.ok(viewer.lungModel.visible && viewer.lungMeshes.some(({ material }) => material.map));
  const lungBounds = new THREE.Box3().setFromObject(viewer.lungModel);
  assert.ok(lungBounds.min.y > 1.1 && lungBounds.max.y < 1.48);

  await viewer.setView([], "skin", true);
  const [isolatedSkin] = viewer.highlight.children;
  assert.ok(!skin.visible && !isolatedSkin.material.transparent && isolatedSkin.material.opacity === 1);

  await viewer.setView([], null, false);
  assert.ok(skin.visible && !organs.mesh.visible && !skeleton.visible && !viewer.lungModel.visible);
  assert.equal(fetched.length, 4);
});

test("focus frames selected structures at the current orbit angle without hiding visible layers", async (context) => {
  const viewer = mountViewer(context);
  mockDefaultAssets(context, viewer);
  const camera = new THREE.PerspectiveCamera(35, 0.56, 0.01, 10);
  const controls = new OrbitControls(camera);
  controls.minDistance = 0.045;
  controls.maxDistance = 6;
  Object.assign(viewer, { camera, controls, reset: BodyViewer.prototype.reset });
  await viewer.load();

  const wholeCenter = viewer.wholeBounds.getCenter(new THREE.Vector3());
  const wholeDistance = controls.getDistance();
  const direction = new THREE.Vector3(0.8, 0.35, 1).normalize();
  camera.position.copy(wholeCenter).addScaledVector(direction, wholeDistance);
  controls.update();

  const layers = ["organs"];
  const organLayer = viewer.geometryLayers.get("organs").mesh;
  const skinLayer = viewer.geometryLayers.get("skin").mesh;
  const kidneys = bodyStructures.find(({ id }) => id === "kidneys");

  const checkFocus = (bounds) => {
    viewer.focusSelected();
    camera.updateMatrixWorld();
    const center = bounds.getCenter(new THREE.Vector3());
    // The source bounds are computed before the quantized geometry is packed.
    assert.ok(controls.target.distanceTo(center) < 1e-4, "focus targets the center of the selected meshes");
    assert.ok(camera.position.clone().sub(controls.target).normalize().distanceTo(direction) < 1e-8,
      "focus keeps the current viewing direction");
    assert.ok(controls.getDistance() < wholeDistance);
    for (const x of [bounds.min.x, bounds.max.x]) {
      for (const y of [bounds.min.y, bounds.max.y]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
          const corner = new THREE.Vector3(x, y, z).project(camera);
          assert.ok(Math.abs(corner.x) < 1 && Math.abs(corner.y) < 1 && Math.abs(corner.z) < 1,
            "the complete selection fits within the portrait viewport");
        }
      }
    }
    assert.ok(organLayer.visible && skinLayer.visible && viewer.lungModel.visible);
  };

  await viewer.setView(layers, kidneys.id, false);
  checkFocus(new THREE.Box3().setFromObject(viewer.highlight));
  const pairedDistance = controls.getDistance();

  await viewer.setView(layers, kidneys.nodes[0], false);
  checkFocus(new THREE.Box3().setFromObject(viewer.highlight));
  assert.ok(controls.getDistance() < pairedDistance);

  await viewer.setView(layers, "lungs", false);
  checkFocus(new THREE.Box3().setFromObject(viewer.lungModel));

  await viewer.setView([], "lungs", false);
  viewer.reset();
  const position = camera.position.clone();
  viewer.focusSelected();
  assert.ok(camera.position.distanceTo(position) < 1e-8, "a hidden structure leaves the camera unchanged");
  assert.ok(controls.target.distanceTo(wholeCenter) < 1e-8);
  assert.ok(Math.abs(controls.getDistance() - wholeDistance) < 1e-8);
});

test("a stale lazy layer stays hidden and a failed layer can be retried", async (context) => {
  const viewer = mountViewer(context);
  const pendingNerves = Promise.withResolvers();
  let skeletonAttempts = 0;
  context.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.signal, viewer.request.signal);
    if (url === bodyLayerUrl("nerves")) await pendingNerves.promise;
    if (url === bodyLayerUrl("skeleton") && skeletonAttempts++ === 0) return new Response(null, { status: 503 });
    return localAsset(url);
  });

  const stale = viewer.setView(["nerves"], "spinal_cord", false);
  await viewer.setView([], null, false);
  pendingNerves.resolve();
  await stale;
  assert.equal(viewer.selected, null);
  assert.ok(!viewer.geometryLayers.get("nerves").mesh.visible);

  await assert.rejects(viewer.setView(["skeleton"], "skull", false), /Body layer could not be loaded/);
  assert.ok(!viewer.geometryLayers.has("skeleton") && !viewer.incomingLayers.has("skeleton"));
  assert.equal(viewer.selected, null);
  await viewer.setView(["skeleton"], "skull", false);
  assert.equal(skeletonAttempts, 2);
  assert.ok(viewer.geometryLayers.get("skeleton").mesh.visible);
  assert.equal(viewer.selected, "skull");
});

test("the body atlas has English and Hindi labels and mappings to all nine existing organ lessons", async () => {
  assert.equal(new Set(bodyStructures.map(({ id }) => id)).size, bodyStructures.length);
  const lessonStructures = bodyStructures.filter(({ lesson }) => lesson);
  assert.deepEqual(lessonStructures.map(({ lesson }) => lesson).sort(), [...organIds].sort());
  for (const { id, lesson } of lessonStructures) assert.equal(id, lesson);

  for (const code of ["en", "hi"]) {
    const { organs } = await getDictionary(code);
    for (const structure of bodyStructures) {
      const name = getBodyLabel(structure, code, organs);
      if (structure.lesson) assert.equal(name, organs[structure.lesson].name);
      assert.match(name, code === "hi" ? /\p{Script=Devanagari}/u : /[a-z]/i, structure.id);
    }
  }
});
