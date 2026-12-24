// Leitura de GLB e gravação compacta (inteiros curtos + compressão meshopt).
import fs from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer/meshopt_encoder.module.js';
const TIPO = { 5126: Float32Array, 5123: Uint16Array, 5121: Uint8Array, 5125: Uint32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

export function ler(arq) {
  const b = fs.readFileSync(arq), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), base = 28 + n;
  if (j.extensionsRequired?.length) throw new Error(`${arq} já está compactado: use o modelo original`);
  const dado = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = NC[a.type], T = TIPO[a.componentType], o = base + (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new T(new Uint8Array(b.subarray(o, o + a.count * k * T.BYTES_PER_ELEMENT)).buffer); };
  const partes = {}; for (const m of j.meshes) for (const p of m.primitives) { const g = { ix: Uint32Array.from(dado(p.indices)), material: j.materials[p.material] }; for (const [k, v] of Object.entries(p.attributes)) { const d = dado(v), f = k === 'COLOR_0' || k === 'WEIGHTS_0' ? (d instanceof Uint8Array ? 255 : 1) : 1, n = NC[j.accessors[v].type]; g[k] = f === 1 ? d : Float32Array.from(d, (x) => x / f); if (k === 'COLOR_0' && n === 4) g[k] = g[k].filter((_, i) => i % 4 < 3); } partes[g.material.name] = g; }
  const animacoes = j.animations.map((a) => ({ name: a.name, canais: a.channels.map((c) => { const s = a.samplers[c.sampler]; return { no: c.target.node, via: c.target.path, t: dado(s.input), v: dado(s.output) }; }) }));
  return { j, partes, animacoes, inversas: dado(j.skins[0].inverseBindMatrices) };
}

export async function gravar(arq, { j, partes, animacoes, inversas }, extras = {}) {
  await MeshoptEncoder.ready;
  const pedacos = []; let tam = 0; const views = [], acc = [];
  const poe = (dados, stride, count, modo) => { const cru = new Uint8Array(dados.buffer, dados.byteOffset, dados.byteLength), c = modo ? MeshoptEncoder.encodeGltfBuffer(cru, count, stride, modo) : cru; const off = tam; pedacos.push(Buffer.from(c)); tam += c.length; const f = (4 - (tam % 4)) % 4; if (f) { pedacos.push(Buffer.alloc(f)); tam += f; } const v = modo ? { buffer: 1, byteOffset: falso, byteLength: cru.length, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: off, byteLength: c.length, byteStride: stride, count, mode: modo } } } : { buffer: 0, byteOffset: off, byteLength: c.length }; if (modo) { falso += Math.ceil(cru.length / 4) * 4; if (modo === 'ATTRIBUTES') v.byteStride = stride; } views.push(v); return views.length - 1; };
  let falso = 0;
  const min = [9, 9, 9], max = [-9, -9, -9]; for (const g of Object.values(partes)) for (let i = 0; i < g.POSITION.length; i++) { min[i % 3] = Math.min(min[i % 3], g.POSITION[i]); max[i % 3] = Math.max(max[i % 3], g.POSITION[i]); }
  const meio = min.map((m, i) => (m + max[i]) / 2), esc = Math.max(...min.map((m, i) => (max[i] - m) / 2)) * 1.0001;
  const primitivas = [], materiais = [];
  for (const g of Object.values(partes)) {
    // Reordena para o cache da placa de vídeo e descarta vértices sem uso
    const [remap, nv] = MeshoptEncoder.reorderMesh(g.ix, true, true); const orig = new Uint32Array(nv); remap.forEach((n, v) => { if (n < nv) orig[n] = v; });
    const P = new Int16Array(nv * 4), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), U = new Uint16Array(nv * 2), J = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), s = (x, m) => Math.round(Math.max(-1, Math.min(1, x)) * m);
    for (let v = 0; v < nv; v++) { const o = orig[v]; for (let i = 0; i < 3; i++) { P[v * 4 + i] = s((g.POSITION[o * 3 + i] - meio[i]) / esc, 32767); N[v * 4 + i] = s(g.NORMAL[o * 3 + i], 127); C[v * 4 + i] = s(g.COLOR_0[o * 3 + i], 255); } C[v * 4 + 3] = 255; for (let i = 0; i < 2; i++) { const u = g.TEXCOORD_0[o * 2 + i]; U[v * 2 + i] = Math.round((u - Math.floor(u === 1 ? 0 : u)) * 65535); }
      let soma = 0; const w = [0, 1, 2, 3].map((i) => { const x = Math.round(g.WEIGHTS_0[o * 4 + i] * 255); soma += x; return x; }); w[w.indexOf(Math.max(...w))] += 255 - soma; for (let i = 0; i < 4; i++) { W[v * 4 + i] = w[i]; J[v * 4 + i] = w[i] ? g.JOINTS_0[o * 4 + i] : 0; } }
    const at = (d, st, componentType, type, normalized, mm) => { acc.push({ bufferView: poe(d, st, nv, 'ATTRIBUTES'), componentType, count: nv, type, ...(normalized && { normalized }), ...mm }); return acc.length - 1; };
    const mm = { min: [32767, 32767, 32767], max: [-32767, -32767, -32767] }; P.forEach((x, i) => { if (i % 4 < 3) { mm.min[i % 4] = Math.min(mm.min[i % 4], x); mm.max[i % 4] = Math.max(mm.max[i % 4], x); } });
    const attributes = { POSITION: at(P, 8, 5122, 'VEC3', true, mm), NORMAL: at(N, 4, 5120, 'VEC3', true), COLOR_0: at(C, 4, 5121, 'VEC3', true), TEXCOORD_0: at(U, 4, 5123, 'VEC2', true), JOINTS_0: at(J, 4, 5121, 'VEC4'), WEIGHTS_0: at(W, 4, 5121, 'VEC4', true) };
    const curto = nv < 65536 ? Uint16Array.from(g.ix) : g.ix; acc.push({ bufferView: poe(curto, curto.BYTES_PER_ELEMENT, curto.length, 'TRIANGLES'), componentType: curto.BYTES_PER_ELEMENT === 2 ? 5123 : 5125, count: curto.length, type: 'SCALAR' });
    materiais.push(g.material); primitivas.push({ attributes, indices: acc.length - 1, material: materiais.length - 1 });
  }
  // A volta ao tamanho real entra nas matrizes do esqueleto: M · T(meio) · S(esc)
  const inv = new Float32Array(inversas.length); for (let k = 0; k < inv.length; k += 16) for (let r = 0; r < 4; r++) { for (let c = 0; c < 3; c++) inv[k + c * 4 + r] = inversas[k + c * 4 + r] * esc; inv[k + 12 + r] = inversas[k + 12 + r] + [0, 1, 2].reduce((s, c) => s + inversas[k + c * 4 + r] * meio[c], 0); }
  acc.push({ bufferView: poe(inv, 64, inv.length / 16), componentType: 5126, count: inv.length / 16, type: 'MAT4' }); const ibm = acc.length - 1, tempos = new Map();
  const animations = animacoes.map((a) => { const channels = [], samplers = []; for (const c of a.canais) {
    if (c.via === 'translation' && c.no !== j.skins[0].joints[0]) { const f = c.v.length / 3, parado = [0, 1, 2].every((i) => { for (let q = 0; q < f; q++) if (Math.abs(c.v[q * 3 + i] - (j.nodes[c.no].translation?.[i] ?? 0)) > 2e-4) return false; return true; }); if (parado) continue; }
    const ch = [...c.t].join(); if (!tempos.has(ch)) { acc.push({ bufferView: poe(c.t, 4, c.t.length), componentType: 5126, count: c.t.length, type: 'SCALAR', min: [c.t[0]], max: [c.t.at(-1)] }); tempos.set(ch, acc.length - 1); }
    const giro = c.via === 'rotation', n = c.t.length, d = giro ? Int16Array.from(c.v, (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767)) : c.v; acc.push({ bufferView: poe(d, giro ? 8 : 12, n, 'ATTRIBUTES'), componentType: giro ? 5122 : 5126, count: n, type: giro ? 'VEC4' : 'VEC3', ...(giro && { normalized: true }) }); delete views.at(-1).byteStride; samplers.push({ input: tempos.get(ch), output: acc.length - 1 }); channels.push({ sampler: samplers.length - 1, target: { node: c.no, path: c.via } }); }
    return { name: a.name, channels, samplers }; });
  const ext = ['KHR_mesh_quantization', 'EXT_meshopt_compression'], saida = { asset: { version: '2.0', extras }, extensionsUsed: ext, extensionsRequired: ext, scene: j.scene ?? 0, scenes: j.scenes, nodes: j.nodes, materials: materiais, meshes: [{ primitives: primitivas }], skins: [{ ...j.skins[0], inverseBindMatrices: ibm }], animations, accessors: acc, bufferViews: views, buffers: [{ byteLength: tam }, { byteLength: falso, extensions: { EXT_meshopt_compression: { fallback: true } } }] };
  let t = Buffer.from(JSON.stringify(saida)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const bin = Buffer.concat(pedacos), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + t.length + bin.length, 8); h.writeUInt32LE(t.length, 12); h.write('JSON', 16); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4); fs.writeFileSync(arq, Buffer.concat([h, t, h2, bin]));
  console.log(arq.split('/').pop(), `${Math.round((28 + t.length + bin.length) / 1024)} KB`, Object.entries(partes).map(([n, g]) => `${n} ${g.ix.length / 3}`).join(', '));
}
