// Binary GLTF (GLB) & JSON GLTF Parser, Hierarchy Inspector & Particle Surface Sampler
// Extracts meshes, materials, nodes, component IDs, and generates GPU particle buffers.

export class GLTFImporter {
  /**
   * Parse an ArrayBuffer containing either a .glb (binary) or JSON .gltf.
   * Returns parsed scene hierarchy, normalized mesh primitives, and component groups.
   */
  static parse(arrayBuffer) {
    const dataView = new DataView(arrayBuffer);
    const magic = dataView.getUint32(0, true);
    let json = null;
    let binaryBuffer = null;

    if (magic === 0x46546C67) { // 'glTF' in little-endian
      const version = dataView.getUint32(4, true);
      const length = dataView.getUint32(8, true);
      if (version !== 2) throw new Error(`Unsupported GLTF version: ${version}. GLTF 2.0 required.`);

      let byteOffset = 12;
      while (byteOffset < length) {
        const chunkLength = dataView.getUint32(byteOffset, true);
        const chunkType = dataView.getUint32(byteOffset + 4, true);
        byteOffset += 8;

        if (chunkType === 0x4E4F534A) { // 'JSON'
          const jsonBytes = new Uint8Array(arrayBuffer, byteOffset, chunkLength);
          const jsonText = new TextDecoder().decode(jsonBytes);
          json = JSON.parse(jsonText);
        } else if (chunkType === 0x004E4942) { // 'BIN\0'
          binaryBuffer = arrayBuffer.slice(byteOffset, byteOffset + chunkLength);
        }
        byteOffset += chunkLength;
      }
    } else {
      // Plain text JSON glTF
      const jsonText = new TextDecoder().decode(arrayBuffer);
      json = JSON.parse(jsonText);
    }

    if (!json) throw new Error('Invalid GLTF: missing JSON chunk.');

    return this.processHierarchy(json, binaryBuffer);
  }

  /**
   * Process GLTF scene graph, extract primitives, and normalize transforms into unit globe.
   */
  static processHierarchy(gltf, binaryBuffer) {
    const buffers = [binaryBuffer];
    const components = [];
    const allVertices = [];
    const allIndices = [];

    const getBufferData = (accessorIndex) => {
      const accessor = gltf.accessors[accessorIndex];
      const bufferView = gltf.bufferViews[accessor.bufferView];
      const byteOffset = (bufferView.byteOffset || 0) + (accessor.byteOffset || 0);
      const count = accessor.count;

      const buffer = buffers[bufferView.buffer || 0];
      if (!buffer) return null;

      let typedArray = null;
      switch (accessor.componentType) {
        case 5126: // FLOAT
          typedArray = new Float32Array(buffer, byteOffset, count * this.getTypeElementCount(accessor.type));
          break;
        case 5123: // UNSIGNED_SHORT
          typedArray = new Uint16Array(buffer, byteOffset, count * this.getTypeElementCount(accessor.type));
          break;
        case 5125: // UNSIGNED_INT
          typedArray = new Uint32Array(buffer, byteOffset, count * this.getTypeElementCount(accessor.type));
          break;
        case 5121: // UNSIGNED_BYTE
          typedArray = new Uint8Array(buffer, byteOffset, count * this.getTypeElementCount(accessor.type));
          break;
        default:
          typedArray = new Float32Array(buffer, byteOffset, count * this.getTypeElementCount(accessor.type));
      }
      return typedArray;
    };

    // Traverse scene nodes
    const sceneIndex = gltf.scene || 0;
    const scene = gltf.scenes?.[sceneIndex] || { nodes: [] };
    const rootNodes = scene.nodes || [];

    let partCounter = 0;
    const processNode = (nodeIndex, parentTransform = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]) => {
      const node = gltf.nodes[nodeIndex];
      if (!node) return;

      const nodeName = node.name || `Component_${partCounter++}`;
      if (node.mesh !== undefined) {
        const mesh = gltf.meshes[node.mesh];
        const meshName = mesh.name || nodeName;

        for (const prim of mesh.primitives || []) {
          if (prim.attributes.POSITION === undefined) continue;
          const positions = getBufferData(prim.attributes.POSITION);
          const normals = prim.attributes.NORMAL !== undefined ? getBufferData(prim.attributes.NORMAL) : null;
          const indices = prim.indices !== undefined ? getBufferData(prim.indices) : null;

          // Material color
          let baseColor = [0.0, 0.9, 1.0]; // Default cyan
          if (prim.material !== undefined && gltf.materials?.[prim.material]) {
            const mat = gltf.materials[prim.material];
            const pbr = mat.pbrMetallicRoughness;
            if (pbr?.baseColorFactor) {
              baseColor = [pbr.baseColorFactor[0], pbr.baseColorFactor[1], pbr.baseColorFactor[2]];
            }
          }

          components.push({
            id: `part_${components.length}`,
            name: meshName,
            positions,
            normals,
            indices,
            color: baseColor
          });
        }
      }

      for (const childIndex of node.children || []) {
        processNode(childIndex);
      }
    };

    for (const nodeIdx of rootNodes) {
      processNode(nodeIdx);
    }

    return { components };
  }

  static getTypeElementCount(type) {
    switch (type) {
      case 'SCALAR': return 1;
      case 'VEC2': return 2;
      case 'VEC3': return 3;
      case 'VEC4': return 4;
      case 'MAT4': return 16;
      default: return 1;
    }
  }

  /**
   * Convert parsed components into a fully compatible VISION Model Definition
   * with target positions, explode offsets, component colors, and labels.
   */
  static convertToVisionModel(parsedModel, totalParticles = 200000, modelName = 'Imported Model') {
    const { components } = parsedModel;
    if (!components.length) throw new Error('No valid 3D geometry found in model.');

    // 1. Calculate combined bounding box and normalization scale
    let min = [Infinity, Infinity, Infinity];
    let max = [-Infinity, -Infinity, -Infinity];

    for (const comp of components) {
      const pos = comp.positions;
      for (let i = 0; i < pos.length; i += 3) {
        min[0] = Math.min(min[0], pos[i]);
        min[1] = Math.min(min[1], pos[i + 1]);
        min[2] = Math.min(min[2], pos[i + 2]);
        max[0] = Math.max(max[0], pos[i]);
        max[1] = Math.max(max[1], pos[i + 1]);
        max[2] = Math.max(max[2], pos[i + 2]);
      }
    }

    const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    const extent = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) || 1.0;
    const scale = 1.6 / extent; // Scale to fit comfortably inside unit globe (radius ~0.85)

    // 2. Calculate surface area per component for proportional particle allocation
    let totalArea = 0;
    const compAreas = components.map((comp) => {
      let area = 0;
      const pos = comp.positions;
      const ind = comp.indices;
      const numTris = ind ? ind.length / 3 : pos.length / 9;

      for (let t = 0; t < numTris; t++) {
        let i0 = t * 3, i1 = t * 3 + 1, i2 = t * 3 + 2;
        if (ind) { i0 = ind[i0]; i1 = ind[i1]; i2 = ind[i2]; }

        const ax = pos[i0 * 3], ay = pos[i0 * 3 + 1], az = pos[i0 * 3 + 2];
        const bx = pos[i1 * 3], by = pos[i1 * 3 + 1], bz = pos[i1 * 3 + 2];
        const cx = pos[i2 * 3], cy = pos[i2 * 3 + 1], cz = pos[i2 * 3 + 2];

        // Cross product of (b-a) x (c-a)
        const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
        const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
        const crx = e1y * e2z - e1z * e2y;
        const cry = e1z * e2x - e1x * e2z;
        const crz = e1x * e2y - e1y * e2x;
        area += 0.5 * Math.hypot(crx, cry, crz);
      }
      totalArea += area;
      return area;
    });

    // 3. Sample surface points
    const target = new Float32Array(totalParticles * 3);
    const offset = new Float32Array(totalParticles * 4);
    const tint = new Float32Array(totalParticles * 3);
    const pick = new Float32Array(totalParticles);
    const labels = [];
    const groups = [];

    let pOffset = 0;
    components.forEach((comp, ci) => {
      const pCount = ci === components.length - 1
        ? totalParticles - pOffset
        : Math.round((compAreas[ci] / (totalArea || 1.0)) * totalParticles);

      if (pCount <= 0) return;

      const compColor = comp.color || [0.0, 0.9, 1.0];
      const pos = comp.positions;
      const ind = comp.indices;
      const numTris = ind ? ind.length / 3 : pos.length / 9;

      // Centroid for explode offset calculation
      let sum = [0, 0, 0];
      let vCount = pos.length / 3;
      for (let i = 0; i < pos.length; i += 3) {
        sum[0] += (pos[i] - center[0]) * scale;
        sum[1] += (pos[i + 1] - center[1]) * scale;
        sum[2] += (pos[i + 2] - center[2]) * scale;
      }
      const centroid = [sum[0] / vCount, sum[1] / vCount, sum[2] / vCount];
      const exLen = Math.hypot(centroid[0], centroid[1], centroid[2]) || 1.0;
      const exDir = [centroid[0] / exLen * 0.8, centroid[1] / exLen * 0.8, centroid[2] / exLen * 0.8];

      const labelIdx = labels.length;
      labels.push({
        label: comp.name,
        info: `High-fidelity 3D Component: ${comp.name}`,
        color: compColor,
        count: pCount,
        stage: 0,
        centroid,
        offset: exDir
      });
      groups.push(comp.name);

      for (let p = 0; p < pCount; p++) {
        const triIdx = Math.floor(Math.random() * numTris);
        let i0 = triIdx * 3, i1 = triIdx * 3 + 1, i2 = triIdx * 3 + 2;
        if (ind) { i0 = ind[i0]; i1 = ind[i1]; i2 = ind[i2]; }

        // Uniform barycentric coordinates
        const u = Math.random(), v = Math.random();
        const su = Math.sqrt(u);
        const b0 = 1 - su, b1 = v * su, b2 = 1 - b0 - b1;

        const px = b0 * pos[i0 * 3] + b1 * pos[i1 * 3] + b2 * pos[i2 * 3];
        const py = b0 * pos[i0 * 3 + 1] + b1 * pos[i1 * 3 + 1] + b2 * pos[i2 * 3 + 1];
        const pz = b0 * pos[i0 * 3 + 2] + b1 * pos[i1 * 3 + 2] + b2 * pos[i2 * 3 + 2];

        const idx = pOffset + p;
        const j = idx * 3;
        const o = idx * 4;

        target[j] = (px - center[0]) * scale;
        target[j + 1] = (py - center[1]) * scale;
        target[j + 2] = (pz - center[2]) * scale;

        offset[o] = exDir[0];
        offset[o + 1] = exDir[1];
        offset[o + 2] = exDir[2];
        offset[o + 3] = 0; // stage

        tint[j] = compColor[0];
        tint[j + 1] = compColor[1];
        tint[j + 2] = compColor[2];

        pick[idx] = labelIdx;
      }
      pOffset += pCount;
    });

    const meshData = GLTFImporter.extractMeshData(parsedModel);

    return {
      name: modelName,
      kind: 'machine',
      category: 'Imported',
      n: totalParticles,
      target,
      offset,
      tint,
      pick,
      labels,
      groups,
      fitScale: 1.0,
      exCenter: [0, 0, 0],
      meshData
    };
  }

  static extractMeshData(parsedModel) {
    const { components } = parsedModel;
    if (!components.length) return null;

    let min = [Infinity, Infinity, Infinity];
    let max = [-Infinity, -Infinity, -Infinity];
    for (const comp of components) {
      const pos = comp.positions;
      for (let i = 0; i < pos.length; i += 3) {
        min[0] = Math.min(min[0], pos[i]);
        min[1] = Math.min(min[1], pos[i + 1]);
        min[2] = Math.min(min[2], pos[i + 2]);
        max[0] = Math.max(max[0], pos[i]);
        max[1] = Math.max(max[1], pos[i + 1]);
        max[2] = Math.max(max[2], pos[i + 2]);
      }
    }
    const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    const extent = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) || 1.0;
    const scale = 1.6 / extent;

    let totalVertices = 0;
    let totalIndices = 0;
    for (const comp of components) {
      totalVertices += comp.positions.length / 3;
      if (comp.indices) totalIndices += comp.indices.length;
    }

    const vertexBuffer = new Float32Array(totalVertices * 13);
    const indexBuffer = totalIndices > 0 ? new Uint32Array(totalIndices) : null;

    let vCursor = 0;
    let iCursor = 0;
    let vertexBase = 0;

    components.forEach((comp, partId) => {
      const pos = comp.positions;
      const norm = comp.normals;
      const col = comp.color || [0.0, 0.9, 1.0];
      const count = pos.length / 3;

      let sum = [0, 0, 0];
      for (let i = 0; i < pos.length; i += 3) {
        sum[0] += (pos[i] - center[0]) * scale;
        sum[1] += (pos[i + 1] - center[1]) * scale;
        sum[2] += (pos[i + 2] - center[2]) * scale;
      }
      const centroid = [sum[0] / count, sum[1] / count, sum[2] / count];
      const exLen = Math.hypot(centroid[0], centroid[1], centroid[2]) || 1.0;
      const exDir = [centroid[0] / exLen * 0.8, centroid[1] / exLen * 0.8, centroid[2] / exLen * 0.8];

      for (let i = 0; i < count; i++) {
        const vi = i * 3;
        const out = vCursor * 13;
        vertexBuffer[out] = (pos[vi] - center[0]) * scale;
        vertexBuffer[out + 1] = (pos[vi + 1] - center[1]) * scale;
        vertexBuffer[out + 2] = (pos[vi + 2] - center[2]) * scale;
        if (norm && norm.length > vi + 2) {
          vertexBuffer[out + 3] = norm[vi];
          vertexBuffer[out + 4] = norm[vi + 1];
          vertexBuffer[out + 5] = norm[vi + 2];
        } else {
          vertexBuffer[out + 3] = 0; vertexBuffer[out + 4] = 1; vertexBuffer[out + 5] = 0;
        }
        vertexBuffer[out + 6] = col[0];
        vertexBuffer[out + 7] = col[1];
        vertexBuffer[out + 8] = col[2];
        vertexBuffer[out + 9] = exDir[0];
        vertexBuffer[out + 10] = exDir[1];
        vertexBuffer[out + 11] = exDir[2];
        vertexBuffer[out + 12] = partId;
        vCursor++;
      }

      if (comp.indices && indexBuffer) {
        for (let j = 0; j < comp.indices.length; j++) {
          indexBuffer[iCursor++] = vertexBase + comp.indices[j];
        }
      }
      vertexBase += count;
    });

    return { vertices: vertexBuffer, indices: indexBuffer };
  }
}
