// Realistic 3D Triangle Mesh Builder for VISION Engine
// Converts 3D component geometry into genuine triangle mesh buffers (vertices + indices)
// Layout: pos(3) + normal(3) + color(3) + offset(3) + part_id(1) = 13 floats per vertex.

export class MeshBuilder {
  /**
   * Build complete 3D triangle mesh data from model groups, points, and labels.
   */
  static buildFromModel(model) {
    const { target, groups, group, labels, def, n } = model;
    if (!target || target.length === 0) return null;

    if (def?.kind === 'wonder') {
      return this.buildWonderMesh(target, def.color || [0.9, 0.8, 0.6]);
    }

    // Machine / Anatomy / Biology / Vehicle / Engine models with segmented components
    const numComponents = groups ? groups.length : 1;
    const compPoints = Array.from({ length: numComponents }, () => []);

    // Partition points into components
    for (let i = 0; i < n; i++) {
      const gi = group ? group[i] : 0;
      if (gi < numComponents) {
        compPoints[gi].push(i);
      }
    }

    const allVertices = [];
    const allIndices = [];
    let vertexBase = 0;

    // Build triangle surface mesh for each component
    for (let gi = 0; gi < numComponents; gi++) {
      const ptIndices = compPoints[gi];
      if (ptIndices.length < 4) continue;

      const gColor = groups?.[gi]?.color || [0.2, 0.8, 1.0];
      const gOffset = groups?.[gi]?.offset || [0, 0, 0];
      const partId = gi;

      // 1. Calculate centroid
      let cx = 0, cy = 0, cz = 0;
      const count = ptIndices.length;
      for (let k = 0; k < count; k++) {
        const j = ptIndices[k] * 3;
        cx += target[j];
        cy += target[j + 1];
        cz += target[j + 2];
      }
      cx /= count; cy /= count; cz /= count;

      // 2. Build vertices with outward normals
      const compVertexStart = vertexBase;
      for (let k = 0; k < count; k++) {
        const j = ptIndices[k] * 3;
        const px = target[j];
        const py = target[j + 1];
        const pz = target[j + 2];

        // Normal pointing outward from centroid
        let nx = px - cx;
        let ny = py - cy;
        let nz = pz - cz;
        const nlen = Math.hypot(nx, ny, nz) || 1.0;
        nx /= nlen; ny /= nlen; nz /= nlen;

        // 13 floats per vertex
        allVertices.push(
          px, py, pz,             // pos
          nx, ny, nz,             // normal
          gColor[0], gColor[1], gColor[2], // color
          gOffset[0], gOffset[1], gOffset[2], // explode offset
          partId                  // part ID
        );
      }

      // 3. Connect points into triangle mesh faces
      // Cluster points into height bands and triangulate adjacent bands
      const sortedByY = ptIndices
        .map((pIdx, localIdx) => ({ localIdx, y: target[pIdx * 3 + 1] }))
        .sort((a, b) => a.y - b.y);

      const step = 6;
      for (let i = 0; i + step < sortedByY.length; i += 3) {
        const i0 = compVertexStart + sortedByY[i].localIdx;
        const i1 = compVertexStart + sortedByY[i + 1].localIdx;
        const i2 = compVertexStart + sortedByY[i + 2].localIdx;
        const i3 = compVertexStart + sortedByY[i + step].localIdx;

        // Two triangles forming a quad
        allIndices.push(i0, i1, i2);
        if (i + step + 1 < sortedByY.length) {
          const i4 = compVertexStart + sortedByY[i + step + 1].localIdx;
          allIndices.push(i1, i3, i4);
        }
      }

      vertexBase += count;
    }

    return {
      vertices: new Float32Array(allVertices),
      indices: new Uint32Array(allIndices),
    };
  }

  static buildWonderMesh(target, color) {
    const count = target.length / 3;
    const vertices = new Float32Array(count * 13);
    const indices = [];

    // Calculate centroid
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < count; i++) {
      cx += target[i * 3];
      cy += target[i * 3 + 1];
      cz += target[i * 3 + 2];
    }
    cx /= count; cy /= count; cz /= count;

    for (let i = 0; i < count; i++) {
      const j = i * 3;
      const o = i * 13;
      const px = target[j], py = target[j + 1], pz = target[j + 2];

      let nx = px - cx, ny = py - cy, nz = pz - cz;
      const nlen = Math.hypot(nx, ny, nz) || 1.0;
      nx /= nlen; ny /= nlen; nz /= nlen;

      vertices[o] = px; vertices[o + 1] = py; vertices[o + 2] = pz;
      vertices[o + 3] = nx; vertices[o + 4] = ny; vertices[o + 5] = nz;
      vertices[o + 6] = color[0]; vertices[o + 7] = color[1]; vertices[o + 8] = color[2];
      vertices[o + 9] = 0; vertices[o + 10] = 0; vertices[o + 11] = 0;
      vertices[o + 12] = 0; // part ID 0
    }

    // Connect surface points
    for (let i = 0; i + 3 < count; i += 3) {
      indices.push(i, i + 1, i + 2);
    }

    return {
      vertices,
      indices: new Uint32Array(indices),
    };
  }

  /**
   * Export genuine, standard binary glTF (GLB 2.0) file from meshData.
   * Fully loadable by Three.js GLTFLoader, Blender, Windows 3D Viewer, and WebGL2.
   */
  static createGLB(meshData, modelName = 'VISION_Model') {
    if (!meshData || !meshData.vertices || !meshData.indices) return null;

    const vertCount = meshData.vertices.length / 13;
    const indCount = meshData.indices.length;

    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);

    let minPos = [Infinity, Infinity, Infinity];
    let maxPos = [-Infinity, -Infinity, -Infinity];

    for (let i = 0; i < vertCount; i++) {
      const src = i * 13;
      const dst = i * 3;

      const px = meshData.vertices[src];
      const py = meshData.vertices[src + 1];
      const pz = meshData.vertices[src + 2];

      positions[dst] = px; positions[dst + 1] = py; positions[dst + 2] = pz;
      normals[dst] = meshData.vertices[src + 3];
      normals[dst + 1] = meshData.vertices[src + 4];
      normals[dst + 2] = meshData.vertices[src + 5];
      colors[dst] = meshData.vertices[src + 6];
      colors[dst + 1] = meshData.vertices[src + 7];
      colors[dst + 2] = meshData.vertices[src + 8];

      minPos[0] = Math.min(minPos[0], px);
      minPos[1] = Math.min(minPos[1], py);
      minPos[2] = Math.min(minPos[2], pz);
      maxPos[0] = Math.max(maxPos[0], px);
      maxPos[1] = Math.max(maxPos[1], py);
      maxPos[2] = Math.max(maxPos[2], pz);
    }

    const indices = meshData.indices;

    const indBytes = indices.byteLength;
    const posBytes = positions.byteLength;
    const normBytes = normals.byteLength;
    const colBytes = colors.byteLength;

    const totalBinLength = indBytes + posBytes + normBytes + colBytes;
    const binBuffer = new Uint8Array(totalBinLength);

    binBuffer.set(new Uint8Array(indices.buffer), 0);
    binBuffer.set(new Uint8Array(positions.buffer), indBytes);
    binBuffer.set(new Uint8Array(normals.buffer), indBytes + posBytes);
    binBuffer.set(new Uint8Array(colors.buffer), indBytes + posBytes + normBytes);

    const gltf = {
      asset: { version: '2.0', generator: 'VISION 3D Engine' },
      scene: 0,
      scenes: [{ name: 'Scene', nodes: [0] }],
      nodes: [{ name: modelName, mesh: 0 }],
      meshes: [{
        name: modelName,
        primitives: [{
          attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 },
          indices: 3,
          material: 0,
        }],
      }],
      materials: [{
        name: 'VISION_Material',
        pbrMetallicRoughness: {
          baseColorFactor: [1.0, 1.0, 1.0, 1.0],
          metallicFactor: 0.15,
          roughnessFactor: 0.35,
        },
      }],
      accessors: [
        {
          bufferView: 1,
          byteOffset: 0,
          componentType: 5126, // FLOAT
          count: vertCount,
          type: 'VEC3',
          min: minPos,
          max: maxPos,
        },
        {
          bufferView: 2,
          byteOffset: 0,
          componentType: 5126,
          count: vertCount,
          type: 'VEC3',
        },
        {
          bufferView: 3,
          byteOffset: 0,
          componentType: 5126,
          count: vertCount,
          type: 'VEC3',
        },
        {
          bufferView: 0,
          byteOffset: 0,
          componentType: 5125, // UNSIGNED_INT
          count: indCount,
          type: 'SCALAR',
        },
      ],
      bufferViews: [
        { buffer: 0, byteOffset: 0, byteLength: indBytes, target: 34963 },
        { buffer: 0, byteOffset: indBytes, byteLength: posBytes, target: 34962 },
        { buffer: 0, byteOffset: indBytes + posBytes, byteLength: normBytes, target: 34962 },
        { buffer: 0, byteOffset: indBytes + posBytes + normBytes, byteLength: colBytes, target: 34962 },
      ],
      buffers: [{ byteLength: totalBinLength }],
    };

    const jsonText = JSON.stringify(gltf);
    const jsonBytes = new TextEncoder().encode(jsonText);
    const jsonPadding = (4 - (jsonBytes.length % 4)) % 4;
    const jsonChunkLength = jsonBytes.length + jsonPadding;

    const binPadding = (4 - (totalBinLength % 4)) % 4;
    const binChunkLength = totalBinLength + binPadding;

    const totalGLBLength = 12 + (8 + jsonChunkLength) + (8 + binChunkLength);
    const glbBuffer = new ArrayBuffer(totalGLBLength);
    const dataView = new DataView(glbBuffer);

    // 12-byte header
    dataView.setUint32(0, 0x46546C67, true); // 'glTF'
    dataView.setUint32(4, 2, true);          // version 2
    dataView.setUint32(8, totalGLBLength, true);

    // JSON chunk header
    let offset = 12;
    dataView.setUint32(offset, jsonChunkLength, true);
    dataView.setUint32(offset + 4, 0x4E4F534A, true); // 'JSON'
    offset += 8;

    // JSON payload
    const glbUint8 = new Uint8Array(glbBuffer);
    glbUint8.set(jsonBytes, offset);
    offset += jsonBytes.length;
    for (let i = 0; i < jsonPadding; i++) glbUint8[offset++] = 0x20; // space pad

    // BIN chunk header
    dataView.setUint32(offset, binChunkLength, true);
    dataView.setUint32(offset + 4, 0x004E4942, true); // 'BIN\0'
    offset += 8;

    // BIN payload
    glbUint8.set(binBuffer, offset);
    offset += totalBinLength;
    for (let i = 0; i < binPadding; i++) glbUint8[offset++] = 0x00; // zero pad

    return glbBuffer;
  }
}
