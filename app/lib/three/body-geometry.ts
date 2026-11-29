import * as THREE from "three";
import { bodyStructures, type BodyLayer } from "../body-anatomy";
import { getBodyParts, loadBodyLayer, type BodyPart } from "../body-atlas-model";

export type StructureMesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

export type BodyGeometryLayer = {
  mesh: StructureMesh;
  position: THREE.BufferAttribute;
  normal: THREE.BufferAttribute;
  color: THREE.BufferAttribute;
  index: THREE.BufferAttribute;
  parts: { part: BodyPart; bounds: THREE.Box3 }[];
};

const layerColors: Record<BodyLayer, number> = {
  organs: 0xb56b63,
  skeleton: 0xe6d6ba,
  muscles: 0xa34e47,
  vessels: 0xa14849,
  nerves: 0xc9a873,
  skin: 0xd29b7c,
};

const organColors: Record<string, number> = {
  heart: 0x9c443e,
  brain: 0xd5a394,
  eyeball: 0xeee3cf,
  liver: 0x8a453b,
  kidneys: 0xa65c48,
  pancreas: 0xc79a63,
  stomach: 0xc38272,
  intestine: 0xb37564,
  spleen: 0x8b5460,
  gallbladder: 0x81916b,
  trachea: 0xd2b59a,
  bronchi: 0xc4a387,
};

const colorByPart = new Map(
  bodyStructures.flatMap(({ id, nodes }) => {
    const color = organColors[id];
    return color === undefined ? [] : nodes.map((key) => [key, color] as const);
  }),
);

export function partBounds(part: BodyPart) {
  return new THREE.Box3(
    new THREE.Vector3().fromArray(part.bounds),
    new THREE.Vector3().fromArray(part.bounds, 3),
  );
}

export function visibleInOverview(part: BodyPart) {
  // The parenchyma and whole pancreas surfaces are nearly coincident.
  return !part.coveredByLungs && part.id !== "FJ2629";
}

function shadedMaterial(layer: BodyLayer) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: layer === "skeleton" ? 0.83 : 0.64,
    transparent: layer === "skin",
    depthWrite: layer !== "skin",
    opacity: layer === "skin" ? 0.17 : 1,
  });
  if (layer === "organs" || layer === "muscles") {
    // Fine pigment variation follows the reference mesh in body coordinates.
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = "varying vec3 bodyPoint;\n" + shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nbodyPoint = transformed;",
      );
      shader.fragmentShader = "varying vec3 bodyPoint;\n" + shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         vec3 bodyGrainPoint = bodyPoint * 190.0;
         float bodyGrain = sin(bodyGrainPoint.x + sin(bodyGrainPoint.z * 0.83)) * sin(bodyGrainPoint.y * 1.51 + bodyGrainPoint.z * 0.74);
         diffuseColor.rgb *= 1.0 + bodyGrain * 0.046;`,
      );
    };
  }
  return material;
}

export async function createBodyGeometryLayer(layer: BodyLayer, signal: AbortSignal): Promise<BodyGeometryLayer> {
  const { positions, normals, indices } = await loadBodyLayer(layer, signal);
  const parts = getBodyParts(layer);
  const colors = new Uint8Array(positions.length);
  const color = new THREE.Color();
  for (const part of parts) {
    const tint = layer === "vessels" && part.system === "venous"
      ? 0x666e8b
      : colorByPart.get(part.id) ?? layerColors[layer];
    color.setHex(tint);
    const red = Math.round(color.r * 255), green = Math.round(color.g * 255), blue = Math.round(color.b * 255);
    const end = (part.vertexStart + part.vertexCount) * 3;
    for (let i = part.vertexStart * 3; i < end; i += 3) {
      colors[i] = red;
      colors[i + 1] = green;
      colors[i + 2] = blue;
    }
  }

  // The textured lung specimen supplies the overview surfaces and upper
  // airways. Keep the reference branches available for individual teaching.
  const overviewParts = parts.filter(visibleInOverview);
  let overviewIndices = indices;
  if (overviewParts.length !== parts.length) {
    overviewIndices = new Uint32Array(overviewParts.reduce((count, part) => count + part.indexCount, 0));
    let offset = 0;
    for (const part of overviewParts) {
      overviewIndices.set(indices.subarray(part.indexStart, part.indexStart + part.indexCount), offset);
      offset += part.indexCount;
    }
  }

  const position = new THREE.BufferAttribute(positions, 3);
  const normal = new THREE.BufferAttribute(normals, 3, true);
  const vertexColors = new THREE.BufferAttribute(colors, 3, true);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", normal);
  geometry.setAttribute("color", vertexColors);
  geometry.setIndex(new THREE.BufferAttribute(overviewIndices, 1));
  const partGeometry = parts.map((part) => ({ part, bounds: partBounds(part) }));
  geometry.boundingBox = new THREE.Box3();
  for (const { bounds } of partGeometry) geometry.boundingBox.union(bounds);
  geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mesh = new THREE.Mesh(geometry, shadedMaterial(layer));
  mesh.name = layer;
  mesh.renderOrder = layer === "skin" ? 2 : 0;
  mesh.visible = false;
  return {
    mesh, position, normal, color: vertexColors,
    index: new THREE.BufferAttribute(indices, 1),
    parts: partGeometry,
  };
}

/** Copy only the selected vertices so disposing a highlight does not evict
 * the large vertex buffers still in use by the overview layer. */
export function createSelection(layer: BodyGeometryLayer, parts: readonly BodyPart[], isolated: boolean): StructureMesh {
  const vertexCount = parts.reduce((count, part) => count + part.vertexCount, 0);
  const indexCount = parts.reduce((count, part) => count + part.indexCount, 0);
  const position = new Float32Array(vertexCount * 3);
  const normal = new Int16Array(vertexCount * 3);
  const color = new Uint8Array(vertexCount * 3);
  const index = new Uint32Array(indexCount);
  let vertexOffset = 0;
  let indexOffset = 0;
  for (const part of parts) {
    const start = part.vertexStart * 3;
    const end = start + part.vertexCount * 3;
    position.set((layer.position.array as Float32Array).subarray(start, end), vertexOffset * 3);
    normal.set((layer.normal.array as Int16Array).subarray(start, end), vertexOffset * 3);
    color.set((layer.color.array as Uint8Array).subarray(start, end), vertexOffset * 3);
    for (let i = 0; i < part.indexCount; i += 1) {
      index[indexOffset + i] = layer.index.getX(part.indexStart + i) - part.vertexStart + vertexOffset;
    }
    vertexOffset += part.vertexCount;
    indexOffset += part.indexCount;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3, true));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3, true));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  const material = shadedMaterial(parts[0].layer);
  material.transparent = false;
  material.depthWrite = true;
  material.opacity = 1;
  material.emissive.setHex(0xb04833);
  material.emissiveIntensity = isolated ? 0.07 : 0.24;
  material.polygonOffset = !isolated;
  material.polygonOffsetFactor = -1;
  material.polygonOffsetUnits = -2;
  return new THREE.Mesh(geometry, material);
}
