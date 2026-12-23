// adegan.js: tampilan 3D medan dengan three.js.
// Tumbuhan di dekat pelari memakai model penuh; yang jauh memakai gambar pohon (impostor) yang dirender dari model yang sama.
(function () {
'use strict';
const T3 = THREE, { K, hash2, jepit, derau } = Dunia, LUAR = 200;
const KUAL = {
  ringan: { jarak: 190, dekat: 17, semak: 13, semakJauh: 55, rumput: 13, bayang: 0, pr: 1, mask: 1024, aa: false },
  sedang: { jarak: 290, dekat: 28, semak: 20, semakJauh: 85, rumput: 28, bayang: 1024, pr: 1.25, mask: 2048, aa: true },
  tinggi: { jarak: 400, dekat: 42, semak: 30, semakJauh: 120, rumput: 46, bayang: 2048, pr: 2, mask: 2048, aa: true }
};
// ---------- berkas aset, dimuat sekali
let aset = null;
function muatAset(lapor) {
  if (aset) return aset;
  const G = { daun1: 'webp', daun2: 'webp', pelepah: 'webp', pakis: 'webp', rumput: 'webp', kulit1: 'jpg', kulit2: 'jpg', kulit_normal: 'jpg', serasah: 'jpg', rumput_tanah: 'jpg', jalur: 'jpg', tanah_normal: 'jpg', air_normal: 'jpg', batu_warna: 'jpg', batu_normal: 'jpg', langit: 'jpg', malam: 'jpg' };
  const n = Object.keys(G).length + 1; let k = 0; const satu = v => { lapor?.(++k, n); return v; };
  const gambar = u => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('Gagal memuat ' + u)); i.src = u; });
  aset = Promise.all([fetch('aset/model.json').then(r => { if (!r.ok) throw new Error('Gagal memuat model'); return r.json(); }).then(satu), ...Object.entries(G).map(([a, e]) => gambar(`aset/${a}.${e}`).then(i => satu([a, i])))]).then(([m, ...g]) => ({ m, g: Object.fromEntries(g) }));
  aset.catch(() => { aset = null; }); return aset;
}
const bait = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
function urai(o) { const g = new T3.BufferGeometry(), p = new Int16Array(bait(o.p)), f = new Float32Array(p.length); for (let i = 0; i < p.length; i++) f[i] = p[i] / 32767 * o.R; g.setAttribute('position', new T3.BufferAttribute(f, 3)); g.setAttribute('normal', new T3.BufferAttribute(new Int8Array(bait(o.n)), 3, true)); g.setAttribute('uv', new T3.BufferAttribute(new Float32Array(bait(o.u)), 2)); g.setIndex(new T3.BufferAttribute(new Uint16Array(bait(o.i)), 1)); return g; }
// tajuk: normal mengembang dari pusat supaya cahaya jatuh lembut, bagian dalam digelapkan
function tajuk(g) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, cy = b.min.y + (b.max.y - b.min.y) * .42, rx = (b.max.x - b.min.x) / 2, ry = (b.max.y - b.min.y) / 2, N = new Float32Array(p.count * 3), C = new Float32Array(p.count * 3), v = new T3.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i) / rx, (p.getY(i) - cy) / ry, p.getZ(i) / rx); const d = Math.min(1, v.length()), c = .5 + .5 * d * d * (.75 + .25 * jepit(v.y + .5, 0, 1)); C.fill(c, i * 3, i * 3 + 3); v.y += .35; v.normalize(); v.toArray(N, i * 3); } g.setAttribute('normal', new T3.BufferAttribute(N, 3)); g.setAttribute('color', new T3.BufferAttribute(C, 3)); return g; }
const putihkan = g => { g.setAttribute('color', new T3.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
// roset pelepah melengkung (palem dan pakis)
function roset(n, L, w, y0, angkat, jatuh, seg, benih) {
  const P = [], N = [], U = [], C = [], I = [];
  for (let f = 0; f < n; f++) {
    const a = f / n * 6.283 * (n > 10 ? 1.618 * 3 : 1) + hash2(f, 1, benih) * .5, c = Math.cos(a), s = Math.sin(a), up = angkat * (.55 + .75 * hash2(f, 2, benih)), l = L * (.82 + .3 * hash2(f, 3, benih)), k0 = P.length / 3;
    for (let i = 0; i <= seg; i++) { const t = i / seg, r = l * (t - .12 * t * t * t), h = y0 + l * (up * t - jatuh * t * t * (1.1 - up * .3)); for (const e of [-1, 0, 1]) { const q = e * w * .5; P.push(c * r - s * q, h - Math.abs(e) * w * .13, s * r + c * q); N.push(c * .35 - s * e * .3, .85, s * .35 + c * e * .3); U.push(.5 + e * .5, t); const g = .55 + .45 * t; C.push(g, g, g); } if (i) for (const e of [0, 1]) { const k = k0 + (i - 1) * 3 + e; I.push(k, k + 1, k + 4, k, k + 4, k + 3); } }
  }
  const g = new T3.BufferGeometry(); for (const [k, v, m] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new T3.Float32BufferAttribute(v, m)); g.setIndex(I); return g;
}
function batangPalem(h) { const g = new T3.CylinderGeometry(.13, .21, h, 8, 6, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2; p.setXYZ(i, p.getX(i) + .45 * (y / h) ** 2 - .45 * y / h, y - .2, p.getZ(i)); } const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), u.getY(i) * 5); g.computeVertexNormals(); return putihkan(g); }

async function buat(D, kanvas, opsi) {
  const { m: MODEL, g: IMG } = await muatAset(opsi.lapor);
  const Q = { ...KUAL[opsi.kualitas] || KUAL.sedang }, malam = opsi.malam, kabut = opsi.kabut, S = D.S;
  const R = new T3.WebGLRenderer({ canvas: kanvas, antialias: Q.aa, powerPreference: 'high-performance' });
  let pr = Math.min(devicePixelRatio || 1, Q.pr); R.setPixelRatio(pr);
  R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = malam ? 1.1 : kabut ? .95 : 1.12;
  const adaBayang = Q.bayang && !kabut; R.shadowMap.enabled = !!adaBayang; R.shadowMap.type = T3.PCFSoftShadowMap;
  const sampah = [], simpan = o => { sampah.push(o); return o; };
  const tek = (n, ulang, srgb = true) => { const t = simpan(new T3.Texture(IMG[n])); if (srgb) t.colorSpace = T3.SRGBColorSpace; if (ulang) t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = opsi.kualitas === 'tinggi' ? 8 : 4; t.needsUpdate = true; return t; };

  // ---------- cahaya, langit, kabut udara
  const jarak = malam ? 95 : kabut ? 62 : Q.jarak, A = new T3.Scene(), cakrawala = new T3.Color();
  if (malam) cakrawala.setRGB(.012, .016, .024); else if (kabut) cakrawala.setRGB(.70, .75, .74, T3.SRGBColorSpace); else cakrawala.setRGB(.75, .83, .85, T3.SRGBColorSpace);
  A.background = cakrawala; A.fog = new T3.Fog(cakrawala, malam ? 14 : kabut ? 2 : jarak * .1, jarak);
  const kam = new T3.PerspectiveCamera(66, 1, .12, jarak + 120); kam.rotation.order = 'YXZ'; A.add(kam);
  const arahSurya = new T3.Vector3(-50, 62, 37).normalize(), cahaya = (tujuan, bulan) => {
    tujuan.add(new T3.HemisphereLight(malam ? 0x44608f : kabut ? 0xe2eaec : 0xbcd8f2, malam ? 0x0b0d0c : 0x77694a, malam ? .34 : kabut ? 2.7 : 2.35));
    const d = new T3.DirectionalLight(malam ? 0x86a4d8 : 0xffe9c4, malam ? .10 : kabut ? .25 : 3.6); tujuan.add(d, d.target); return d; };
  const surya = cahaya(A);
  if (adaBayang && !malam) { surya.castShadow = true; surya.shadow.mapSize.set(Q.bayang, Q.bayang); const b = opsi.kualitas === 'tinggi' ? 40 : 28; Object.assign(surya.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 5, far: 260 }); surya.shadow.bias = -.0004; surya.shadow.normalBias = .06; surya.shadow.radius = 2.2; }
  if (malam) { const s = new T3.SpotLight(0xfff0d2, 44, 105, .62, .8, .85); s.position.set(.12, .12, 0); s.target.position.set(0, -.07, -1); if (adaBayang) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.002; s.shadow.camera.near = .6; } kam.add(s, s.target); }
  let kubah = null;
  if (!kabut) { kubah = new T3.Mesh(new T3.SphereGeometry(jarak + 60, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), new T3.MeshBasicMaterial({ map: tek(malam ? 'malam' : 'langit'), side: T3.BackSide, fog: false, depthWrite: false })); kubah.renderOrder = -1; kubah.rotation.y = Math.atan2(-arahSurya.z, arahSurya.x); kubah.frustumCulled = false; A.add(kubah); }
  // pantulan langit untuk air
  const pm = new T3.PMREMGenerator(R), skyA = new T3.Scene(); skyA.background = cakrawala; if (kubah) { const k = kubah.clone(); k.geometry = simpan(new T3.SphereGeometry(40, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)); skyA.add(k); } const rtLangit = simpan(pm.fromScene(skyA, 0, .1, 100)); pm.dispose();

  // ---------- bahan bersama: angin, tembus cahaya
  const U = { waktu: { value: 0 }, angin: { value: opsi.tenang ? 0 : 1 }, pusat: { value: new T3.Vector2(-1e4, 0) }, rP: { value: Q.dekat }, rS: { value: Q.semak }, suryaMata: { value: new T3.Vector3() }, kam: { value: new T3.Vector3() }, rRumput: { value: Q.rumput } };
  const tembus = malam ? 0 : kabut ? .1 : .55;
  const tumbuhan = (o, lentur, daun, pudar) => { const m = simpan(new T3.MeshLambertMaterial({ vertexColors: true, ...o }));
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float waktu, angin, rRumput; uniform vec3 kam;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 akar = instanceMatrix[3].xyz; float fase = waktu * 1.3 + akar.x * .35 + akar.z * .27;
        ${pudar ? 'transformed *= 1. - smoothstep(rRumput * .72, rRumput, distance(akar.xz, kam.xz));' : ''}
        float ay = max(position.y, 0.) * ${lentur.toFixed(3)} * angin;
        transformed.x += ay * (sin(fase) + .45 * sin(fase * 2.3 + position.y)); transformed.z += ay * .7 * cos(fase * .83 + position.x * .4);
      #endif`);
      if (daun) { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 suryaMata;').replace('#include <normal_fragment_begin>', T3.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <opaque_fragment>', `float lawan = pow(clamp(dot(-normalize(vViewPosition), suryaMata), 0., 1.), 3.); outgoingLight += diffuseColor.rgb * vec3(1.05, 1.1, .5) * lawan * ${tembus.toFixed(2)};\n#include <opaque_fragment>`); } };
    m.customProgramCacheKey = () => [lentur, daun, pudar, tembus].join(); return m; };
  const nK = tek('kulit_normal', true, false), kulit = [tek('kulit1', true), tek('kulit2', true)], d1 = tek('daun1'), d2 = tek('daun2'), dp = tek('pelepah'), dk = tek('pakis');
  const daunan = (map, c, l) => tumbuhan({ map, color: new T3.Color(c).multiply(new T3.Color(1.75, 1.42, 1.6)), alphaTest: .38, side: T3.DoubleSide }, l, true), kayu = (i, c, l) => tumbuhan({ map: kulit[i], color: c, normalMap: Q.aa ? nK : null }, l, false);
  const pohonan = (nama, mb, md) => { const g = urai(MODEL[nama].batang), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), u.getY(i) * 3); return [[simpan(putihkan(g)), mb], [simpan(tajuk(urai(MODEL[nama].daun))), md]]; };
  const kayuA = kayu(0, 0xd9cdb8, .004), kayuB = kayu(1, 0xd8d2c6, .003);
  const JENIS = [ // bagian, tinggi, setengah lebar untuk impostor
    { b: pohonan('lebar1', kayuA, daunan(d1, 0xb5c79a, .006)), h: 13.4, w: 6.2 }, { b: pohonan('lebar2', kayuB, daunan(d2, 0x9db489, .006)), h: 11.4, w: 6.6 },
    { b: pohonan('tinggi', kayuB, daunan(d1, 0x8fae8c, .004)), h: 19.4, w: 6.2 },
    { b: [[simpan(batangPalem(7.4)), kayu(1, 0xb9ac98, .006)], [simpan(roset(17, 3.7, 1.25, 7.1, .62, .95, 5, 3)), daunan(dp, 0xd2d8a4, .007)]], h: 10, w: 4.2 },
    { b: pohonan('muda', kayuA, daunan(d2, 0xb7c79a, .012)), h: 4.8, w: 2.1 },
    { b: pohonan('semak1', kayuA, daunan(d2, 0xb9c795, .02)), h: 1.9, w: 1.6 }, { b: pohonan('semak2', kayuA, daunan(d1, 0x9cb884, .018)), h: 2.7, w: 1.7 },
    { b: [[simpan(roset(11, 1.15, .42, .06, .85, .72, 4, 8)), daunan(dk, 0xd0dcb4, .05)]], h: 1.0, w: 1.25 }];
  const batuG = [1, 2, 3].map(i => simpan(urai(MODEL['batu' + i].batu))), mBatu = simpan(new T3.MeshLambertMaterial({ map: tek('batu_warna'), normalMap: tek('batu_normal', false, false), color: 0xe4e0d8 }));

  // ---------- atlas impostor: 8 jenis x 2 sudut
  const UB = 4, px = opsi.kualitas === 'ringan' ? 256 : 512, atlas = simpan(new T3.WebGLRenderTarget(UB * px, UB * px, { type: T3.HalfFloatType, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter, magFilter: T3.LinearFilter }));
  { const sc = new T3.Scene(), d = cahaya(sc), o = new T3.OrthographicCamera(-1, 1, 1, -1, .1, 80); if (!malam) d.intensity *= .8; d.position.set(-6, 9, 7); const c0 = new T3.Color(), a0 = R.getClearAlpha(); R.getClearColor(c0); R.setRenderTarget(atlas); R.setClearColor(new T3.Color(.02, .035, .012), 0); R.clear(); const ac = R.autoClear; R.autoClear = false; const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; U.suryaMata.value.set(0, 0, 1);
    JENIS.forEach((j, k) => { for (let v = 0; v < 2; v++) { const g = new T3.Group(); j.b.forEach(([ge, m]) => g.add(new T3.Mesh(ge, m))); g.rotation.y = v * 2.2 + .4; sc.add(g); Object.assign(o, { left: -j.w * 1.04, right: j.w * 1.04, bottom: -.02 * j.h, top: j.h * 1.02 }); o.position.set(0, 0, 40); o.updateProjectionMatrix(); const t = k * 2 + v, x = t % UB * px, y = (t / UB | 0) * px; atlas.viewport.set(x, y, px, px); atlas.scissor.set(x, y, px, px); atlas.scissorTest = true; R.setRenderTarget(atlas); R.render(sc, o); sc.remove(g); } });
    atlas.scissorTest = false; atlas.viewport.set(0, 0, UB * px, UB * px); R.setRenderTarget(null); R.autoClear = ac; R.shadowMap.enabled = sh; R.setClearColor(c0, a0); }
  const mImp = simpan(new T3.ShaderMaterial({ fog: true, uniforms: { ...T3.UniformsUtils.clone(T3.UniformsLib.fog), atlas: { value: atlas.texture }, pusat: U.pusat, rP: U.rP, rS: U.rS, surya: { value: new T3.Vector2(arahSurya.x, arahSurya.z).normalize() }, malam: { value: malam ? 1 : 0 } },
    vertexShader: `attribute vec4 letak; attribute vec4 rupa; uniform vec2 pusat; uniform float rP, rS; uniform vec2 surya; varying vec2 vU; varying vec3 vT;
      #include <fog_pars_vertex>
      void main(){ vec3 c = letak.xyz; float ubin = rupa.x; vec2 k = c.xz - cameraPosition.xz; float d = length(k); vec2 r = vec2(-k.y, k.x) / max(d, .001);
        float batas = rupa.y > 0. ? rP : rS; float ada = step(batas, distance(c.xz, pusat)); float w = abs(rupa.y), h = rupa.z;
        vec3 p = c + vec3(r.x, 0., r.y) * position.x * w * ada + vec3(0., 1., 0.) * position.y * h * ada;
        vU = (vec2(mod(ubin, 4.), floor(ubin / 4.)) + vec2(.5 + position.x * .5 * .985, .004 + position.y * .985)) / 4.;
        float s = dot(k / max(d, .001), surya); vT = vec3(letak.w) * mix(1.12, .62, clamp(s * .5 + .5, 0., 1.)); vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D atlas; varying vec2 vU; varying vec3 vT;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec4 t = texture2D(atlas, vU); if (t.a < .33) discard; gl_FragColor = vec4(t.rgb / max(t.a, .4) * vT, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` }));

  // ---------- tanah
  const luarnya = (x, y) => Math.max(0, -x, -y, x - S, y - S);
  const HT = (x, y) => { const d = luarnya(x, y); return D.tinggi(x, y) + (d ? d * .13 * (.75 + .7 * derau(x / 90, y / 90, 5)) : 0); };
  const E = S + 2 * LUAR, tk = Q.mask, kt = tk / E, tc = document.createElement('canvas'); tc.width = tc.height = tk; const mx = x => (x + LUAR) * kt, my = y => (S + LUAR - y) * kt;
  { const g = tc.getContext('2d'), im = g.createImageData(tk, tk), d = im.data, W = { [K.HUTAN]: [46, 235], [K.BUKA]: [246, 255], [K.SEMIBUKA]: [190, 245], [K.HIJAU1]: [120, 215], [K.HIJAU2]: [130, 195], [K.HIJAU3]: [110, 170], [K.RAWA]: [205, 140], [K.AIR]: [40, 120] };
    for (let py = 0, o = 0; py < tk; py++) for (let p = 0; p < tk; p++, o += 4) { const x = (p + .5) / kt - LUAR, y = S + LUAR - (py + .5) / kt, w = W[D.vegetasi(x, y)], n = derau(x / 7, y / 7, 77), n2 = derau(x / 26, y / 26, 78); d[o] = jepit(w[0] + 70 * n + 45 * n2, 0, 255); d[o + 1] = 0; d[o + 2] = jepit(w[1] + 26 * n2 + 14 * n, 0, 255); d[o + 3] = 255; }
    g.putImageData(im, 0, 0);
    const bl = document.createElement('canvas'); bl.width = bl.height = 64; { const b = bl.getContext('2d'), l = b.createRadialGradient(32, 32, 2, 32, 32, 32); l.addColorStop(0, 'rgba(0,0,0,.42)'); l.addColorStop(.5, 'rgba(0,0,0,.24)'); l.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = l; b.fillRect(0, 0, 64, 64); }
    const n0 = Math.floor(-60 / D.SELP), n1 = Math.ceil((S + 60) / D.SELP), rb = [5.4, 4.6, 2.6, 1.7]; for (let j = n0; j < n1; j++) for (let i = n0; i < n1; i++) { const p = D.pohon(i, j); if (p) { const r = rb[p.jenis] * p.s * kt; g.drawImage(bl, mx(p.x + 1.2) - r, my(p.y + .9) - r, 2 * r, 2 * r); } }
    g.lineCap = g.lineJoin = 'round'; const gr = (p, w, c) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(mx(x), my(y))); g.lineWidth = w * kt; g.strokeStyle = c; g.stroke(); };
    D.sungai.forEach(p => { gr(p, 5.5, 'rgba(90,60,120,.5)'); gr(p, 3, 'rgba(20,70,62,.92)'); });
    D.kolam.forEach(p => { g.beginPath(); for (let t = 0; t < 6.3; t += .2) { const r = D.tepiKolam(p, t) * 1.12; g.lineTo(mx(p.x + Math.cos(t) * r), my(p.y + Math.sin(t) * r)); } g.closePath(); g.fillStyle = 'rgba(20,150,110,.9)'; g.fill(); });
    D.jalur.forEach(j => { const w = j.jenis === 'jalan' ? 3.2 : 1.7; gr(j.p, w + 1.3, 'rgba(90,150,215,.55)'); gr(j.p, w, 'rgba(15,255,240,.95)'); }); }
  const mask = simpan(new T3.CanvasTexture(tc)); mask.anisotropy = 4;
  const nT = tek('tanah_normal', true, false); nT.repeat.set(E / 2.6, E / 2.6);
  const mTanah = simpan(new T3.MeshLambertMaterial({ map: mask, normalMap: nT, normalScale: new T3.Vector2(1.1, 1.1) })), TU = { tS: { value: tek('serasah', true) }, tR: { value: tek('rumput_tanah', true) }, tJ: { value: tek('jalur', true) } };
  mTanah.onBeforeCompile = s => { Object.assign(s.uniforms, TU); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tS, tR, tJ;').replace('#include <map_fragment>', `
    vec3 mk = texture2D(map, vMapUv).rgb; vec2 w = vMapUv * ${E.toFixed(1)}; float jauh = smoothstep(18., 90., length(vViewPosition)); mat2 pt = mat2(.8, .6, -.6, .8);
    vec3 a = mix(texture2D(tS, w / 2.6).rgb, texture2D(tS, pt * w / 11.).rgb, .25 + .5 * jauh);
    vec3 b = mix(texture2D(tR, w / 2.1).rgb, texture2D(tR, pt * w / 13.).rgb, .35 + .45 * jauh);
    vec3 c = mix(texture2D(tJ, w / 1.9).rgb, texture2D(tJ, pt * w / 9.).rgb, .3 + .4 * jauh);
    float ha = dot(a, vec3(.4)), gb = clamp((mk.r - .5) * 2.6 + .5 + (.22 - ha) * 1.4, 0., 1.), gj = clamp((mk.g - .45) * 3. + .5 + (ha - .2) * .8, 0., 1.);
    vec3 tn = mix(mix(a, b, gb), c, gj); float lb = texture2D(tR, w / 71.).g + .55; diffuseColor.rgb = tn * mix(.32, 1.06, mk.b) * mix(1., lb, .55);`); };
  const { N, C } = D, PT = 25, terisi = new T3.Group(); A.add(terisi);
  const petak = (x0, y0, lx, ly, c) => { const nx = Math.round(lx / c), ny = Math.round(ly / c), P = [], V = [], Nn = [], I = [], H = new Float32Array((nx + 3) * (ny + 3)); for (let j = -1; j <= ny + 1; j++) for (let i = -1; i <= nx + 1; i++) H[(j + 1) * (nx + 3) + i + 1] = HT(x0 + i * c, y0 + j * c);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = (j + 1) * (nx + 3) + i + 1, x = x0 + i * c, y = y0 + j * c, gx = (H[k + 1] - H[k - 1]) / (2 * c), gy = (H[k + nx + 3] - H[k - nx - 3]) / (2 * c), l = Math.hypot(gx, gy, 1); P.push(x, H[k], -y); V.push((x + LUAR) / E, (y + LUAR) / E); Nn.push(-gx / l, 1 / l, gy / l); if (i < nx && j < ny) { const a = j * (nx + 1) + i, e = a + nx + 1; I.push(a, a + 1, e + 1, a, e + 1, e); } }
    const g = simpan(new T3.BufferGeometry()); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(V, 2)); g.setAttribute('normal', new T3.Float32BufferAttribute(Nn, 3)); g.setIndex(I); const m = new T3.Mesh(g, mTanah); m.receiveShadow = true; m.matrixAutoUpdate = false; terisi.add(m); };
  for (let j = 0; j < N - 1; j += PT) for (let i = 0; i < N - 1; i += PT) petak(i * C, j * C, Math.min(PT, N - 1 - i) * C, Math.min(PT, N - 1 - j) * C, C);
  for (let u = -LUAR; u < S + LUAR; u += 200) { petak(u, -LUAR, 200, LUAR, 8); petak(u, S, 200, LUAR, 8); if (u >= 0 && u < S) { petak(-LUAR, u, LUAR, 200, 8); petak(S, u, LUAR, 200, 8); } }

  // ---------- air
  const nA = tek('air_normal', true, false), nB = nA.clone(); simpan(nB); nA.repeat.set(1, 1); nB.needsUpdate = true;
  const air = o => simpan(new T3.MeshStandardMaterial({ color: 0x1d3a34, roughness: .07, metalness: 0, envMap: rtLangit.texture, envMapIntensity: malam ? .5 : .95, transparent: true, opacity: .86, normalMap: nA, normalScale: new T3.Vector2(.13, .13), ...o }));
  const mKolam = air({}), mSungai = air({ color: 0x16302c, opacity: .8, normalMap: nB, normalScale: new T3.Vector2(.16, .16), envMapIntensity: malam ? .4 : .8 }), bidang = (P, V, I, m) => { const g = simpan(new T3.BufferGeometry()); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(V, 2)); g.setIndex(I); g.computeVertexNormals(); const q = new T3.Mesh(g, m); q.receiveShadow = true; A.add(q); };
  for (const p of D.kolam) { const P = [p.x, p.muka, -p.y], V = [p.x / 9, p.y / 9], I = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2, r = D.tepiKolam(p, t) * 1.15, x = p.x + Math.cos(t) * r, y = p.y + Math.sin(t) * r; P.push(x, p.muka, -y); V.push(x / 9, y / 9); if (i) I.push(0, i, i + 1); } bidang(P, V, I, mKolam); }
  for (const p of D.sungai) { const P = [], V = [], I = []; let l0 = 0; p.forEach(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = 1.25 + .4 * derau(x / 9, y / 9, 4), nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w, h = D.tinggi(x, y) + .17; if (i) l0 += Math.hypot(x - p[i - 1][0], y - p[i - 1][1]); P.push(x + nx, h, -(y + ny), x - nx, h, -(y - ny)); V.push(0, l0 / 2.5, .7, l0 / 2.5); if (i) { const k = 2 * i; I.push(k - 2, k, k - 1, k, k + 1, k - 1); } }); bidang(P, V, I, mSungai); }
  mSungai.side = T3.DoubleSide; mSungai.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `float tepi = min(vNormalMapUv.x, .7 - vNormalMapUv.x) / .35, gl = vNormalMapUv.y; tepi += .16 * sin(gl * 5.1 + (vNormalMapUv.x > .35 ? 2. : 0.)) + .1 * sin(gl * 12.7 + vNormalMapUv.x * 9.); diffuseColor.a *= smoothstep(.12, .62, tepi);`); };

  // ---------- benda tetap
  const taruh = (g, m, x, y, z, ry = 0, s = 1) => { const o = new T3.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; if (s.length) o.scale.set(...s); else o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; A.add(o); return o; };
  const kanvasTek = (w, h, fn, ulang) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = simpan(new T3.CanvasTexture(c)); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; if (ulang) t.wrapS = t.wrapT = T3.RepeatWrapping; return t; };
  const papan = kanvasTek(256, 256, g => { for (let i = 0; i < 8; i++) { const v = .75 + .4 * hash2(i, 1, 9); g.fillStyle = `rgb(${128 * v | 0},${98 * v | 0},${66 * v | 0})`; g.fillRect(i * 32, 0, 32, 256); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${hash2(i, k, 3) < .5 ? '40,26,14' : '190,160,120'},.16)`; g.fillRect(i * 32 + hash2(i, k, 4) * 30, hash2(i, k, 5) * 200, 1.4, 30 + hash2(i, k, 6) * 150); } g.fillStyle = '#1c120a'; g.fillRect(i * 32, 0, 2, 256); } }, true);
  const rumbia = kanvasTek(256, 256, g => { g.fillStyle = '#5b4a33'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 9; r++) for (let i = 0; i < 230; i++) { const x = hash2(i, r, 7) * 256, v = .5 + .7 * hash2(i, r, 8); g.strokeStyle = `rgb(${142 * v | 0},${116 * v | 0},${78 * v | 0})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, r * 28.4); g.lineTo(x + (hash2(i, r, 9) - .5) * 9, r * 28.4 + 26 + hash2(i, r, 2) * 10); g.stroke(); } }, true);
  const lamb = o => simpan(new T3.MeshLambertMaterial(o)), mPapan = lamb({ map: papan }), mRumbia = lamb({ map: rumbia, side: T3.DoubleSide }), mGelap = lamb({ color: 0x17110c }), mTiang = lamb({ map: kulit[1], color: 0x9c8a74 });
  const kotak = (w, h, d, x, y, z) => simpan(new T3.BoxGeometry(w, h, d).translate(x, y, z));
  const pondok = () => { const G = new T3.Group(), t = (g, m) => { const o = new T3.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); }; for (const x of [-2, 0, 2]) for (const z of [-1.7, 1.7]) t(kotak(.2, 2.2, .2, x, -.3, z), mTiang); t(kotak(5, .16, 4.3, 0, .82, .25), mPapan); t(kotak(4.3, 2.1, 3.1, 0, 1.95, -.2), mPapan); t(kotak(.95, 1.7, .08, .7, 1.75, 1.36), mGelap); t(kotak(.9, .75, .08, -1.1, 2.15, 1.36), mGelap); t(kotak(.08, .8, 1, 2.16, 2.1, -.2), mGelap); for (const x of [-2.3, 2.3]) t(kotak(.13, 2.2, .13, x, 1.9, 2.2), mTiang);
    const a = simpan(new T3.PlaneGeometry(5.9, 3.5, 1, 1)); a.attributes.uv.array.forEach((v, i, u) => { u[i] = v * (i % 2 ? 2 : 3); }); for (const s of [1, -1]) { const o = new T3.Mesh(a, mRumbia); o.castShadow = o.receiveShadow = true; o.position.set(0, 3.82, .3 + s * 1.36); o.rotation.x = -Math.PI / 2 + s * .62; G.add(o); }
    const tr = simpan(new T3.BufferGeometry()); tr.setAttribute('position', new T3.Float32BufferAttribute([2.15, 3, 1.35, 2.15, 3, -1.75, 2.15, 4.35, .05, -2.15, 3, 1.35, -2.15, 4.35, .05, -2.15, 3, -1.75], 3)); tr.setAttribute('uv', new T3.Float32BufferAttribute([0, 0, 1, 0, .5, 1, 0, 0, .5, 1, 1, 0], 2)); tr.computeVertexNormals(); t(tr, mPapan); for (let i = 0; i < 3; i++) t(kotak(1.1, .1, .32, .7, .62 - i * .27, 2.5 + i * .3), mPapan); return G; };
  const besar = [[simpan(urai(MODEL.besar.batang)), lamb({ map: kulit[0], normalMap: nK, color: 0xcfc2ac })], [simpan(tajuk(urai(MODEL.besar.daun))), daunan(d1, 0x9ab583, 0)]]; { const u = besar[0][0].attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3, u.getY(i) * 3); }
  for (const f of D.fitur) { const h = D.tinggi(f.x, f.y); if (f.jenis === 'batu') { const i = Math.floor(f.r * 97) % 3; taruh(batuG[i], mBatu, f.x, h - f.r * .22, -f.y, f.r * 9, [f.r * 1.08, f.r * (i === 1 ? 1.35 : 1), f.r * 1.08]); } if (f.jenis === 'pondok') { let l = -Infinity; for (const [a, b] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) l = Math.max(l, D.tinggi(f.x + a, f.y + b)); const g = pondok(); g.position.set(f.x, l - .35, -f.y); g.rotation.y = Math.PI - f.hadap; A.add(g); } if (f.jenis === 'pohon') besar.forEach(([g, m]) => taruh(g, m, f.x, h - .25, -f.y, f.x)); }
  D.tebing.forEach((t, n) => { for (let i = 0; i < t.p.length - 1; i++) for (const u of [.15, .65]) { const x = t.p[i][0] * (1 - u) + t.p[i + 1][0] * u, y = t.p[i][1] * (1 - u) + t.p[i + 1][1] * u, s = 1.75 + .5 * hash2(i, n, u * 10); taruh(batuG[(i + n + (u > .5)) % 3], mBatu, x + t.nx * 1.3, D.tinggi(x - t.nx * 1.5, y - t.ny * 1.5) - .7, -(y + t.ny * 1.3), i * 2.1 + u * 5 + n, [s, s * ((i + n + (u > .5)) % 3 === 1 ? 1.75 : 1.2), s]); } });

  // ---------- bendera titik kontrol dan gerbang
  const jingga = new T3.Color(0xf4560f), putih = new T3.Color(0xf6f4ec), gPrisma = simpan(new T3.BufferGeometry()); { const P = [], W = [], w = .32, h = .6, Vt = [0, 1, 2].map(i => [Math.sin(i * 2.0944) * w, Math.cos(i * 2.0944) * w]); for (let i = 0; i < 3; i++) { const a = Vt[i], b = Vt[(i + 1) % 3]; for (const [q, c] of [[[a[0], 1.35, a[1], b[0], 1.35 - h, b[1], a[0], 1.35 - h, a[1]], jingga], [[a[0], 1.35, a[1], b[0], 1.35, b[1], b[0], 1.35 - h, b[1]], putih]]) { P.push(...q); for (let k = 0; k < 3; k++) W.push(c.r, c.g, c.b); } } gPrisma.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); gPrisma.setAttribute('color', new T3.Float32BufferAttribute(W, 3)); gPrisma.computeVertexNormals(); }
  const mBendera = lamb({ vertexColors: true, side: T3.DoubleSide }); mBendera.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * ${malam ? '.035' : '.28'};\n#include <opaque_fragment>`); };
  const gTiang = simpan(new T3.CylinderGeometry(.022, .022, 1.75, 8).translate(0, .7, 0)), mBesi = lamb({ color: 0x55585a }), gKotakE = kotak(.13, .05, .19, 0, 1.6, .06), mMerah = lamb({ color: 0xc92a1a });
  const label = (teks, w, h, latar, tinta) => kanvasTek(256, Math.round(256 * h / w), g => { const H = g.canvas.height; g.fillStyle = latar; g.fillRect(0, 0, 256, H); g.fillStyle = tinta; g.font = `700 ${H * .8}px "Barlow Condensed", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(teks, 128, H * .54, 240); });
  const bendera = b => { const g = new T3.Group(), p = new T3.Mesh(gPrisma, mBendera), t = new T3.Mesh(gTiang, mBesi); p.castShadow = t.castShadow = true; const s = new T3.Sprite(simpan(new T3.SpriteMaterial({ map: label(String(b.kode), 2, 1, '#fff', '#111'), color: malam ? 0x777777 : 0xffffff }))); s.scale.set(.38, .19, 1); s.position.y = 1.78; g.add(t, p, s, new T3.Mesh(gKotakE, mMerah)); g.position.set(b.x, D.tinggi(b.x, b.y), -b.y); A.add(g); };
  const L = D.lintasan; L.titik.forEach(bendera); L.umpan.forEach(bendera);
  const gerbang = (b, teks, ke) => { const g = new T3.Group(), a = Math.atan2(ke.x - b.x, ke.y - b.y); for (const x of [-1.7, 1.7]) { const m = new T3.Mesh(gTiang, mBesi); m.scale.set(2.2, 1.7, 2.2); m.position.x = x; m.castShadow = true; g.add(m); } const gp = simpan(new T3.PlaneGeometry(3.4, .6)), mp = lamb({ map: label(teks, 3.4, .6, '#f0641e', '#fff') }); mp.emissive.set(malam ? 0x080402 : 0x3a1a0a); for (const [z, r] of [[.015, 0], [-.015, Math.PI]]) { const p = new T3.Mesh(gp, mp); p.position.set(0, 2.45, z); p.rotation.y = r; p.castShadow = !r; g.add(p); } g.position.set(b.x, D.tinggi(b.x, b.y), -b.y); g.rotation.y = -a; A.add(g); };
  gerbang(L.start, 'START', L.titik[0]); gerbang(L.finis, 'FINIS', L.titik[L.titik.length - 1]);

  // ---------- sebaran tumbuhan
  const jp = p => p.jenis === 0 ? (p.s * 1000 % 2 < 1 ? 0 : 1) : p.jenis + 1; // jenis 0 punya dua bentuk
  const sd = D.seed % 9999, SK = 2.5, semakPetak = new Map();
  const jauhDari = (x, y, r) => D.garisJalur.dekat(x, y, r).d > r && D.garisSungai.dekat(x, y, .7).d > .7 && D.bendera.every(b => Math.abs(b.x - x) > 3.4 || Math.abs(b.y - y) > 3.4) && D.fitur.every(f => Math.abs(f.x - x) > 2.8 || Math.abs(f.y - y) > 2.8);
  function semakDi(ci, cj) { // petak 25 m; k: 5 semak, 6 semak tinggi, 7 pakis, 8 batu kecil
    const key = (ci + 50) * 1000 + cj + 50; let l = semakPetak.get(key); if (l) return l; l = []; const n = 10;
    for (let j = cj * n; j < cj * n + n; j++) for (let i = ci * n; i < ci * n + n; i++) { const x = (i + hash2(i, j, sd + 1)) * SK, y = (j + hash2(i, j, sd + 2)) * SK, u = hash2(i, j, sd + 3), v = D.vegetasi(x, y), w = hash2(i, j, sd + 4), s = .75 + .55 * hash2(i, j, sd + 5), c = hash2(i, j, sd + 6); let k = -1;
      const ds = D.garisSungai.dekat(x, y, 4).d; if (ds > .7 && ds < 3 && u < .8) k = w < .72 ? 8 : 7; else if (u < [.17, .025, .13, .36, .62, .93, .14, 0][v]) k = v === K.HIJAU3 ? 6 : v === K.HIJAU2 ? (w < .55 ? 6 : 5) : v === K.HIJAU1 ? (w < .6 ? 5 : 7) : v === K.HUTAN ? (w < .84 ? 7 : w < .93 ? 5 : 8) : v === K.RAWA ? 7 : 5;
      if (k >= 0 && jauhDari(x, y, 1.9)) l.push({ k, x, y, h: HT(x, y), r: w * 40, s: k === 8 ? .12 + .3 * c * c : s, c }); }
    if (semakPetak.size > 700) semakPetak.clear(); semakPetak.set(key, l); return l;
  }
  // lapisan dekat: satu InstancedMesh per bagian model, diisi ulang setiap pelari bergerak beberapa meter
  const muatan = [150, 150, 130, 90, 260, 520, 700, 420, 260], kotakIsi = JENIS.map(j => j.b); kotakIsi.push([[batuG[1], mBatu]]);
  const luasan = (Q.dekat / 42) ** 2, dekat = kotakIsi.map((b, k) => { const n = Math.max(24, Math.ceil(muatan[k] * luasan * 1.15)); return b.map(([g, m]) => { const q = new T3.InstancedMesh(g, m, n); q.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); q.frustumCulled = false; q.count = 0; q.castShadow = k !== 7 && k !== 8; q.receiveShadow = true; q.userData.n = n; A.add(q); return q; }); });
  const o3 = new T3.Object3D(), wr = new T3.Color(), pusat = U.pusat.value;
  function isiDekat(x, y) {
    if (Math.hypot(pusat.x - x, -pusat.y - y) < Math.min(4, Q.semak * .25)) return; pusat.set(x, -y); const isi = kotakIsi.map(() => []);
    const c0 = D.SELP, n = Math.ceil(Q.dekat / c0) + 1, ci = Math.floor(x / c0), cj = Math.floor(y / c0); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const p = D.pohon(i, j); if (p && Math.hypot(p.x - x, p.y - y) < Q.dekat) isi[jp(p)].push([p.x, HT(p.x, p.y) - .12, p.y, hash2(i, j, 1) * 6.3, p.s, hash2(i, j, 2), .88 + .3 * hash2(i, j, 3)]); }
    const a = Math.floor((x - Q.semak) / 25), b = Math.floor((x + Q.semak) / 25), d = Math.floor((y - Q.semak) / 25), e = Math.floor((y + Q.semak) / 25); for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) for (const p of semakDi(i, j)) if (Math.hypot(p.x - x, p.y - y) < Q.semak) isi[p.k].push([p.x, p.h - (p.k === 8 ? .06 : .04), p.y, p.r, p.s, p.c, 1]);
    isi.forEach((l, k) => dekat[k].forEach(q => { const n = Math.min(l.length, q.userData.n); if (l.length > n) l.sort((u, v) => Math.hypot(u[0] - x, u[2] - y) - Math.hypot(v[0] - x, v[2] - y)); for (let i = 0; i < n; i++) { const p = l[i]; o3.position.set(p[0], p[1], -p[2]); o3.rotation.set(0, p[3], 0); o3.scale.set(p[4], p[4] * p[6], p[4]); o3.updateMatrix(); q.setMatrixAt(i, o3.matrix); const t = .8 + p[5] * .38; q.instanceColor.setXYZ(i, t * (.94 + p[5] * .14), t, t * .94); } q.count = n; q.instanceMatrix.needsUpdate = q.instanceColor.needsUpdate = true; }));
  }
  class Lapis { // petak yang dibuat dan dibuang mengikuti pelari
    constructor(uk, rad, isi) { Object.assign(this, { uk, rad, isi, m: new Map() }); }
    segar(x, y, maks) {
      const { uk, rad, m } = this, ci = Math.floor(x / uk), cj = Math.floor(y / uk), n = Math.ceil(rad / uk) + 1, mau = [];
      for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { if ((i + 1) * uk < -LUAR || (j + 1) * uk < -LUAR || i * uk > S + LUAR || j * uk > S + LUAR) continue; const d = Math.hypot((i + .5) * uk - x, (j + .5) * uk - y); if (d < rad + uk * .7 && !m.has(i * 1000 + j)) mau.push([d, i, j]); }
      mau.sort((a, b) => a[0] - b[0]); for (const [, i, j] of mau.slice(0, maks)) { const g = this.isi(i, j, uk); if (g) A.add(g); m.set(i * 1000 + j, { g, x: (i + .5) * uk, y: (j + .5) * uk }); }
      for (const [k, v] of m) if (Math.hypot(v.x - x, v.y - y) > rad + uk * 1.8) { if (v.g) { A.remove(v.g); v.g.isInstancedMesh ? v.g.dispose() : v.g.geometry.dispose(); } m.delete(k); }
      return Math.max(0, mau.length - maks);
    }
  }
  const kuad = { p: new T3.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3), i: new T3.Uint16BufferAttribute([0, 1, 2, 0, 2, 3], 1) };
  const impostor = (l, uk) => { if (!l.length) return null; const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', kuad.p); g.setIndex(kuad.i); g.instanceCount = l.length; const a = new Float32Array(l.length * 4), b = new Float32Array(l.length * 4), c = new T3.Vector3(); l.forEach((p, i) => { const j = JENIS[p.k]; a.set([p.x, p.h - .15, -p.y, .84 + p.c * .32], i * 4); b.set([p.k * 2 + (p.c * 97 % 2 | 0), (p.k < 5 ? 1 : -1) * j.w * 1.04 * p.s, j.h * 1.02 * p.s * (p.t || 1), 0], i * 4); c.x += p.x; c.y += p.h; c.z -= p.y; }); g.setAttribute('letak', new T3.InstancedBufferAttribute(a, 4)); g.setAttribute('rupa', new T3.InstancedBufferAttribute(b, 4)); c.multiplyScalar(1 / l.length); g.boundingSphere = new T3.Sphere(c, uk * 1.1 + 22); return new T3.Mesh(g, mImp); };
  const gRumput = simpan(new T3.BufferGeometry()); { const P = [], V = [], I = []; for (let i = 0; i < 3; i++) { const a = i * 1.047, c = Math.cos(a) * .55, s = Math.sin(a) * .55, k = i * 4; P.push(-c, -.04, -s, c, -.04, s, c, .62, s, -c, .62, -s); V.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); } gRumput.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); gRumput.setAttribute('uv', new T3.Float32BufferAttribute(V, 2)); gRumput.setAttribute('normal', new T3.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); gRumput.setAttribute('color', new T3.Float32BufferAttribute(P.map((_, i) => (i / 3 | 0) % 4 < 2 ? .5 : 1.08), 3)); gRumput.setIndex(I); }
  const mRumput = tumbuhan({ map: tek('rumput'), alphaTest: .4, side: T3.DoubleSide }, .09, true, true), JR = opsi.kualitas === 'ringan' ? 9 : 14;
  const lapis = [
    new Lapis(100, jarak, (ci, cj, uk) => { const l = [], n = uk / D.SELP; for (let j = cj * n; j < cj * n + n; j++) for (let i = ci * n; i < ci * n + n; i++) { const p = D.pohon(i, j); if (p) l.push({ k: jp(p), x: p.x, y: p.y, h: HT(p.x, p.y), s: p.s, c: hash2(i, j, 2), t: .88 + .3 * hash2(i, j, 3) }); } return impostor(l, uk); }),
    new Lapis(50, Math.min(jarak, Q.semakJauh), (ci, cj, uk) => { const l = []; for (const a of [0, 1]) for (const b of [0, 1]) for (const p of semakDi(ci * 2 + a, cj * 2 + b)) if (p.k < 8) l.push(p); return impostor(l, uk); }),
    new Lapis(10, Q.rumput, (ci, cj, uk) => { const l = []; for (let j = cj * JR; j < cj * JR + JR; j++) for (let i = ci * JR; i < ci * JR + JR; i++) { const x = (i + hash2(i, j, sd + 7)) * uk / JR, y = (j + hash2(i, j, sd + 8)) * uk / JR, v = D.vegetasi(x, y), u = hash2(i, j, sd + 9); if (u > [.07, .96, .62, .22, .22, .16, .85, 0][v] || D.garisJalur.dekat(x, y, 1.8).d < 1.35 || D.garisSungai.dekat(x, y, 1).d < 1) continue; l.push([x, HT(x, y), y, u * 90, (v === K.RAWA ? 1.35 : v === K.BUKA ? .85 : .7) * (.7 + .6 * hash2(i, j, sd + 10)), hash2(i, j, sd + 6)]); }
      if (!l.length) return null; const q = new T3.InstancedMesh(gRumput, mRumput, l.length); l.forEach((p, i) => { o3.position.set(p[0], p[1], -p[2]); o3.rotation.set(0, p[3], 0); o3.scale.setScalar(p[4]); o3.updateMatrix(); q.setMatrixAt(i, o3.matrix); const t = .85 + p[5] * .35; q.setColorAt(i, wr.setRGB(t * 1.04, t, t * .8)); }); q.receiveShadow = true; q.computeBoundingSphere(); return q; })];

  // ---------- putaran gambar
  const kanan = new T3.Vector3().crossVectors(new T3.Vector3(0, 1, 0), arahSurya).normalize(), atas = new T3.Vector3().crossVectors(arahSurya, kanan), bidik = new T3.Vector3(), lb = surya.shadow.camera.right * 2 / (Q.bayang || 1);
  let tua = 0, lama = 0, hitung = 0, jumlah = 0;
  function sesuaikan(dt) { // kualitas otomatis: turunkan ketajaman bila bingkai terlalu lambat
    if (!opsi.otomatis || dt <= 0 || dt > .4) return; jumlah += dt; if (++hitung < 50) return; const rata = jumlah / hitung; hitung = jumlah = 0; if (rata > .029 && lama < 5) { lama++; pr = Math.max(.6, pr * .82); R.setPixelRatio(pr); if (lama === 3) { surya.castShadow = false; } } }
  return {
    kam, R, adegan: A, tinggi: HT, get pr() { return pr; },
    ukuran(w, h) { R.setSize(w, h, false); kam.aspect = w / h; kam.fov = w < h ? 78 : 66; kam.updateProjectionMatrix(); },
    muat(x, y) { isiDekat(x, y); let n = 0; for (const l of lapis) n += l.segar(x, y, 8); return n; }, // dipakai saat memuat: ulangi sampai 0
    hangatkan() { R.compile(A, kam); },
    gambar(x, y, h, arah, dongak, dt = 0) {
      kam.position.set(x, h, -y); kam.rotation.set(dongak, -arah, 0); kam.updateMatrixWorld(); if (kubah) kubah.position.set(x, h - 4, -y);
      U.waktu.value += dt; U.kam.value.copy(kam.position); U.suryaMata.value.copy(arahSurya).transformDirection(kam.matrixWorldInverse); nA.offset.set(U.waktu.value * .012, U.waktu.value * .008); nB.offset.set(0, -U.waktu.value * .16);
      const m = surya.shadow.camera.right * .55; bidik.set(x + Math.sin(arah) * m, h, -y - Math.cos(arah) * m); const a = bidik.dot(kanan), b = bidik.dot(atas); bidik.addScaledVector(kanan, Math.round(a / lb) * lb - a).addScaledVector(atas, Math.round(b / lb) * lb - b);
      surya.target.position.copy(bidik); surya.position.copy(bidik).addScaledVector(arahSurya, 120); isiDekat(x, y); lapis[tua++ % 3].segar(x, y, 1); R.render(A, kam); sesuaikan(dt);
    },
    buang() { for (const l of lapis) for (const v of l.m.values()) if (v.g) v.g.isInstancedMesh ? v.g.dispose() : v.g.geometry.dispose(); dekat.flat().forEach(q => q.dispose()); if (kubah) { kubah.geometry.dispose(); kubah.material.dispose(); } sampah.forEach(o => o.dispose?.()); R.dispose(); }
  };
}
window.Adegan = { buat };
})();
