import { bodyLayers, type BodyLayer } from "./body-anatomy";
import data from "./body-atlas-data.json";

type PartLayout = {
  id: string;
  name: string;
  system: string;
  vertexStart: number;
  vertexCount: number;
  indexStart: number;
  indexCount: number;
  bounds: number[];
  coveredByLungs?: boolean;
};

export type BodyPart = PartLayout & { layer: BodyLayer };

type LayerLayout = {
  vertexCount: number;
  indexCount: number;
  parts: PartLayout[];
};

const layout: Record<BodyLayer, LayerLayout> = data.layers;
const partsByLayer = new Map(bodyLayers.map((layer) => [
  layer, layout[layer].parts.map((part): BodyPart => ({ ...part, layer })),
]));
const partsById = new Map([...partsByLayer.values()].flatMap((parts) =>
  parts.map((part) => [part.id, part] as const),
));

export const bodyAtlasRevision = data.revision;

export function getBodyPart(id: string): BodyPart | undefined {
  return partsById.get(id);
}

export function getBodyParts(layer: BodyLayer): readonly BodyPart[] {
  return partsByLayer.get(layer) ?? [];
}

export function bodyLayerUrl(layer: BodyLayer) {
  return `/body-atlas/${layer}.bin.gz`;
}

export async function loadBodyLayer(layer: BodyLayer, signal: AbortSignal) {
  const response = await fetch(bodyLayerUrl(layer), { signal });
  if (!response.ok) throw new Error("Body layer could not be loaded");

  let decoded = await response.arrayBuffer();
  const magic = new Uint8Array(decoded, 0, Math.min(2, decoded.byteLength));
  // Static hosts may already decompress the asset based on Content-Encoding.
  if (magic[0] === 0x1f && magic[1] === 0x8b) {
    const compressed = new ReadableStream<BufferSource>({
      start(controller) {
        controller.enqueue(new Uint8Array(decoded));
        controller.close();
      },
    });
    decoded = await new Response(compressed.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  }
  signal.throwIfAborted();

  const { vertexCount, indexCount } = layout[layer];
  const coordinates = vertexCount * 3;
  const header = new DataView(decoded);
  // BAM1 stores meshopt positions and triangles around unmodified signed normals.
  if (decoded.byteLength >= 12 && header.getUint32(0) === 0x42414d31) {
    const headerSize = 12;
    const positionLength = header.getUint32(4, true);
    const indexLength = header.getUint32(8, true);
    const normalStart = headerSize + positionLength;
    const indexStart = normalStart + coordinates * Int16Array.BYTES_PER_ELEMENT;
    if (decoded.byteLength !== indexStart + indexLength) throw new Error("Unexpected packed body layer length");

    const { MeshoptDecoder } = await import("three/addons/libs/meshopt_decoder.module.js");
    await MeshoptDecoder.ready;
    signal.throwIfAborted();
    const positions = new Float32Array(coordinates);
    const normals = new Int16Array(coordinates);
    const indices = new Uint32Array(indexCount);
    MeshoptDecoder.decodeGltfBuffer(new Uint8Array(positions.buffer), vertexCount, 12,
      new Uint8Array(decoded, headerSize, positionLength), "ATTRIBUTES");
    new Uint8Array(normals.buffer).set(new Uint8Array(decoded, normalStart, normals.byteLength));
    MeshoptDecoder.decodeGltfBuffer(new Uint8Array(indices.buffer), indexCount, 4,
      new Uint8Array(decoded, indexStart, indexLength), "TRIANGLES");
    return { positions, normals, indices };
  }

  // Older static caches can still serve the original uncompressed layout.
  const normalOffset = coordinates * Float32Array.BYTES_PER_ELEMENT;
  const normalEnd = normalOffset + coordinates * Int16Array.BYTES_PER_ELEMENT;
  const indexOffset = Math.ceil(normalEnd / 4) * 4;
  if (decoded.byteLength !== indexOffset + indexCount * Uint32Array.BYTES_PER_ELEMENT) {
    throw new Error("Unexpected body layer length");
  }
  return {
    positions: new Float32Array(decoded, 0, coordinates),
    normals: new Int16Array(decoded, normalOffset, coordinates),
    indices: new Uint32Array(decoded, indexOffset, indexCount),
  };
}
