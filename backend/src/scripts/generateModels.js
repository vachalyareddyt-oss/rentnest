/**
 * Pure-Node glTF 2.0 binary (.glb) Realistic Architectural 3D Model Generator for RentNest.
 *
 * Generates 7 detailed architectural property archetypes with semantic PBR material names
 * so Three.js / React Three Fiber applies high-resolution procedural textures (plaster, stone,
 * brick, teak wood, terracotta tiles, asphalt road, lawn grass, physical glass, interior glow):
 *   1. budget_home.glb       — Modest Indian 2-storey 1BHK/2BHK residential building
 *   2. modern_apartment.glb  — 4-storey gated apartment tower with rooftop garden
 *   3. family_house.glb      — 2-storey independent family house with porch & interior
 *   4. luxury_villa.glb      — Contemporary villa with pool deck & landscaped garden
 *   5. studio_flat.glb       — Detailed furnished studio / PG interior cutaway
 *   6. commercial_space.glb  — Modern commercial office & retail building
 *   7. land_plot.glb         — Demarcated plot with compound wall, gate & 30ft road
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OUTPUT_DIRS = [
  path.resolve(__dirname, '../../uploads/models'),
  path.resolve(__dirname, '../../../frontend/public/models'),
];

class GLBBuilder {
  constructor() {
    this.materials = [];
    this.materialMap = new Map();
    this.parts = [];
  }

  material(name, rgba, metallic = 0.05, roughness = 0.8, alphaMode = 'OPAQUE', doubleSided = false) {
    if (this.materialMap.has(name)) return this.materialMap.get(name);
    const idx = this.materials.length;
    const mat = {
      name,
      pbrMetallicRoughness: {
        baseColorFactor: rgba,
        metallicFactor: metallic,
        roughnessFactor: roughness,
      },
      doubleSided,
    };
    if (alphaMode !== 'OPAQUE') mat.alphaMode = alphaMode;
    this.materials.push(mat);
    this.materialMap.set(name, idx);
    return idx;
  }

  box(name, cx, cy, cz, sx, sy, sz, matIndex) {
    const hx = sx / 2;
    const hy = sy / 2;
    const hz = sz / 2;
    const x0 = cx - hx;
    const x1 = cx + hx;
    const y0 = cy - hy;
    const y1 = cy + hy;
    const z0 = cz - hz;
    const z1 = cz + hz;

    const faces = [
      { n: [0, 0, 1], v: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] },
      { n: [0, 0, -1], v: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]] },
      { n: [1, 0, 0], v: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]] },
      { n: [-1, 0, 0], v: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]] },
      { n: [0, 1, 0], v: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]] },
      { n: [0, -1, 0], v: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]] },
    ];

    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    faces.forEach((f, fi) => {
      const base = fi * 4;
      // Scale UVs roughly to world units so procedural textures never stretch
      const dx = Math.hypot(f.v[1][0] - f.v[0][0], f.v[1][1] - f.v[0][1], f.v[1][2] - f.v[0][2]);
      const dy = Math.hypot(f.v[3][0] - f.v[0][0], f.v[3][1] - f.v[0][1], f.v[3][2] - f.v[0][2]);
      const uScale = Math.max(0.5, dx * 0.35);
      const vScale = Math.max(0.5, dy * 0.35);
      const faceUVs = [
        [0, 0],
        [uScale, 0],
        [uScale, vScale],
        [0, vScale],
      ];
      f.v.forEach((pt, vi) => {
        positions.push(pt[0], pt[1], pt[2]);
        normals.push(f.n[0], f.n[1], f.n[2]);
        uvs.push(faceUVs[vi][0], faceUVs[vi][1]);
      });
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });

    this.parts.push({ name, positions, normals, uvs, indices, materialIndex: matIndex });
  }

  cylinder(name, cx, cyBottom, cz, radiusTop, radiusBottom, height, segments, matIndex) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      positions.push(cx + cos * radiusBottom, cyBottom, cz + sin * radiusBottom);
      normals.push(cos, 0, sin);
      uvs.push(u, 0);

      positions.push(cx + cos * radiusTop, cyBottom + height, cz + sin * radiusTop);
      normals.push(cos, 0, sin);
      uvs.push(u, 1);
    }

    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }

    const topCenterIdx = positions.length / 3;
    positions.push(cx, cyBottom + height, cz);
    normals.push(0, 1, 0);
    uvs.push(0.5, 0.5);
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      positions.push(cx + Math.cos(theta) * radiusTop, cyBottom + height, cz + Math.sin(theta) * radiusTop);
      normals.push(0, 1, 0);
      uvs.push(0.5 + Math.cos(theta) * 0.5, 0.5 + Math.sin(theta) * 0.5);
    }
    for (let i = 0; i < segments; i++) {
      indices.push(topCenterIdx, topCenterIdx + 1 + i + 1, topCenterIdx + 1 + i);
    }

    this.parts.push({ name, positions, normals, uvs, indices, materialIndex: matIndex });
  }

  // Realistic layered architectural tree
  tree(prefix, x, z, trunkMat, leafMat, scale = 1, baseY = 0.05) {
    this.cylinder(`${prefix}_trunk`, x, baseY, z, 0.09 * scale, 0.16 * scale, 1.35 * scale, 10, trunkMat);
    this.cylinder(`${prefix}_c1`, x, baseY + 1.05 * scale, z, 0.55 * scale, 1.02 * scale, 0.72 * scale, 12, leafMat);
    this.cylinder(`${prefix}_c2`, x + 0.18 * scale, baseY + 1.55 * scale, z - 0.12 * scale, 0.42 * scale, 0.78 * scale, 0.65 * scale, 12, leafMat);
    this.cylinder(`${prefix}_c3`, x - 0.12 * scale, baseY + 1.98 * scale, z + 0.08 * scale, 0.12 * scale, 0.56 * scale, 0.55 * scale, 10, leafMat);
  }

  palmTree(prefix, x, z, trunkMat, leafMat, scale = 1, baseY = 0.05) {
    this.cylinder(`${prefix}_t1`, x, baseY, z, 0.11 * scale, 0.17 * scale, 2.8 * scale, 8, trunkMat);
    this.cylinder(`${prefix}_crown`, x, baseY + 2.6 * scale, z, 0.18 * scale, 0.95 * scale, 0.5 * scale, 8, leafMat);
    this.box(`${prefix}_f1`, x + 0.7 * scale, baseY + 2.75 * scale, z, 1.4 * scale, 0.08 * scale, 0.34 * scale, leafMat);
    this.box(`${prefix}_f2`, x - 0.7 * scale, baseY + 2.75 * scale, z, 1.4 * scale, 0.08 * scale, 0.34 * scale, leafMat);
    this.box(`${prefix}_f3`, x, baseY + 2.75 * scale, z + 0.7 * scale, 0.34 * scale, 0.08 * scale, 1.4 * scale, leafMat);
    this.box(`${prefix}_f4`, x, baseY + 2.75 * scale, z - 0.7 * scale, 0.34 * scale, 0.08 * scale, 1.4 * scale, leafMat);
  }

  streetLamp(prefix, x, z, metalMat, glowMat, baseY = 0.05) {
    this.cylinder(`${prefix}_pole`, x, baseY, z, 0.04, 0.06, 2.4, 8, metalMat);
    this.box(`${prefix}_arm`, x + 0.18, baseY + 2.38, z, 0.42, 0.06, 0.08, metalMat);
    this.box(`${prefix}_head`, x + 0.34, baseY + 2.31, z, 0.24, 0.09, 0.16, glowMat);
  }

  // Stylized parked sedan car silhouette for realistic scale
  car(prefix, x, y, z, bodyMat, glassMat, wheelMat) {
    this.box(`${prefix}_body`, x, y + 0.38, z, 1.65, 0.48, 3.3, bodyMat);
    this.box(`${prefix}_cabin`, x, y + 0.78, z - 0.15, 1.42, 0.42, 1.75, glassMat);
    this.box(`${prefix}_roof`, x, y + 0.99, z - 0.15, 1.36, 0.06, 1.45, bodyMat);
    [[-0.78, 1.05], [0.78, 1.05], [-0.78, -1.05], [0.78, -1.05]].forEach(([wx, wz], idx) => {
      this.box(`${prefix}_w${idx}`, x + wx, y + 0.22, z + wz, 0.22, 0.44, 0.52, wheelMat);
    });
  }

  // Detailed framed window with sill & mullions
  windowFront(prefix, cx, cy, z, w, h, frameMat, glassMat, sillMat) {
    this.box(`${prefix}_glass`, cx, cy, z, w - 0.14, h - 0.14, 0.05, glassMat);
    this.box(`${prefix}_ft`, cx, cy + h / 2 - 0.04, z + 0.03, w, 0.09, 0.12, frameMat);
    this.box(`${prefix}_fb`, cx, cy - h / 2 + 0.04, z + 0.03, w, 0.09, 0.12, frameMat);
    this.box(`${prefix}_fl`, cx - w / 2 + 0.04, cy, z + 0.03, 0.09, h, 0.12, frameMat);
    this.box(`${prefix}_fr`, cx + w / 2 - 0.04, cy, z + 0.03, 0.09, h, 0.12, frameMat);
    this.box(`${prefix}_mullion`, cx, cy, z + 0.03, 0.05, h - 0.12, 0.08, frameMat);
    if (sillMat !== undefined) {
      this.box(`${prefix}_sill`, cx, cy - h / 2 - 0.05, z + 0.12, w + 0.18, 0.08, 0.26, sillMat);
    }
  }

  // Realistic road & sidewalk apron across front of property
  roadApron(width, zCenter, roadMat, curbMat, lineMat) {
    this.box('road_asphalt', 0, -0.05, zCenter, width, 0.12, 3.0, roadMat);
    this.box('road_curb_near', 0, 0.04, zCenter - 1.55, width, 0.14, 0.35, curbMat);
    for (let x = -width / 2 + 1.4; x < width / 2 - 0.8; x += 2.6) {
      this.box(`road_dash_${x}`, x, 0.02, zCenter, 1.3, 0.015, 0.12, lineMat);
    }
  }

  sofa(prefix, x, y, z, length, depth, matFabric, matWood) {
    this.box(`${prefix}_base`, x, y + 0.22, z, length, 0.34, depth, matFabric);
    this.box(`${prefix}_back`, x, y + 0.56, z - depth / 2 + 0.12, length, 0.44, 0.2, matFabric);
    this.box(`${prefix}_armL`, x - length / 2 + 0.1, y + 0.4, z, 0.18, 0.36, depth, matWood);
    this.box(`${prefix}_armR`, x + length / 2 - 0.1, y + 0.4, z, 0.18, 0.36, depth, matWood);
  }

  bed(prefix, x, y, z, w, l, matFrame, matSheet, matAccent) {
    this.box(`${prefix}_head`, x, y + 0.55, z - l / 2 + 0.06, w, 1.0, 0.1, matFrame);
    this.box(`${prefix}_frame`, x, y + 0.18, z, w, 0.32, l, matFrame);
    this.box(`${prefix}_mattress`, x, y + 0.38, z, w - 0.12, 0.18, l - 0.12, matSheet);
    this.box(`${prefix}_blanket`, x, y + 0.48, z + l * 0.16, w - 0.14, 0.06, l * 0.55, matAccent);
    this.box(`${prefix}_pillow1`, x - w * 0.22, y + 0.52, z - l * 0.3, w * 0.34, 0.12, 0.32, matSheet);
    this.box(`${prefix}_pillow2`, x + w * 0.22, y + 0.52, z - l * 0.3, w * 0.34, 0.12, 0.32, matSheet);
  }

  toGLBBuffer() {
    const chunks = [];
    const bufferViews = [];
    const accessors = [];
    let byteOffset = 0;

    const appendBuffer = (typedArray, target) => {
      const buf = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
      const pad = (4 - (buf.length % 4)) % 4;
      const padded = pad ? Buffer.concat([buf, Buffer.alloc(pad)]) : buf;
      chunks.push(padded);
      const bvIndex = bufferViews.length;
      bufferViews.push({
        buffer: 0,
        byteOffset,
        byteLength: buf.length,
        ...(target ? { target } : {}),
      });
      byteOffset += padded.length;
      return bvIndex;
    };

    const byMat = new Map();
    for (const p of this.parts) {
      if (!byMat.has(p.materialIndex)) byMat.set(p.materialIndex, []);
      byMat.get(p.materialIndex).push(p);
    }

    const primitives = [];
    for (const [matIndex, group] of byMat.entries()) {
      const posArr = [];
      const nrmArr = [];
      const uvArr = [];
      const idxArr = [];
      let vertexOffset = 0;

      for (const part of group) {
        posArr.push(...part.positions);
        nrmArr.push(...part.normals);
        uvArr.push(...part.uvs);
        for (const i of part.indices) idxArr.push(i + vertexOffset);
        vertexOffset += part.positions.length / 3;
      }

      const posF32 = new Float32Array(posArr);
      const nrmF32 = new Float32Array(nrmArr);
      const uvF32 = new Float32Array(uvArr);
      const useU32 = vertexOffset > 65535;
      const idxTyped = useU32 ? new Uint32Array(idxArr) : new Uint16Array(idxArr);

      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < posF32.length; i += 3) {
        if (posF32[i] < minX) minX = posF32[i];
        if (posF32[i] > maxX) maxX = posF32[i];
        if (posF32[i + 1] < minY) minY = posF32[i + 1];
        if (posF32[i + 1] > maxY) maxY = posF32[i + 1];
        if (posF32[i + 2] < minZ) minZ = posF32[i + 2];
        if (posF32[i + 2] > maxZ) maxZ = posF32[i + 2];
      }

      const bvPos = appendBuffer(posF32, 34962);
      const bvNrm = appendBuffer(nrmF32, 34962);
      const bvUv = appendBuffer(uvF32, 34962);
      const bvIdx = appendBuffer(idxTyped, 34963);

      const accPos = accessors.length;
      accessors.push({ bufferView: bvPos, componentType: 5126, count: posF32.length / 3, type: 'VEC3', min: [minX, minY, minZ], max: [maxX, maxY, maxZ] });
      const accNrm = accessors.length;
      accessors.push({ bufferView: bvNrm, componentType: 5126, count: nrmF32.length / 3, type: 'VEC3' });
      const accUv = accessors.length;
      accessors.push({ bufferView: bvUv, componentType: 5126, count: uvF32.length / 3, type: 'VEC2' });
      const accIdx = accessors.length;
      accessors.push({ bufferView: bvIdx, componentType: useU32 ? 5125 : 5123, count: idxTyped.length, type: 'SCALAR' });

      primitives.push({
        attributes: { POSITION: accPos, NORMAL: accNrm, TEXCOORD_0: accUv },
        indices: accIdx,
        material: matIndex,
      });
    }

    const gltf = {
      asset: { version: '2.0', generator: 'RentNest Architectural GLB Builder v2' },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name: 'RentNestProperty', mesh: 0 }],
      meshes: [{ name: 'RentNestPropertyMesh', primitives }],
      materials: this.materials,
      accessors,
      bufferViews,
      buffers: [{ byteLength: byteOffset }],
    };

    const jsonBufRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
    const jsonPad = (4 - (jsonBufRaw.length % 4)) % 4;
    const jsonBuf = jsonPad ? Buffer.concat([jsonBufRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonBufRaw;

    const binBuf = Buffer.concat(chunks);
    const totalLength = 12 + 8 + jsonBuf.length + 8 + binBuf.length;

    const header = Buffer.alloc(12);
    header.writeUInt32LE(0x46546c67, 0);
    header.writeUInt32LE(2, 4);
    header.writeUInt32LE(totalLength, 8);

    const jsonHeader = Buffer.alloc(8);
    jsonHeader.writeUInt32LE(jsonBuf.length, 0);
    jsonHeader.writeUInt32LE(0x4e4f534a, 4);

    const binHeader = Buffer.alloc(8);
    binHeader.writeUInt32LE(binBuf.length, 0);
    binHeader.writeUInt32LE(0x004e4942, 4);

    return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuf]);
  }
}

// 1. Modest Indian Budget-Friendly 2-Storey Residential Building (1BHK / 2BHK)
function buildBudgetHome() {
  const b = new GLBBuilder();
  const grass = b.material('grass', [0.34, 0.54, 0.29, 1], 0.0, 0.94);
  const stone = b.material('stone', [0.74, 0.72, 0.68, 1], 0.0, 0.88);
  const road = b.material('road', [0.24, 0.25, 0.27, 1], 0.0, 0.95);
  const wallCream = b.material('wallCream', [0.94, 0.90, 0.82, 1], 0.0, 0.84);
  const wallAccent = b.material('wallAccent', [0.68, 0.56, 0.44, 1], 0.0, 0.82);
  const railing = b.material('railing', [0.18, 0.21, 0.25, 1], 0.75, 0.38);
  const glass = b.material('glass', [0.28, 0.52, 0.62, 0.58], 0.25, 0.1, 'BLEND', true);
  const warmGlow = b.material('warmGlow', [0.96, 0.87, 0.66, 1], 0.0, 0.35);
  const wood = b.material('wood', [0.42, 0.26, 0.15, 1], 0.0, 0.72);
  const leaf = b.material('leaf', [0.19, 0.44, 0.22, 1], 0.0, 0.9);
  const white = b.material('white', [0.95, 0.95, 0.94, 1], 0.0, 0.75);
  const tealFabric = b.material('tealFabric', [0.06, 0.54, 0.50, 1], 0.0, 0.86);

  b.box('plot', 0, -0.08, -0.6, 14, 0.18, 11.4, grass);
  b.box('driveway', 0, 0.02, 2.5, 8.6, 0.08, 4.4, stone);
  b.roadApron(16, 6.4, road, stone, white);

  // Compound wall & neat iron gate
  b.box('comp_b', 0, 0.55, -5.8, 13.8, 1.1, 0.25, wallCream);
  b.box('comp_l', -6.8, 0.55, -0.6, 0.25, 1.1, 10.6, wallCream);
  b.box('comp_r', 6.8, 0.55, -0.6, 0.25, 1.1, 10.6, wallCream);
  b.box('comp_fl', -4.7, 0.52, 4.6, 4.2, 1.04, 0.25, wallCream);
  b.box('comp_fr', 4.7, 0.52, 4.6, 4.2, 1.04, 0.25, wallCream);
  b.box('pillar_l', -2.4, 0.72, 4.6, 0.42, 1.44, 0.42, wallAccent);
  b.box('pillar_r', 2.4, 0.72, 4.6, 0.42, 1.44, 0.42, wallAccent);

  // Ground stilt parking + stairs + cozy living portion
  b.box('plinth', 0, 0.16, -0.8, 8.8, 0.34, 6.8, stone);
  b.box('col_fl', -3.9, 1.45, 2.2, 0.35, 2.6, 0.35, wallCream);
  b.box('col_fc', -0.9, 1.45, 2.2, 0.35, 2.6, 0.35, wallCream);
  b.box('col_fr', 3.9, 1.45, 2.2, 0.35, 2.6, 0.35, wallCream);
  b.box('gf_back', 0, 1.5, -3.9, 8.2, 2.7, 0.28, wallCream);
  b.box('gf_left', -4.0, 1.5, -1.8, 0.28, 2.7, 4.4, wallCream);
  b.box('gf_right', 4.0, 1.5, -0.8, 0.28, 2.7, 6.4, wallCream);
  b.box('gf_front_room', 1.5, 1.5, 0.5, 4.8, 2.7, 0.28, wallCream);
  b.box('gf_door', 0.2, 1.25, 0.66, 1.05, 2.1, 0.1, wood);
  b.windowFront('gf_win', 2.4, 1.55, 0.65, 1.9, 1.4, railing, glass, stone);

  // Floor 1 & Floor 2 (2-storey modest building)
  [0, 1].forEach((f) => {
    const baseY = 2.85 + f * 2.75;
    b.box(`slab_${f}`, 0, baseY, -0.6, 8.8, 0.22, 7.2, wallAccent);
    b.box(`body_${f}`, 0, baseY + 1.38, -0.9, 8.2, 2.55, 6.2, wallCream);
    // Horizontal chajja sunshades (authentic Indian architecture!)
    b.box(`chajja_l_${f}`, -2.1, baseY + 2.08, 2.42, 2.3, 0.1, 0.55, wallAccent);
    b.box(`chajja_r_${f}`, 2.1, baseY + 2.08, 2.42, 2.3, 0.1, 0.55, wallAccent);
    // Front balcony + iron grille railings
    b.box(`bal_slab_${f}`, 0, baseY + 0.08, 2.85, 7.4, 0.18, 1.15, stone);
    b.box(`bal_rail_${f}`, 0, baseY + 0.55, 3.38, 7.4, 0.85, 0.07, railing);
    // Windows + doors
    b.windowFront(`w_l_${f}`, -2.1, baseY + 1.32, 2.22, 1.9, 1.45, railing, glass, stone);
    b.windowFront(`w_r_${f}`, 2.1, baseY + 1.32, 2.22, 1.9, 1.45, railing, f === 1 ? warmGlow : glass, stone);
    b.box(`bdoor_${f}`, 0, baseY + 1.12, 2.22, 1.0, 2.05, 0.08, wood);
    // Side windows
    b.box(`sw_l_${f}`, -4.12, baseY + 1.32, -0.9, 0.06, 1.2, 1.8, glass);
    b.box(`sw_r_${f}`, 4.12, baseY + 1.32, -0.9, 0.06, 1.2, 1.8, glass);
  });

  // Roof parapet, staircase headroom, overhead water tank (realistic Indian rooftop)
  b.box('roof_slab', 0, 8.38, -0.8, 8.8, 0.24, 6.8, wallAccent);
  b.box('parapet_f', 0, 8.82, 2.45, 8.6, 0.72, 0.22, wallCream);
  b.box('parapet_b', 0, 8.82, -4.05, 8.6, 0.72, 0.22, wallCream);
  b.box('parapet_l', -4.2, 8.82, -0.8, 0.22, 0.72, 6.5, wallCream);
  b.box('parapet_r', 4.2, 8.82, -0.8, 0.22, 0.72, 6.5, wallCream);
  b.box('stair_room', -2.4, 9.5, -2.5, 2.4, 2.0, 2.6, wallCream);
  b.cylinder('water_tank', 2.4, 8.52, -2.6, 0.65, 0.65, 1.25, 12, railing);

  // Interior glimpse furniture in ground room
  b.sofa('b_sofa', 2.0, 0.34, -1.8, 2.1, 0.85, tealFabric, wood);

  // Trees & potted shrubs
  b.tree('bt1', -5.4, 3.0, wood, leaf, 1.15);
  b.tree('bt2', 5.4, 2.8, wood, leaf, 1.08);
  b.tree('bt3', -5.3, -4.2, wood, leaf, 1.2);
  b.streetLamp('bl1', -5.8, 4.9, railing, warmGlow);
  b.streetLamp('bl2', 5.8, 4.9, railing, warmGlow);
  b.car('bcar', -2.3, 0.06, 0.8, white, glass, railing);

  return b.toGLBBuffer();
}

// 2. Classic 2-Storey Independent Indian Family House (Exterior + Cutaway Interior)
function buildFamilyHouse() {
  const b = new GLBBuilder();
  const grass = b.material('grass', [0.30, 0.54, 0.28, 1], 0.0, 0.94);
  const stone = b.material('stone', [0.74, 0.71, 0.65, 1], 0.0, 0.86);
  const road = b.material('road', [0.23, 0.24, 0.26, 1], 0.0, 0.95);
  const wallCream = b.material('wallCream', [0.95, 0.92, 0.85, 1], 0.0, 0.8);
  const wallAccent = b.material('wallAccent', [0.10, 0.22, 0.34, 1], 0.05, 0.7);
  const terracotta = b.material('terracotta', [0.72, 0.33, 0.21, 1], 0.0, 0.78);
  const glass = b.material('glass', [0.26, 0.54, 0.65, 0.54], 0.3, 0.12, 'BLEND', true);
  const warmGlow = b.material('warmGlow', [0.97, 0.88, 0.66, 1], 0.0, 0.35);
  const wood = b.material('wood', [0.43, 0.26, 0.14, 1], 0.0, 0.7);
  const floorWood = b.material('floorWood', [0.68, 0.54, 0.38, 1], 0.0, 0.66);
  const tealFabric = b.material('tealFabric', [0.05, 0.56, 0.51, 1], 0.0, 0.85);
  const leaf = b.material('leaf', [0.18, 0.45, 0.21, 1], 0.0, 0.88);
  const white = b.material('white', [0.96, 0.96, 0.95, 1], 0.0, 0.62);
  const railing = b.material('railing', [0.20, 0.24, 0.30, 1], 0.75, 0.32);

  b.box('plot', 0, -0.09, -0.5, 15, 0.18, 12.2, grass);
  b.box('driveway', -3.1, 0.02, 2.0, 4.4, 0.08, 6.2, stone);
  b.box('pathway', 1.4, 0.02, 3.3, 2.1, 0.08, 3.6, stone);
  b.roadApron(17, 7.0, road, stone, white);

  // Compound wall
  b.box('comp_b', 0, 0.58, -6.2, 14.8, 1.16, 0.28, wallCream);
  b.box('comp_l', -7.3, 0.58, -0.5, 0.28, 1.16, 11.6, wallCream);
  b.box('comp_r', 7.3, 0.58, -0.5, 0.28, 1.16, 11.6, wallCream);
  b.box('comp_fr', 4.3, 0.54, 5.2, 5.8, 1.08, 0.28, wallCream);
  b.box('comp_fl', -6.2, 0.54, 5.2, 2.1, 1.08, 0.28, wallCream);
  b.box('gp1', -5.0, 0.82, 5.2, 0.48, 1.64, 0.48, stone);
  b.box('gp2', -1.0, 0.82, 5.2, 0.48, 1.64, 0.48, stone);

  // Plinth & Ground floor
  b.box('plinth', 0.4, 0.2, -0.8, 9.8, 0.42, 7.4, stone);
  b.box('gf_floor', 0.4, 0.43, -0.8, 9.4, 0.08, 7.0, floorWood);
  b.box('gf_back', 0.4, 1.92, -4.1, 9.4, 3.0, 0.28, wallCream);
  b.box('gf_left', -4.2, 1.92, -0.8, 0.28, 3.0, 6.8, wallCream);
  b.box('gf_right', 5.0, 1.92, -0.8, 0.28, 3.0, 6.8, wallCream);
  b.box('gf_front_l', -1.9, 1.92, 2.5, 4.5, 3.0, 0.28, wallCream);
  b.box('gf_front_m', 1.35, 1.92, 2.5, 1.05, 3.0, 0.28, stone);
  b.box('gf_door', 0.42, 1.5, 2.66, 1.2, 2.25, 0.12, wood);
  b.windowFront('gf_living_win', 3.4, 1.92, 2.52, 2.8, 2.1, railing, glass, stone);
  b.box('gf_side_win', 5.16, 1.92, -0.8, 0.06, 1.6, 2.5, warmGlow);

  // Furnished interior rooms visible through window & Interior preset
  b.sofa('gf_sofa', 3.1, 0.47, -1.9, 2.5, 0.92, tealFabric, wood);
  b.box('gf_table', 3.1, 0.68, -0.45, 1.25, 0.36, 0.7, wood);
  b.bed('gf_bed', -2.4, 0.47, -2.2, 1.95, 2.25, wood, white, tealFabric);
  b.box('gf_ward', -3.7, 1.52, -2.8, 0.65, 2.1, 1.6, wood);

  // Covered car porch with terracotta tiled roof overhang
  b.box('porch_slab', -3.2, 3.42, 3.7, 4.4, 0.22, 3.4, terracotta);
  b.box('porch_trim', -3.2, 3.28, 5.25, 4.5, 0.14, 0.35, terracotta);
  b.box('pcol1', -5.0, 1.75, 4.9, 0.34, 3.25, 0.34, stone);
  b.box('pcol2', -1.4, 1.75, 4.9, 0.34, 3.25, 0.34, stone);
  b.car('fh_car', -3.2, 0.06, 2.8, wallAccent, glass, railing);

  // First floor slab + glass balcony
  b.box('ff_slab', 0.4, 3.5, -0.4, 10.0, 0.28, 8.2, wallCream);
  b.box('bal_rail_f', 1.85, 4.15, 3.6, 6.8, 0.92, 0.08, glass);
  b.box('bal_cap_f', 1.85, 4.63, 3.6, 6.8, 0.08, 0.14, railing);
  b.box('bal_rail_r', 5.25, 4.15, 2.8, 0.08, 0.92, 1.65, glass);

  // First floor body
  b.box('ff_back', 0, 5.1, -4.1, 8.4, 2.95, 0.28, wallCream);
  b.box('ff_left', -4.1, 5.1, -1.1, 0.28, 2.95, 6.2, wallCream);
  b.box('ff_right', 4.1, 5.1, -1.1, 0.28, 2.95, 6.2, wallCream);
  b.box('ff_front', -0.4, 5.1, 1.9, 7.4, 2.95, 0.28, wallCream);
  b.box('ff_terracotta_fin', -1.8, 5.1, 2.15, 0.35, 3.0, 0.65, terracotta);
  b.windowFront('ff_w_main', 1.5, 5.05, 2.06, 3.2, 1.9, railing, glass, stone);
  b.windowFront('ff_w_left', -2.8, 5.05, 2.06, 1.4, 1.55, railing, warmGlow, stone);
  b.box('ff_chajja', 1.5, 6.18, 2.35, 3.8, 0.12, 0.65, terracotta);

  // Roof + solar + tank
  b.box('roof_slab', 0, 6.72, -1.1, 9.2, 0.26, 7.2, wallAccent);
  b.box('roof_para', 0, 7.12, -1.1, 9.0, 0.6, 7.0, wallCream);
  b.box('terrace_floor', 0, 7.28, -1.1, 8.4, 0.38, 6.4, stone);
  b.box('solar_1', -2.1, 7.62, -2.3, 2.2, 0.08, 1.4, wallAccent);
  b.cylinder('tank', -3.0, 7.48, -3.1, 0.52, 0.52, 1.05, 12, railing);

  // Trees & street lamps
  b.tree('fh_t1', 6.1, 3.2, wood, leaf, 1.25);
  b.tree('fh_t2', -6.0, -4.4, wood, leaf, 1.3);
  b.box('fh_hedge', 3.4, 0.4, 4.4, 3.6, 0.55, 0.55, leaf);
  b.streetLamp('fh_l1', -6.2, 5.5, railing, warmGlow);
  b.streetLamp('fh_l2', 6.2, 5.5, railing, warmGlow);

  return b.toGLBBuffer();
}

// 3. Contemporary Gated Community 4-Storey Apartment Tower
function buildModernApartment() {
  const b = new GLBBuilder();
  const ground = b.material('stone', [0.76, 0.78, 0.80, 1], 0.0, 0.88);
  const road = b.material('road', [0.23, 0.24, 0.26, 1], 0.0, 0.95);
  const lawn = b.material('lawn', [0.29, 0.54, 0.31, 1], 0.0, 0.94);
  const wallWhite = b.material('wallWhite', [0.95, 0.96, 0.97, 1], 0.0, 0.8);
  const wallGrey = b.material('wallGrey', [0.62, 0.66, 0.71, 1], 0.05, 0.78);
  const navy = b.material('navy', [0.08, 0.19, 0.32, 1], 0.1, 0.68);
  const tealGlass = b.material('tealGlass', [0.08, 0.56, 0.58, 0.62], 0.35, 0.1, 'BLEND', true);
  const wood = b.material('wood', [0.46, 0.29, 0.16, 1], 0.0, 0.7);
  const leaf = b.material('leaf', [0.16, 0.47, 0.24, 1], 0.0, 0.9);
  const warmGlow = b.material('warmGlow', [0.96, 0.86, 0.64, 1], 0.0, 0.35);
  const white = b.material('white', [0.97, 0.97, 0.97, 1], 0.0, 0.6);
  const railing = b.material('railing', [0.19, 0.22, 0.26, 1], 0.75, 0.35);

  b.box('base_ground', 0, -0.09, -0.5, 16, 0.18, 12.8, ground);
  b.box('lawn_f', 0, 0.02, 4.3, 14, 0.06, 2.8, lawn);
  b.box('lawn_l', -6.1, 0.02, -0.6, 2.8, 0.06, 11, lawn);
  b.box('lawn_r', 6.1, 0.02, -0.6, 2.8, 0.06, 11, lawn);
  b.roadApron(18, 7.1, road, ground, white);

  // Stilt podium & glazed entrance lobby
  b.box('podium', 0, 0.92, -0.7, 9.8, 1.85, 6.4, wallGrey);
  b.box('lobby_glass', 0, 0.92, 2.52, 3.0, 1.75, 0.12, tealGlass);
  b.box('canopy', 0, 1.9, 3.2, 3.8, 0.14, 1.6, navy);

  for (let f = 0; f < 4; f++) {
    const y = 2.7 + f * 2.15;
    b.box(`floor_${f}`, 0, y, -0.7, 9.5, 1.98, 5.9, wallWhite);
    b.box(`slab_${f}`, 0, y + 1.06, -0.7, 9.9, 0.2, 6.3, wallGrey);
    // Cantilevered balconies with teak soffit accents
    b.box(`balL_slab_${f}`, -2.85, y - 0.92, 2.8, 3.1, 0.16, 1.25, wood);
    b.box(`balL_rail_${f}`, -2.85, y - 0.45, 3.38, 3.1, 0.84, 0.08, tealGlass);
    b.box(`balR_slab_${f}`, 2.85, y - 0.92, 2.8, 3.1, 0.16, 1.25, wood);
    b.box(`balR_rail_${f}`, 2.85, y - 0.45, 3.38, 3.1, 0.84, 0.08, tealGlass);
    // Framed windows front & back
    b.windowFront(`wfl_${f}`, -2.85, y, 2.27, 2.3, 1.35, navy, tealGlass, wallGrey);
    b.windowFront(`wfr_${f}`, 2.85, y, 2.27, 2.3, 1.35, navy, f % 2 === 0 ? warmGlow : tealGlass, wallGrey);
    b.box(`wfm_${f}`, 0, y + 0.08, 2.28, 1.2, 1.15, 0.06, warmGlow);
    b.box(`wbl_${f}`, -2.85, y, -3.68, 2.3, 1.3, 0.06, tealGlass);
    b.box(`wbr_${f}`, 2.85, y, -3.68, 2.3, 1.3, 0.06, tealGlass);
  }

  // Architectural fins & wooden louvers
  b.box('fin_L', -4.82, 6.25, -0.4, 0.3, 9.1, 6.5, navy);
  b.box('fin_M', 0, 6.25, 2.38, 0.85, 9.1, 0.55, wood);
  b.box('fin_R', 4.82, 6.25, -0.4, 0.3, 9.1, 6.5, navy);

  // Rooftop garden & pergola
  b.box('roof_garden', 0, 10.72, -0.7, 9.2, 0.12, 5.5, lawn);
  b.box('lift_core', 0, 11.48, -1.8, 2.5, 1.85, 2.5, navy);
  b.box('pergola_top', 2.9, 11.88, -0.4, 2.8, 0.14, 2.4, wood);
  b.box('perg_p1', 1.7, 11.25, 0.6, 0.16, 1.2, 0.16, wood);
  b.box('perg_p2', 4.1, 11.25, 0.6, 0.16, 1.2, 0.16, wood);

  // Palm trees & courtyard lamps
  b.palmTree('apt_p1', -5.8, 4.3, wood, leaf, 1.25);
  b.palmTree('apt_p2', 5.8, 4.3, wood, leaf, 1.18);
  b.tree('apt_t1', -6.0, -3.8, wood, leaf, 1.2);
  b.tree('apt_t2', 6.0, -3.8, wood, leaf, 1.15);
  b.streetLamp('apt_l1', -3.6, 5.2, railing, warmGlow);
  b.streetLamp('apt_l2', 3.6, 5.2, railing, warmGlow);

  return b.toGLBBuffer();
}

// 4. Contemporary Luxury Villa with Pool Deck
function buildLuxuryVilla() {
  const b = new GLBBuilder();
  const lawn = b.material('lawn', [0.27, 0.55, 0.27, 1], 0.0, 0.94);
  const deck = b.material('deck', [0.56, 0.39, 0.23, 1], 0.0, 0.7);
  const pool = b.material('pool', [0.09, 0.66, 0.78, 0.85], 0.18, 0.06, 'BLEND', true);
  const road = b.material('road', [0.23, 0.24, 0.26, 1], 0.0, 0.95);
  const white = b.material('white', [0.97, 0.97, 0.95, 1], 0.0, 0.74);
  const stone = b.material('stone', [0.68, 0.62, 0.54, 1], 0.0, 0.86);
  const charcoal = b.material('charcoal', [0.14, 0.18, 0.24, 1], 0.2, 0.55);
  const glass = b.material('glass', [0.26, 0.56, 0.70, 0.52], 0.35, 0.09, 'BLEND', true);
  const warmGlow = b.material('warmGlow', [0.97, 0.87, 0.65, 1], 0.0, 0.35);
  const wood = b.material('wood', [0.40, 0.25, 0.14, 1], 0.0, 0.68);
  const leaf = b.material('leaf', [0.16, 0.46, 0.22, 1], 0.0, 0.88);
  const railing = b.material('railing', [0.19, 0.23, 0.28, 1], 0.7, 0.35);

  b.box('ground', 0, -0.09, -0.4, 16.4, 0.18, 13.4, lawn);
  b.roadApron(18, 7.6, road, stone, white);

  // Pool deck & loungers
  b.box('pool_deck', 2.6, 0.05, 3.2, 7.8, 0.12, 4.3, deck);
  b.box('pool_water', 2.6, 0.09, 3.2, 5.5, 0.1, 2.7, pool);
  b.box('lounger1', -0.4, 0.2, 3.2, 0.65, 0.18, 1.55, white);
  b.box('lounger2', 5.6, 0.2, 3.2, 0.65, 0.18, 1.55, white);

  // Plinth & volumes
  b.box('plinth', -0.4, 0.2, -1.6, 11.6, 0.42, 7.6, stone);
  b.box('gf_main', -1.8, 1.88, -1.9, 7.4, 3.05, 6.2, white);
  b.box('gf_stone_wing', 3.5, 1.88, -2.2, 3.6, 3.05, 5.6, stone);
  b.box('gf_glazing_f', -1.8, 1.84, 1.24, 6.0, 2.45, 0.08, glass);
  b.box('gf_glazing_s', 5.32, 1.84, -2.0, 0.08, 2.3, 3.8, warmGlow);

  // Interior lounge visible behind glazing
  b.sofa('v_sofa', -2.0, 0.46, -0.7, 2.9, 1.0, charcoal, wood);
  b.box('v_coffee', -2.0, 0.66, 0.35, 1.45, 0.3, 0.72, wood);

  // Cantilevered upper floor
  b.box('ff_slab', 0.2, 3.56, -0.8, 12.4, 0.32, 8.8, charcoal);
  b.box('ff_volume', -0.4, 5.24, -2.0, 9.8, 3.05, 5.8, white);
  b.box('ff_wood_panel', 3.3, 5.24, 0.94, 2.7, 2.95, 0.18, wood);
  b.box('ff_glass', -1.8, 5.14, 0.94, 5.5, 2.25, 0.08, glass);
  b.box('ff_bal_rail', 0.2, 4.18, 3.45, 12.0, 0.88, 0.08, glass);
  b.box('roof_overhang', -0.4, 6.92, -1.6, 11.2, 0.32, 7.4, charcoal);

  b.palmTree('vp1', -6.6, 3.8, wood, leaf, 1.35);
  b.tree('vt1', -6.4, -4.6, wood, leaf, 1.3);
  b.tree('vt2', 6.6, -4.6, wood, leaf, 1.35);
  b.box('v_hedge', -3.0, 0.4, 5.2, 5.4, 0.62, 0.62, leaf);
  b.streetLamp('vl1', -6.4, 6.0, railing, warmGlow);
  b.streetLamp('vl2', 6.4, 6.0, railing, warmGlow);
  b.car('vcar', -4.2, 0.05, 3.2, charcoal, glass, railing);

  return b.toGLBBuffer();
}

// 5. Detailed Furnished Studio / PG Interior Cutaway
function buildStudioInterior() {
  const b = new GLBBuilder();
  const floorWood = b.material('floorWood', [0.71, 0.55, 0.39, 1], 0.0, 0.62);
  const wallLight = b.material('wallCream', [0.95, 0.94, 0.90, 1], 0.0, 0.86);
  const wallTeal = b.material('wallAccent', [0.07, 0.44, 0.43, 1], 0.0, 0.8);
  const navy = b.material('navy', [0.08, 0.19, 0.32, 1], 0.0, 0.78);
  const wood = b.material('wood', [0.44, 0.28, 0.16, 1], 0.0, 0.68);
  const white = b.material('white', [0.97, 0.97, 0.97, 1], 0.0, 0.65);
  const counter = b.material('railing', [0.22, 0.25, 0.29, 1], 0.35, 0.35);
  const glass = b.material('glass', [0.42, 0.72, 0.84, 0.52], 0.25, 0.1, 'BLEND', true);
  const rug = b.material('rug', [0.81, 0.84, 0.88, 1], 0.0, 0.96);
  const leaf = b.material('leaf', [0.20, 0.53, 0.27, 1], 0.0, 0.86);
  const warmGlow = b.material('warmGlow', [0.97, 0.89, 0.68, 1], 0.0, 0.35);

  b.box('floor', 0, -0.1, 0, 8.6, 0.2, 7.2, floorWood);
  b.box('wall_back', 0, 1.55, -3.5, 8.6, 3.3, 0.24, wallLight);
  b.box('wall_left', -4.2, 1.55, 0, 0.24, 3.3, 7.2, wallTeal);
  // Baseboard trim
  b.box('base_b', 0, 0.08, -3.36, 8.4, 0.16, 0.06, wood);
  b.box('base_l', -4.06, 0.08, 0, 0.06, 0.16, 7.0, wood);
  // Window with mullions
  b.windowFront('swin', 1.6, 1.82, -3.36, 2.8, 1.75, navy, glass, white);
  // Curtain panels
  b.box('curt_l', 0.05, 1.82, -3.26, 0.38, 2.35, 0.08, white);
  b.box('curt_r', 3.15, 1.82, -3.26, 0.38, 2.35, 0.08, white);

  // Rug & Queen Bed
  b.box('rug', -1.2, 0.02, -0.4, 3.6, 0.04, 3.2, rug);
  b.bed('studio_bed', -1.9, 0.02, -1.4, 2.15, 2.5, wood, white, navy);
  b.box('side_table', -0.42, 0.28, -2.2, 0.56, 0.54, 0.48, wood);
  b.cylinder('lamp_base', -0.42, 0.55, -2.2, 0.08, 0.12, 0.18, 8, counter);
  b.cylinder('lamp_shade', -0.42, 0.72, -2.2, 0.16, 0.22, 0.24, 10, warmGlow);

  // Wardrobe
  b.box('wardrobe', -3.62, 1.25, 1.35, 0.74, 2.45, 2.1, white);
  b.box('ward_trim', -3.24, 1.25, 1.35, 0.04, 2.4, 0.05, navy);

  // Study desk + chair + laptop
  b.box('desk_top', 1.8, 0.76, -2.65, 2.1, 0.08, 0.88, wood);
  b.box('desk_legL', 0.85, 0.38, -2.65, 0.08, 0.76, 0.78, counter);
  b.box('desk_legR', 2.75, 0.38, -2.65, 0.08, 0.76, 0.78, counter);
  b.box('laptop', 1.8, 0.83, -2.65, 0.48, 0.04, 0.34, counter);
  b.box('laptop_scr', 1.8, 0.99, -2.81, 0.48, 0.3, 0.03, navy);
  b.box('chair_s', 1.8, 0.46, -1.85, 0.56, 0.08, 0.56, wallTeal);
  b.box('chair_b', 1.8, 0.76, -1.58, 0.56, 0.52, 0.08, wallTeal);

  // Kitchenette & Fridge
  b.box('kitchen_base', 3.6, 0.48, 0.4, 0.96, 0.96, 3.6, white);
  b.box('kitchen_top', 3.6, 0.99, 0.4, 1.02, 0.08, 3.68, counter);
  b.box('upper_cab', 3.85, 2.1, 0.1, 0.5, 0.85, 2.6, wood);
  b.box('fridge', 3.6, 0.98, 2.8, 0.92, 1.95, 0.88, rug);

  // Lounge sofa & coffee table
  b.sofa('st_sofa', 0.65, 0.02, 1.9, 2.35, 0.9, wallTeal, wood);
  b.box('st_table', 0.65, 0.24, 0.82, 1.05, 0.34, 0.58, wood);

  // Potted indoor plant
  b.box('pot', -3.5, 0.26, -2.75, 0.44, 0.5, 0.44, white);
  b.cylinder('plant', -3.5, 0.5, -2.75, 0.14, 0.36, 0.78, 8, leaf);

  return b.toGLBBuffer();
}

// 6. Modern Commercial Office / Retail Building
function buildCommercialSpace() {
  const b = new GLBBuilder();
  const stone = b.material('stone', [0.75, 0.76, 0.78, 1], 0.0, 0.86);
  const road = b.material('road', [0.22, 0.23, 0.26, 1], 0.0, 0.95);
  const wallWhite = b.material('wallWhite', [0.92, 0.94, 0.96, 1], 0.05, 0.75);
  const navy = b.material('navy', [0.07, 0.18, 0.30, 1], 0.2, 0.55);
  const tealGlass = b.material('tealGlass', [0.10, 0.50, 0.62, 0.68], 0.45, 0.08, 'BLEND', true);
  const warmGlow = b.material('warmGlow', [0.96, 0.88, 0.70, 1], 0.0, 0.35);
  const railing = b.material('railing', [0.20, 0.24, 0.28, 1], 0.75, 0.35);
  const wood = b.material('wood', [0.44, 0.28, 0.16, 1], 0.0, 0.72);
  const leaf = b.material('leaf', [0.17, 0.46, 0.23, 1], 0.0, 0.88);
  const white = b.material('white', [0.96, 0.96, 0.96, 1], 0.0, 0.6);

  b.box('ground', 0, -0.09, -0.4, 16, 0.18, 12.2, stone);
  b.roadApron(18, 7.0, road, stone, white);

  // Main modern glass commercial block (3 floors)
  b.box('core', 0, 4.4, -1.6, 10.6, 8.8, 6.2, wallWhite);
  // Full-height front curtain glass wall
  b.box('curtain_glass', 0, 4.5, 1.56, 9.6, 7.6, 0.1, tealGlass);
  // Horizontal floor bands & vertical mullions
  [0.6, 3.3, 6.0, 8.7].forEach((y, i) => {
    b.box(`band_${i}`, 0, y, 1.66, 10.9, 0.32, 0.38, navy);
  });
  [-4.8, -2.4, 0, 2.4, 4.8].forEach((x, i) => {
    b.box(`mull_${i}`, x, 4.5, 1.64, 0.14, 8.0, 0.24, railing);
  });
  // Entrance canopy & double glass doors
  b.box('canopy', 0, 2.55, 2.6, 4.2, 0.18, 2.2, navy);
  b.box('sign_band', 0, 3.35, 1.88, 6.4, 0.56, 0.16, warmGlow);
  // Interior desks softly visible inside
  [-2.6, 0, 2.6].forEach((x, i) => {
    b.box(`desk_gf_${i}`, x, 0.95, 0.3, 1.5, 0.1, 0.85, wood);
    b.box(`desk_f1_${i}`, x, 3.85, 0.3, 1.5, 0.1, 0.85, wood);
  });
  // Rooftop HVAC & parapet
  b.box('hvac1', -2.8, 9.25, -2.2, 2.0, 0.85, 1.4, railing);
  b.box('hvac2', 2.8, 9.25, -2.2, 2.0, 0.85, 1.4, railing);

  b.tree('ct1', -6.4, 3.4, wood, leaf, 1.2);
  b.tree('ct2', 6.4, 3.4, wood, leaf, 1.2);
  b.streetLamp('cl1', -5.4, 5.1, railing, warmGlow);
  b.streetLamp('cl2', 5.4, 5.1, railing, warmGlow);
  b.car('ccar1', -3.0, 0.02, 4.0, white, tealGlass, railing);
  b.car('ccar2', 3.0, 0.02, 4.0, navy, tealGlass, railing);

  return b.toGLBBuffer();
}

// 7. Demarcated Residential / Commercial Plot with Boundary Wall & 30ft Road
function buildLandPlot() {
  const b = new GLBBuilder();
  const grass = b.material('grass', [0.34, 0.56, 0.29, 1], 0.0, 0.94);
  const soil = b.material('lawn', [0.44, 0.58, 0.30, 1], 0.0, 0.95);
  const road = b.material('road', [0.22, 0.23, 0.26, 1], 0.0, 0.95);
  const stone = b.material('stone', [0.74, 0.72, 0.68, 1], 0.0, 0.86);
  const wallCream = b.material('wallCream', [0.92, 0.90, 0.85, 1], 0.0, 0.86);
  const navy = b.material('navy', [0.09, 0.21, 0.34, 1], 0.08, 0.7);
  const railing = b.material('railing', [0.22, 0.25, 0.30, 1], 0.75, 0.35);
  const warmGlow = b.material('warmGlow', [0.96, 0.87, 0.65, 1], 0.0, 0.35);
  const wood = b.material('wood', [0.44, 0.28, 0.16, 1], 0.0, 0.72);
  const leaf = b.material('leaf', [0.18, 0.48, 0.23, 1], 0.0, 0.88);
  const white = b.material('white', [0.96, 0.96, 0.96, 1], 0.0, 0.6);

  b.box('outer_ground', 0, -0.1, -0.4, 16, 0.18, 13, grass);
  b.box('plot_surface', 0, 0.02, -0.9, 10.6, 0.08, 8.6, soil);
  b.roadApron(18, 6.2, road, stone, white);

  // Compound boundary wall & entrance pillars
  b.box('wall_b', 0, 0.62, -5.2, 10.8, 1.24, 0.28, wallCream);
  b.box('wall_l', -5.3, 0.62, -0.9, 0.28, 1.24, 8.8, wallCream);
  b.box('wall_r', 5.3, 0.62, -0.9, 0.28, 1.24, 8.8, wallCream);
  b.box('wall_fl', -3.5, 0.62, 3.4, 3.6, 1.24, 0.28, wallCream);
  b.box('wall_fr', 3.5, 0.62, 3.4, 3.6, 1.24, 0.28, wallCream);
  b.box('gp1', -1.5, 0.9, 3.4, 0.48, 1.8, 0.48, navy);
  b.box('gp2', 1.5, 0.9, 3.4, 0.48, 1.8, 0.48, navy);
  b.box('gate', 0, 0.62, 3.4, 2.55, 1.15, 0.08, railing);

  // Subtle corner survey markers + utility connection box
  [[-4.7, -4.6], [4.7, -4.6], [-4.7, 2.8], [4.7, 2.8]].forEach(([x, z], idx) => {
    b.box(`marker_${idx}`, x, 0.35, z, 0.24, 0.7, 0.24, white);
  });
  b.box('power_box', 4.4, 0.55, 4.1, 0.65, 1.0, 0.45, navy);
  // Subtle proposed setback guideline
  b.box('guide_f', 0, 0.08, 1.6, 7.6, 0.03, 0.12, white);
  b.box('guide_b', 0, 0.08, -3.4, 7.6, 0.03, 0.12, white);
  b.box('guide_l', -3.8, 0.08, -0.9, 0.12, 0.03, 5.0, white);
  b.box('guide_r', 3.8, 0.08, -0.9, 0.12, 0.03, 5.0, white);

  // Mature border trees & street lights
  b.tree('lt1', -6.6, 2.0, wood, leaf, 1.25);
  b.tree('lt2', -6.6, -3.8, wood, leaf, 1.2);
  b.tree('lt3', 6.6, 2.0, wood, leaf, 1.22);
  b.tree('lt4', 6.6, -3.8, wood, leaf, 1.3);
  b.streetLamp('ll1', -4.8, 4.4, railing, warmGlow);
  b.streetLamp('ll2', 4.8, 4.4, railing, warmGlow);

  return b.toGLBBuffer();
}

export function generateAllModels() {
  const models = [
    { filename: 'budget_home.glb', buffer: buildBudgetHome() },
    { filename: 'family_house.glb', buffer: buildFamilyHouse() },
    { filename: 'modern_apartment.glb', buffer: buildModernApartment() },
    { filename: 'luxury_villa.glb', buffer: buildLuxuryVilla() },
    { filename: 'studio_flat.glb', buffer: buildStudioInterior() },
    { filename: 'commercial_space.glb', buffer: buildCommercialSpace() },
    { filename: 'land_plot.glb', buffer: buildLandPlot() },
  ];

  OUTPUT_DIRS.forEach((dir) => fs.mkdirSync(dir, { recursive: true }));

  const results = [];
  for (const m of models) {
    for (const dir of OUTPUT_DIRS) {
      fs.writeFileSync(path.join(dir, m.filename), m.buffer);
    }
    results.push({ filename: m.filename, sizeBytes: m.buffer.length });
  }
  return results;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const generated = generateAllModels();
  console.log('[3D Models] Generated 7 realistic glTF 2.0 binary (.glb) models:');
  generated.forEach((g) => console.log(`  - ${g.filename} (${(g.sizeBytes / 1024).toFixed(1)} KB)`));
}
