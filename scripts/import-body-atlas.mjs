/** Repack a staged ImliStack male atlas without changing its geometry.
 *  Usage: node scripts/import-body-atlas.mjs [source-directory]
 */
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { constants, gunzipSync, gzipSync } from "node:zlib";
import { MeshoptEncoder } from "meshoptimizer/encoder";

const source = resolve(process.argv[2] ?? fileURLToPath(new URL("../work/imlistack-source/", import.meta.url)));
const output = fileURLToPath(new URL("../public/body-atlas/", import.meta.url));
const dataFile = fileURLToPath(new URL("../app/lib/body-atlas-data.json", import.meta.url));
const [atlas, revisionInfo] = await Promise.all(
  ["atlas.json", "revision.json"].map(async (name) => JSON.parse(await readFile(join(source, name), "utf8"))),
);
const { sha: revision } = revisionInfo;
const { chunks, parts, concepts } = atlas;
const positionsStride = 3 * Float32Array.BYTES_PER_ELEMENT;
const normalsStride = 3 * Int16Array.BYTES_PER_ELEMENT;
const indexStride = Uint32Array.BYTES_PER_ELEMENT;
const alignIndices = (byteLength) => Math.ceil(byteLength / indexStride) * indexStride;
const positiveInteger = (value) => Number.isSafeInteger(value) && value > 0;
await MeshoptEncoder.ready;

assert(typeof revision === "string" && /^[a-f0-9]{40}$/.test(revision), "Missing source revision SHA");
assert(Array.isArray(chunks) && chunks.length > 0, "Missing source chunks");
assert(Array.isArray(parts) && parts.length > 0, "Missing source meshes");
assert(Array.isArray(concepts), "Missing source concepts");

const byConcept = new Map(concepts.map(({ id, elements }) => [id, elements]));
function meshIds(...conceptIds) {
  return new Set(conceptIds.flatMap((id) => {
    const elements = byConcept.get(id);
    assert(Array.isArray(elements) && elements.length > 0, `Missing elements for ${id}`);
    return elements;
  }));
}
const brain = meshIds("FMA50801");
const lungAirways = meshIds("FMA7309", "FMA7310", "FMA7394", "FMA7409");
// Hepatovenous territories are liver tissue even though the source classifies them as venous.
const liverTissue = new Set(["FJ1858", "FJ2409", "FJ2818", "FJ2819", "FJ2820", "FJ2821", "FJ2822", "FJ2823", "FJ2824"]);
const papillaryMuscles = new Set(["FJ2418", "FJ2419", "FJ2429", "FJ2430", "FJ2437"]);
const shoulderMuscles = new Set(["FJ1504", "FJ1504M", "FJ1532", "FJ1532M"]);
const wristRetinacula = new Set(["FJ1471", "FJ1471M"]);

const buffers = await Promise.all(chunks.map(async (chunk, index) => {
  const name = `body-${index}.bin.gz`;
  assert.equal(chunk.gzip, `/models/${name}`, "Unexpected source chunk path");
  assert(positiveInteger(chunk.bytes), `Invalid decoded length for ${name}`);
  const compressed = await readFile(join(source, name));
  assert.equal(compressed.length, chunk.gzipBytes, `Unexpected compressed length for ${name}`);
  const decoded = gunzipSync(compressed, { maxOutputLength: chunk.bytes });
  assert.equal(decoded.length, chunk.bytes, `Unexpected decoded length for ${name}`);
  return decoded;
}));

const layerBySystem = {
  skeletal: "skeleton", connective: "skeleton", muscular: "muscles",
  arterial: "vessels", venous: "vessels", nervous: "nerves", integumentary: "skin",
};
const grouped = { organs: [], skeleton: [], muscles: [], vessels: [], nerves: [], skin: [] };
const ids = new Set();

for (const part of parts) {
  const { id, name, system, chunk, positions, normals, indices, vertexCount, indexCount } = part;
  assert(typeof id === "string" && id.length > 0 && !ids.has(id), `Missing or duplicate mesh ID ${id}`);
  assert(typeof name === "string" && name.length > 0 && typeof system === "string" && system.length > 0, `Invalid metadata for ${id}`);
  assert(Number.isInteger(chunk) && chunk >= 0 && chunk < buffers.length, `Invalid source chunk for ${id}`);
  assert(positiveInteger(vertexCount) && positiveInteger(indexCount) && indexCount % 3 === 0, `Invalid mesh counts for ${id}`);
  assert(Number.isSafeInteger(positions) && positions >= 0 && positions % indexStride === 0, `Unaligned positions for ${id}`);
  assert(normals === positions + vertexCount * positionsStride, `Invalid normal stride for ${id}`);
  assert(indices === alignIndices(normals + vertexCount * normalsStride), `Invalid index stride for ${id}`);
  assert(indices + indexCount * indexStride <= buffers[chunk].length, `Truncated mesh ${id}`);
  assert(part.bounds?.length === 2 && part.bounds.every((corner) => corner.length === 3 && corner.every(Number.isFinite)), `Invalid bounds for ${id}`);
  assert(part.bounds[0].every((value, axis) => value <= part.bounds[1][axis]), `Reversed bounds for ${id}`);
  ids.add(id);
  const layer = Object.hasOwn(layerBySystem, system) ? layerBySystem[system] : "organs";
  const isOrganTissue = (layer === "nerves" && brain.has(id)) || liverTissue.has(id) || papillaryMuscles.has(id);
  let displayLayer = layer;
  if (isOrganTissue) displayLayer = "organs";
  else if (shoulderMuscles.has(id)) displayLayer = "muscles";
  else if (wristRetinacula.has(id)) displayLayer = "skeleton";
  grouped[displayLayer].push(part);
}

function pack(layerParts) {
  const vertexCount = layerParts.reduce((sum, part) => sum + part.vertexCount, 0);
  const indexCount = layerParts.reduce((sum, part) => sum + part.indexCount, 0);
  assert(vertexCount <= 0xffff_ffff, "Layer exceeds the range of its Uint32 indices");
  const packedPositions = Buffer.alloc(vertexCount * positionsStride);
  const packedNormals = Buffer.alloc(vertexCount * normalsStride);
  const packedIndices = Buffer.alloc(indexCount * indexStride);
  let vertexStart = 0;
  let indexStart = 0;
  const records = layerParts.map((part) => {
    const { id, name, system, vertexCount, indexCount } = part;
    const input = buffers[part.chunk];
    const indices = new Uint32Array(indexCount);
    for (let index = 0; index < indexCount; index++) {
      const sourceIndex = input.readUInt32LE(part.indices + index * indexStride);
      assert(sourceIndex < vertexCount, `Index outside mesh ${id}`);
      indices[index] = sourceIndex;
    }
    // Keep every part contiguous, but make adjacent triangles reuse vertices
    // in the GPU's cache. No coordinates, normals or triangles are removed.
    const [remap, used] = MeshoptEncoder.reorderMesh(indices, true, true);
    let unused = used;
    for (let index = 0; index < vertexCount; index++) {
      const mapped = remap[index];
      const destination = vertexStart + (mapped === undefined || mapped === 0xffffffff ? unused++ : mapped);
      const vertexOffset = part.positions + index * positionsStride;
      const normalOffset = part.normals + index * normalsStride;
      input.copy(packedPositions, destination * positionsStride, vertexOffset, vertexOffset + positionsStride);
      input.copy(packedNormals, destination * normalsStride, normalOffset, normalOffset + normalsStride);
    }
    for (let index = 0; index < indexCount; index++) {
      packedIndices.writeUInt32LE(vertexStart + indices[index], (indexStart + index) * indexStride);
    }
    const record = { id, name, system, vertexStart, vertexCount, indexStart, indexCount, bounds: part.bounds.flat() };
    if (system === "respiratory" && lungAirways.has(id)) record.coveredByLungs = true;
    vertexStart += vertexCount;
    indexStart += indexCount;
    return record;
  });
  const positions = MeshoptEncoder.encodeVertexBufferLevel(packedPositions, vertexCount, positionsStride, 3, 1);
  const indices = MeshoptEncoder.encodeIndexBuffer(packedIndices, indexCount, indexStride);
  const header = Buffer.alloc(12);
  header.write("BAM1");
  header.writeUInt32LE(positions.length, 4);
  header.writeUInt32LE(indices.length, 8);
  return {
    layer: { vertexCount, indexCount, parts: records },
    gzip: gzipSync(Buffer.concat([header, positions, packedNormals, indices]), { level: constants.Z_BEST_COMPRESSION }),
  };
}

const packed = Object.entries(grouped).map(([name, layerParts]) => ({ name, ...pack(layerParts) }));
await mkdir(output, { recursive: true });
await Promise.all(packed.map(({ name, gzip }) => writeFile(join(output, `${name}.bin.gz`), gzip)));
const layers = Object.fromEntries(packed.map(({ name, layer }) => [name, layer]));
await writeFile(dataFile, JSON.stringify({ revision, layers }) + "\n");
for (const { name, layer, gzip } of packed) {
  console.log(`${name}: ${layer.parts.length} meshes, ${gzip.length.toLocaleString("en-US")} gzip bytes`);
}
