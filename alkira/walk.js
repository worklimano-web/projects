// 3D-прогулка по объекту: модель из Blender (model.json, web.json — tools/blender/web_export.py), three.js r170.
// Двери открываются при подходе, свет в помещении включается при входе и гаснет при выходе;
// выключатель у двери — нажать. Режимы: «Прогулка» (от первого лица) и «Сверху» (макет без потолка).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const EYE = 1.6, R = 0.28, WALK = 1.5, RUN = 2.8, DOOR_NEAR = 1.7;
const DOOR_SLACK = 0.32, DOOR_R = 0.12;
const PITCH = 0.62;                       // взгляд вверх-вниз — сдвигом кадра (как сдвиг объектива у архитекторов), не наклоном камеры
// угол обзора в прогулке — как глаз человека и постоянный (Олег 20.12): экран лёжа и ПК — 50° по вертикали (было 60 — широкоугольно);
// телефон стоя — 46° по ширине экрана: ширина не меняется, когда прячется адресная строка, — картинка не «прыгает»
const FOV_LAND = 50, HFOV_PORT = 46;   // проход в дверь: промах до 30 см вбок подводит в проём (Олег 18.12); в проёме тело уже — косяки не цепляют

export function createWalk(host, web, model, ui) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const cv = renderer.domElement;
  cv.className = 'gl';
  host.prepend(cv);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdbe6ef);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 500);
  const H = web.H;

  // ------------------------------------------------------------ материалы
  const lin = c => new THREE.Color().setRGB(c[0], c[1], c[2]);
  const aniso = renderer.capabilities.getMaxAnisotropy();
  function gridTex(base, g) {
    const S = 512, c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = '#' + lin(base).getHexString();
    x.fillRect(0, 0, S, S);
    const lw = Math.max(1.2, g.w / g.step * S);
    x.fillStyle = '#' + lin(g.line).getHexString();
    x.fillRect(0, 0, S, lw); x.fillRect(0, S - lw, S, lw); x.fillRect(0, 0, lw, S); x.fillRect(S - lw, 0, lw, S);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    return t;
  }
  const GRID = { floor: web.grids.floor, ceiling: web.grids.ceiling };
  const loader = new THREE.TextureLoader(), texCache = {};
  function tex(file) {
    if (!texCache[file]) {
      const t = loader.load('tex/' + file);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = aniso;
      texCache[file] = t;
    }
    return texCache[file];
  }
  function boxUV(P, N, n, ts, off) {             // как BOX-проекция Blender: по преобладающей оси нормали
    const uv = new Float32Array(n * 2), o = off || [0, 0];
    for (let i = 0; i < n; i++) {
      const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
      const ax = Math.abs(N[3 * i]), ay = Math.abs(N[3 * i + 1]), az = Math.abs(N[3 * i + 2]);
      let u, v;
      if (ay >= ax && ay >= az) { u = x - o[0]; v = -z - o[1]; }
      else if (ax >= az) { u = -z - o[1]; v = y; }
      else { u = x - o[0]; v = y; }
      uv[2 * i] = u / ts; uv[2 * i + 1] = v / ts;
    }
    return uv;
  }
  const mats = model.mats.map(rec => {
    if (rec.t > 0) {
      const frost = rec.k === 'frost';
      return new THREE.MeshStandardMaterial({
        color: frost ? 0xf1f5f4 : 0xe3f0f0, roughness: frost ? 0.55 : 0.05, metalness: 0,
        transparent: true, opacity: frost ? 0.8 : 0.14, depthWrite: false, side: THREE.DoubleSide
      });
    }
    const m = new THREE.MeshStandardMaterial({ color: lin(rec.c), roughness: rec.r, metalness: rec.m });
    if (rec.tx) {                                   // текстура (tools/blender/textures.py): пол, потолок, ткани, дуб, листья
      m.map = tex(rec.tx);
      if (rec.a) { m.alphaTest = 0.5; m.side = THREE.DoubleSide; }
    } else if (GRID[rec.k]) { m.map = gridTex(rec.c, GRID[rec.k]); m.color.set(0xffffff); }
    if (rec.e > 0) { m.emissive = lin(rec.c); m.emissiveIntensity = rec.k === 'led' ? 0.05 : 1.4; }
    return m;
  });

  // ------------------------------------------------------------ геометрия
  const groups = {};
  for (const g of ['arch', 'glass', 'door', 'ceil', 'furn', 'leaf', 'led', 'bled']) { groups[g] = new THREE.Group(); scene.add(groups[g]); }
  const leafGroups = new Map(), floorMeshes = [], solidMeshes = [], ledByRoom = new Map(), booths = new Map(), people = new Map();
  const RED = new THREE.Color(0.85, 0.07, 0.05), GREEN = new THREE.Color(0.08, 0.78, 0.32), busy0 = web.booths_busy || [];
  const glowTex = (() => {                         // мягкое свечение: ярко у источника (u = 0), к краю гаснет
    const c = document.createElement('canvas'); c.width = 256; c.height = 4;
    const g = c.getContext('2d'), im = g.createImageData(256, 4);
    for (let x = 0; x < 256; x++) { const a = Math.round(255 * Math.pow(1 - x / 255, 2.4)); for (let y = 0; y < 4; y++) { const o = (y * 256 + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = a; im.data[o + 3] = 255; } }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
  })();
  for (const r of model.meshes) {
    const n = r.p.length / 3;
    const P = new Float32Array(r.p.length), N = new Float32Array(r.q.length);
    for (let i = 0; i < P.length; i++) P[i] = r.p[i] / 1000;
    for (let i = 0; i < N.length; i++) N[i] = r.q[i] / 100;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(r.i) : Uint16Array.from(r.i), 1));
    const rec = model.mats[r.m];
    const gd = GRID[rec.k];
    if (rec.tx && rec.tm === 'uv' && r.u) {
      const uv = new Float32Array(r.u.length);
      for (let i = 0; i < uv.length; i++) uv[i] = r.u[i] / 1000;
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    } else if (rec.tx) {
      geo.setAttribute('uv', new THREE.BufferAttribute(boxUV(P, N, n, rec.ts, rec.to), 2));
    } else if (gd) {
      const uv = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { uv[2 * i] = (P[3 * i] - gd.off[0]) / gd.step; uv[2 * i + 1] = (-P[3 * i + 2] - gd.off[1]) / gd.step; }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    let mat = mats[r.m];
    if (r.g === 'led') {
      const room = +r.n.split('|')[1];
      mat = mat.clone();
      ledByRoom.set(room, mat);
    }
    let bi = 0;
    if (r.g === 'bled') {                          // подсветка двери Zoom-кабинки: красная — занята, зелёная — свободна
      bi = +r.n.split('|')[1];
      const busy = busy0.includes(bi);
      mat = new THREE.MeshBasicMaterial({ color: (busy ? RED : GREEN).clone(), alphaMap: glowTex, transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      if (r.u) { const uv = new Float32Array(r.u.length); for (let i = 0; i < uv.length; i++) uv[i] = r.u[i] / 1000; geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
      booths.set(bi, { i: bi, mat, busy });
    } else { const bm = /^Zoom-\S+ (\d+)/.exec(r.n || ''); if (bm) bi = +bm[1]; }
    const mesh = new THREE.Mesh(geo, mat);
    if (bi) mesh.userData.booth = bi;
    if (bi && /человек/.test(r.n)) {                // человек в кабинке — виден, пока кабинка занята
      if (!people.has(bi)) people.set(bi, []);
      people.get(bi).push(mesh);
      mesh.visible = busy0.includes(bi);
    }
    if (rec.t > 0) mesh.renderOrder = 2;
    if (r.g === 'leaf') {
      let lg = leafGroups.get(r.n);
      if (!lg) { lg = new THREE.Group(); lg.position.set(r.o[0], r.o[1], r.o[2]); leafGroups.set(r.n, lg); groups.leaf.add(lg); }
      mesh.userData.door = r.n.split('|')[1];
      lg.add(mesh);
    } else groups[r.g].add(mesh);
    if (rec.k === 'floor') floorMeshes.push(mesh);
    if (r.g !== 'ceil' && r.g !== 'led') solidMeshes.push(mesh);
  }

  // ------------------------------------------------------------ помещения и свет
  const num = s => parseFloat(String(s).replace(',', '.')) || 0;
  const rooms = new Map(web.rooms.map(r => [r.num, Object.assign({}, r, { lights: [], lvl: 0, target: 0, power: 0 })]));
  function kmeans(pts, k) {
    const s = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let c = Array.from({ length: k }, (_, i) => s[Math.floor((i + 0.5) * s.length / k)].slice());
    for (let it = 0; it < 10; it++) {
      const acc = c.map(() => [0, 0, 0]);
      for (const p of pts) {
        let bi = 0, bd = Infinity;
        c.forEach((q, i) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < bd) { bd = d; bi = i; } });
        acc[bi][0] += p[0]; acc[bi][1] += p[1]; acc[bi][2]++;
      }
      c = c.map((q, i) => acc[i][2] ? [acc[i][0] / acc[i][2], acc[i][1] / acc[i][2]] : q);
    }
    return c;
  }
  for (const room of rooms.values()) {
    const pts = web.lights.filter(l => l.room === room.num).map(l => l.p);
    if (!pts.length) continue;
    const area = num(room.area) || 10;
    const k = Math.min(pts.length, 4, Math.max(1, Math.round(area / 22)));
    room.power = Math.min(18, 6 + area / k * 0.4);
    for (const c of kmeans(pts, k)) {
      const L = new THREE.PointLight(0xfff0de, 0, Math.sqrt(area / k) * 1.7 + 2.5, 2);
      L.position.set(c[0], H - 0.35, c[1]);
      scene.add(L);
      room.lights.push(L);
    }
  }
  const lit = r => r && r.lights.length > 0;

  // выключатели — у дверей, со стороны ручки, h 900 (viz.json electrical)
  const swMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.35 });
  const swGeo = new THREE.BoxGeometry(0.086, 0.086, 0.012), rkGeo = new THREE.BoxGeometry(0.056, 0.056, 0.008);
  const dotGeo = new THREE.BoxGeometry(0.008, 0.008, 0.004);
  const switches = [];
  for (const s of web.switches) {
    const room = rooms.get(s.room);
    if (!lit(room)) continue;
    const g = new THREE.Group();
    g.position.set(s.p[0] + s.n[0] * 0.006, s.p[1], s.p[2] + s.n[2] * 0.006);
    g.lookAt(g.position.x + s.n[0], g.position.y, g.position.z + s.n[2]);
    const plate = new THREE.Mesh(swGeo, swMat), rk = new THREE.Mesh(rkGeo, swMat);
    rk.position.z = 0.009;
    const dm = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xff4f17, emissiveIntensity: 0 });
    const dot = new THREE.Mesh(dotGeo, dm);
    dot.position.set(0, -0.02, 0.014);
    g.add(plate, rk, dot);
    for (const m of [plate, rk]) m.userData.sw = s.room;
    scene.add(g);
    switches.push({ room, rk, dm, meshes: [plate, rk] });
  }

  // ------------------------------------------------------------ двери
  const doors = new Map();
  for (const d of web.doors) {
    const lg = leafGroups.get(d.node);
    if (!lg) continue;
    let D = doors.get(d.door);
    if (!D) {
      const alongX = Math.abs(d.pivot[1] - d.c[1]) < 0.02;
      const hw = d.w / 2;
      D = { id: d.door, c: d.c, leaves: [], open: 0, target: 0, near: false, rooms: d.rooms, alongX, hw,
            box: alongX ? [d.c[0] - hw, d.c[1] - 0.06, d.c[0] + hw, d.c[1] + 0.06] : [d.c[0] - 0.06, d.c[1] - hw, d.c[0] + 0.06, d.c[1] + hw] };
      doors.set(d.door, D);
    }
    D.leaves.push({ g: lg, ang: d.ang });
  }

  // ------------------------------------------------------------ препятствия
  // мелкая мебель (стулья, кресла, столики, кашпо) — проходимая: иначе лаунж превращается в лабиринт и прогулка «прилипает» (Олег 19.12);
  // твёрдые — стены, кухня, диван, столы, кушетки, ширмы, кабинки
  const big = b => (b[2] - b[0]) * (b[3] - b[1]) > 0.6 || Math.max(b[2] - b[0], b[3] - b[1]) > 1.2;
  const blocks = web.solid.concat(web.furn.filter(big));
  // воронка у открытой двери: идёшь к проёму — плавно подводит к нему вбок (до DOOR_SLACK за косяк)
  function funnel(p, mv) {
    let inDoor = false;
    for (const D of doors.values()) {
      if (D.open < 0.35 && D.target < 1) continue;
      const u = D.alongX ? p.x - D.c[0] : p.z - D.c[1];          // вдоль проёма
      const n = D.alongX ? p.z - D.c[1] : p.x - D.c[0];          // поперёк (до плоскости двери)
      if (Math.abs(n) > 0.8 || Math.abs(u) > D.hw + DOOR_SLACK) continue;
      const lim = Math.max(0, D.hw - DOOR_R - 0.03);
      if (Math.abs(n) < 0.42 && Math.abs(u) <= D.hw) inDoor = true;
      if (Math.abs(u) <= lim) continue;
      const vn = mv ? (D.alongX ? mv[1] : mv[0]) : 0;
      if (Math.abs(n) >= 0.3 && !(vn * n < 0)) continue;              // вдоль стены мимо двери — не тянет
      const k = Math.abs(n) < 0.3 ? 0.6 : 0.3;
      const nu = u + (Math.sign(u) * lim - u) * k;
      if (D.alongX) p.x = D.c[0] + nu; else p.z = D.c[1] + nu;
      if (Math.abs(n) < 0.42) inDoor = true;
    }
    return inDoor;
  }
  function collide(p, mv) {
    const extra = [];
    for (const D of doors.values()) if (D.open < 0.35) extra.push(D.box);
    const rr = funnel(p, mv) ? DOOR_R : R;
    for (let it = 0; it < 3; it++) {
      for (const list of [blocks, extra]) for (const r of list) {
        const x0 = r[0] - rr, z0 = r[1] - rr, x1 = r[2] + rr, z1 = r[3] + rr;
        if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) {
          const dl = p.x - x0, dr = x1 - p.x, dt = p.z - z0, db = z1 - p.z, m = Math.min(dl, dr, dt, db);
          if (m === dl) p.x = x0; else if (m === dr) p.x = x1; else if (m === dt) p.z = z0; else p.z = z1;
        }
      }
    }
  }
  // шаг: тело — круг, препятствия — прямоугольники; выталкивание от ближайшей точки препятствия —
  // фигура скользит вдоль стен, огибает углы и косяки, не цепляется за стыки соседних стен (раньше «прилипала», Олег 19.12)
  function moveBy(p, dx, dz) {
    const rr = funnel(p, [dx, dz]) ? DOOR_R : R;
    const lists = [blocks, [...doors.values()].filter(D => D.open < 0.35).map(D => D.box)];
    p.x += dx; p.z += dz;
    for (let it = 0; it < 4; it++) {
      let any = false;
      for (const list of lists) for (const r of list) {
        const cx = Math.max(r[0], Math.min(p.x, r[2])), cz = Math.max(r[1], Math.min(p.z, r[3]));
        const ox = p.x - cx, oz = p.z - cz, d2 = ox * ox + oz * oz;
        if (d2 >= rr * rr) continue;
        any = true;
        if (d2 > 1e-10) { const d = Math.sqrt(d2), k = (rr - d) / d; p.x += ox * k; p.z += oz * k; }
        else {                                            // центр внутри препятствия — наружу кратчайшим путём
          const dl = p.x - r[0], dr = r[2] - p.x, dt = p.z - r[1], db = r[3] - p.z, m = Math.min(dl, dr, dt, db);
          if (m === dl) p.x = r[0] - rr; else if (m === dr) p.x = r[2] + rr; else if (m === dt) p.z = r[1] - rr; else p.z = r[3] + rr;
        }
      }
      if (!any) break;
    }
  }
  function inPoly(poly, x, z) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  }
  const roomAt = (x, z) => { for (const r of rooms.values()) if (inPoly(r.poly, x, z)) return r; return null; };

  // ------------------------------------------------------------ состояние
  const st = { mode: 'over', zoom: 1, yaw: 0, pitch: 0, pos: new THREE.Vector3(), target: null, keys: new Set(), joy: [0, 0],
               room: null, auto: true, offTimers: new Map(), visible: true, run: false };
  const B = web.bounds, rented = [...rooms.values()].filter(r => r.rented);
  const cx = rented.reduce((s, r) => s + r.seed[0], 0) / rented.length, cz = rented.reduce((s, r) => s + r.seed[1], 0) / rented.length;
  const orbit = new OrbitControls(camera, cv);
  orbit.target.set(cx, 0.8, cz);
  orbit.enableDamping = true;
  orbit.minDistance = 6; orbit.maxDistance = 70;
  orbit.maxPolarAngle = 1.32; orbit.minPolarAngle = 0.12;
  orbit.screenSpacePanning = false;
  let ovOff = null, ovMoved = false;                       // «Сверху»: сдвиг кадра; повернул сам — вид больше не поправлять
  orbit.addEventListener('start', () => { ovMoved = true; });

  function setRoomLight(room, on, why) {
    if (!lit(room)) return;
    clearTimeout(st.offTimers.get(room.num));
    if (room.target === (on ? 1 : 0)) return;
    room.target = on ? 1 : 0;
    if (st.mode === 'walk' && why) ui.onLight && ui.onLight(room, on, why);
  }
  function applyMode() {
    const walk = st.mode === 'walk';
    orbit.enabled = !walk;
    groups.ceil.visible = groups.led.visible = walk;
    scene.environmentIntensity = walk ? 0.4 : 0.95;
    for (const r of rooms.values()) if (lit(r)) r.target = walk ? (r === st.room && st.auto ? 1 : r.target && r.manual ? 1 : 0) : 1;
    ui.onMode && ui.onMode(st.mode);
    resize();
  }
  function setMode(m) {
    if (m === st.mode) return;
    if (m === 'over') {
      st.mode = 'over';
      overview();
    } else {
      st.mode = 'walk';
      if (!st.pos.lengthSq()) goStart(); else placeCam();
    }
    applyMode();
  }
  function placeCam() {
    camera.position.set(st.pos.x, EYE, st.pos.z);
    camera.rotation.set(0, st.yaw, 0, 'YXZ');                  // камера всегда ровная: вертикали прямые (без «рыбьего глаза», Олег 18.12)
    applyShift();
  }
  function lookFrom(pos, look) {
    st.pos.set(pos[0], 0, pos[2]);
    const dx = look[0] - pos[0], dy = look[1] - EYE, dz = look[2] - pos[2];
    st.yaw = Math.atan2(-dx, -dz);
    st.pitch = Math.max(-0.6, Math.min(0.5, Math.atan2(dy, Math.hypot(dx, dz)) * 0.6));
    st.target = null; st.zoom = 1;
    collide(st.pos);
    if (camera.aspect) applyFov();
  }
  function goView(key) {
    const v = web.views[key];
    if (!v) return;
    if (st.mode !== 'walk') { st.mode = 'walk'; lookFrom(v.pos, v.look); placeCam(); applyMode(); }
    else { lookFrom(v.pos, v.look); placeCam(); }
    updateRoom(true);
  }
  function goStart() {   // вход из лифтового холла в холл
    const S = ui.start || {}, [ra, rb] = S.rooms || [];       // вход: дверь между помещениями ra (куда) и rb (откуда) — site.json → start
    const D = ra && [...doors.values()].find(d => d.rooms.includes(ra) && d.rooms.includes(rb));
    const first = web.views[S.view] || Object.values(web.views)[0];
    if (D) {
      const alongX = Math.abs(D.box[2] - D.box[0]) > Math.abs(D.box[3] - D.box[1]);
      let n = alongX ? [0, 1] : [1, 0];
      if (roomAt(D.c[0] + n[0] * 0.6, D.c[1] + n[1] * 0.6) !== rooms.get(ra)) n = [-n[0], -n[1]];
      const p = [D.c[0] + n[0] * 1.0, 0, D.c[1] + n[1] * 1.0];   // от двери — внутрь помещения, взгляд на точку обзора
      lookFrom(p, first ? [first.pos[0], 1.4, first.pos[2]] : [rooms.get(ra).seed[0], 1.4, rooms.get(ra).seed[1]]);
    } else if (first) lookFrom(first.pos, first.look);
    placeCam();
    updateRoom(true);
  }
  function updateRoom(force) {
    const r = roomAt(st.pos.x, st.pos.z);
    if (r === st.room && !force) return;
    const prev = st.room;
    st.room = r;
    if (st.auto && st.mode === 'walk') {
      if (prev && prev !== r && lit(prev)) {
        clearTimeout(st.offTimers.get(prev.num));
        st.offTimers.set(prev.num, setTimeout(() => { if (st.room !== prev) { prev.target = 0; ui.onLight && ui.onLight(prev, false, 'auto'); } }, 1200));
      }
      if (r) setRoomLight(r, true, 'auto');
    }
    ui.onRoom && ui.onRoom(r);
  }
  function toggleRoom(room) {
    if (!lit(room)) return;
    clearTimeout(st.offTimers.get(room.num));
    room.target = room.target ? 0 : 1;
    room.manual = !!room.target;
    ui.onLight && ui.onLight(room, !!room.target, 'switch');
  }
  function toggleDoor(id) {
    const D = doors.get(id);
    if (D) D.target = D.target ? 0 : 1;
  }

  // ------------------------------------------------------------ ввод: осмотр, ходьба, нажатия
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = [...solidMeshes, ...switches.flatMap(s => s.meshes)];
  function hitAt(px, py) {
    const rc = cv.getBoundingClientRect();
    ndc.set((px - rc.left) / rc.width * 2 - 1, -(py - rc.top) / rc.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pick, false);
    return hits.find(h => h.object.material.opacity === undefined || h.object.material.opacity > 0.3 || h.object.userData.door) || null;
  }
  function toggleBooth(i) {                        // нажатие на кабинку — занять / освободить
    const b = booths.get(i);
    b.busy = !b.busy;
    b.mat.color.copy(b.busy ? RED : GREEN);
    for (const m of people.get(i) || []) m.visible = b.busy;
    if (ui.onBooth) ui.onBooth(i, b.busy);
  }
  function tap(px, py) {
    const h = hitAt(px, py);
    if (!h) return;
    const o = h.object;
    if (o.userData.sw !== undefined) { toggleRoom(rooms.get(o.userData.sw)); return; }
    if (o.userData.door) { toggleDoor(o.userData.door); return; }
    if (o.userData.booth && booths.has(o.userData.booth)) { toggleBooth(o.userData.booth); return; }
    if (floorMeshes.includes(o) || h.face && h.face.normal.y > 0.8 && h.point.y < 0.05) {
      if (st.mode === 'over') {
        const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
        st.pos.set(h.point.x, 0, h.point.z);
        st.yaw = Math.atan2(-dir.x, -dir.z); st.pitch = 0;
        collide(st.pos);
        st.mode = 'walk'; placeCam(); applyMode(); updateRoom(true);
      } else st.target = new THREE.Vector3(h.point.x, 0, h.point.z);
    }
  }
  const ptrs = new Map();
  cv.addEventListener('pointerdown', e => {
    host.focus({ preventScroll: true });
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() });
    if (st.mode === 'walk') try { cv.setPointerCapture(e.pointerId); } catch { }
    ui.onInteract && ui.onInteract();
  });
  cv.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) { hover(e); return; }
    if (st.mode === 'walk' && ptrs.size >= 2) {                 // два пальца — приблизить / отдалить
      p.x = e.clientX; p.y = e.clientY; p.pinch = true;
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchD) zoomBy(d / pinchD);
      pinchD = d;
      return;
    }
    if (st.mode === 'walk') {
      const k = (e.pointerType === 'touch' ? 0.0055 : 0.0038) / st.zoom;
      st.yaw -= (e.clientX - p.x) * k;
      st.pitch = Math.max(-PITCH, Math.min(PITCH, st.pitch - (e.clientY - p.y) * k));
      placeCam();
    }
    p.x = e.clientX; p.y = e.clientY;
  });
  let pinchD = null;
  const up = e => {
    const p = ptrs.get(e.pointerId), many = ptrs.size > 1;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinchD = null;
    if (many) for (const q of ptrs.values()) q.pinch = true;
    if (p && !p.pinch && !many && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 7 && performance.now() - p.t < 400) tap(e.clientX, e.clientY);
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinchD = null; });
  let hoverT = 0;
  function hover(e) {
    if (e.pointerType !== 'mouse' || performance.now() - hoverT < 80) return;
    hoverT = performance.now();
    const h = hitAt(e.clientX, e.clientY);
    const o = h && h.object;
    cv.style.cursor = o && (o.userData.sw !== undefined || o.userData.door || o.userData.booth) ? 'pointer' : (st.mode === 'walk' ? 'grab' : 'default');
  }
  // клавиатура: ↑↓ / W S — вперёд-назад; ← → / Q E — поворот (ноутбук без мыши, Олег 18.12); A D — шаг вбок
  const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', KeyQ: 'tl', ArrowRight: 'tr', KeyE: 'tr' };
  host.addEventListener('keydown', e => {
    if (KEYS[e.code]) { st.keys.add(KEYS[e.code]); st.target = null; e.preventDefault(); if (st.mode !== 'walk') setMode('walk'); }
    if (e.key === 'Shift') st.run = true;
    if (st.mode === 'walk' && (e.key === '+' || e.key === '=')) zoomBy(1.15);
    if (st.mode === 'walk' && (e.key === '-' || e.key === '_')) zoomBy(1 / 1.15);
  });
  host.addEventListener('keyup', e => { if (KEYS[e.code]) st.keys.delete(KEYS[e.code]); if (e.key === 'Shift') st.run = false; });
  host.addEventListener('blur', () => st.keys.clear());
  // тачпад: два пальца вбок — поворот, вверх-вниз — взгляд вверх-вниз, щипок — приблизить; колесо мыши (крупные шаги) — приблизить.
  // Жест разбирается по главному направлению: поворот больше не приближает картинку случайно (Олег 20.12)
  cv.addEventListener('wheel', e => {
    if (st.mode !== 'walk') return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : 1, dx = e.deltaX * k, dy = e.deltaY * k;
    const mouse = e.deltaMode === 1 || (dx === 0 && Math.abs(dy) >= 50 && Number.isInteger(dy));
    if (e.ctrlKey) zoomBy(Math.exp(-dy * 0.012));
    else if (mouse) zoomBy(Math.exp(-dy * 0.0016));
    else if (Math.abs(dx) >= Math.abs(dy)) { st.yaw -= dx * 0.0032 / st.zoom; placeCam(); }
    else { st.pitch = Math.max(-PITCH, Math.min(PITCH, st.pitch - dy * 0.0022 / st.zoom)); placeCam(); }
    ui.onInteract && ui.onInteract();
  }, { passive: false });

  if (ui.joy) {
    const joy = ui.joy, knob = joy.firstElementChild;
    let jid = null;
    const setJ = e => {
      const rc = joy.getBoundingClientRect(), rr = rc.width / 2;
      let dx = (e.clientX - rc.left - rr) / rr, dy = (e.clientY - rc.top - rr) / rr;
      const l = Math.hypot(dx, dy);
      if (l > 1) { dx /= l; dy /= l; }
      st.joy = [dx, dy];
      knob.style.transform = `translate(${dx * rr * 0.55}px, ${dy * rr * 0.55}px)`;
    };
    joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(jid); st.target = null; setJ(e); ui.onInteract && ui.onInteract(); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jid) setJ(e); });
    const end = e => { if (e.pointerId === jid) { jid = null; st.joy = [0, 0]; knob.style.transform = ''; } };
    joy.addEventListener('pointerup', end);
    joy.addEventListener('pointercancel', end);
  }

  // ------------------------------------------------------------ подписи помещений (режим «Сверху»)
  const labels = [];
  if (ui.labels) {
    for (const r of rooms.values()) {
      if ([9, 10].includes(r.num)) continue;
      const el = document.createElement('div');
      el.className = 'lbl' + (r.rented ? ' own' : '');
      el.dataset.num = r.num;
      ui.labels.appendChild(el);
      labels.push({ r, el, p: new THREE.Vector3(r.seed[0], 0.3, r.seed[1]) });
    }
  }
  labels.sort((a, b) => parseFloat(String(b.r.area).replace(',', '.')) - parseFloat(String(a.r.area).replace(',', '.')));
  function setLabels(lang) {
    for (const l of labels) {
      l.el.textContent = '';
      const b = document.createElement('b'); b.textContent = lang === 'en' ? l.r.en : l.r.name;
      const s = document.createElement('span'); s.className = 'u'; s.textContent = lang === 'en' ? `${String(l.r.area).replace(',', '.')} m²` : `${String(l.r.area).replace('.', ',')} м²`;
      l.el.append(b, s);
    }
  }
  const v3 = new THREE.Vector3();
  function drawLabels() {
    const show = st.mode === 'over';
    ui.labels.hidden = !show;
    if (!show) return;
    const w = host.clientWidth, h = host.clientHeight, small = w < 600, put = [];
    for (const l of labels) {                              // сначала большие помещения; подпись, которой не хватает места, не рисуем
      v3.copy(l.p).project(camera);
      let vis = (l.r.rented || !small) && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05;
      const x = (v3.x + 1) / 2 * w, y = (1 - v3.y) / 2 * h;
      if (vis) {
        l.el.style.display = '';
        const bw = l.el.offsetWidth / 2, bh = l.el.offsetHeight / 2;
        vis = !put.some(p => Math.abs(p.x - x) < p.bw + bw && Math.abs(p.y - y) < p.bh + bh);
        if (vis) { put.push({ x, y, bw, bh }); l.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; }
      }
      if (!vis) l.el.style.display = 'none';
    }
  }

  // ------------------------------------------------------------ мини-план
  const mini = ui.mini, mctx = mini && mini.getContext('2d');
  let mview = null;
  function miniSetup() {
    if (!mini) return;
    const own = [...rooms.values()].filter(r => r.num !== 9 && r.num !== 10);
    const xs = own.flatMap(r => r.poly.map(p => p[0])), zs = own.flatMap(r => r.poly.map(p => p[1]));
    const x0 = Math.min(...xs) - 0.5, x1 = Math.max(...xs) + 0.5, z0 = Math.min(...zs) - 0.5, z1 = Math.max(...zs) + 0.5;
    const dock = parseFloat(getComputedStyle(host).getPropertyValue('--dockh')) || 52;
    const vw = host.clientWidth, small = vw < 600;           // длинный этаж не должен закрывать экран: ограничены и ширина, и высота
    const s = Math.min(Math.min(small ? 170 : 220, vw * (small ? .42 : .34)) / (x1 - x0), Math.min(host.clientHeight * (small ? .32 : .5), host.clientHeight - dock - 112) / (z1 - z0));   // между верхними кнопками и точками обзора
    const W = (x1 - x0) * s, Hh = (z1 - z0) * s, dpr = Math.min(window.devicePixelRatio || 1, 2);
    mini.style.width = W + 'px'; mini.style.height = Hh + 'px';
    mini.width = W * dpr; mini.height = Hh * dpr;
    mview = { x0, z0, s, dpr, W, Hh };
  }
  function drawMini() {
    if (!mctx || !mview) return;
    const { x0, z0, s, dpr, W, Hh } = mview;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mctx.clearRect(0, 0, W, Hh);
    for (const r of rooms.values()) {
      mctx.beginPath();
      r.poly.forEach((p, i) => mctx[i ? 'lineTo' : 'moveTo']((p[0] - x0) * s, (p[1] - z0) * s));
      mctx.closePath();
      mctx.fillStyle = r === st.room ? 'rgba(255,79,23,.28)' : r.lvl > 0.5 && st.mode === 'walk' ? 'rgba(255,214,150,.55)' : r.rented ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.55)';
      mctx.fill();
      mctx.strokeStyle = 'rgba(22,24,27,.55)'; mctx.lineWidth = 0.8; mctx.stroke();
    }
    if (st.mode === 'walk') {
      const x = (st.pos.x - x0) * s, y = (st.pos.z - z0) * s, a = -st.yaw - Math.PI / 2;
      mctx.fillStyle = 'rgba(255,79,23,.35)';
      mctx.beginPath(); mctx.moveTo(x, y); mctx.arc(x, y, 22, a - 0.55, a + 0.55); mctx.closePath(); mctx.fill();
      mctx.fillStyle = '#FF4F17'; mctx.beginPath(); mctx.arc(x, y, 4, 0, 7); mctx.fill();
    }
  }
  if (mini) mini.addEventListener('click', e => {
    if (!mview) return;
    const rc = mini.getBoundingClientRect();
    const x = (e.clientX - rc.left) / mview.s + mview.x0, z = (e.clientY - rc.top) / mview.s + mview.z0;
    const r = roomAt(x, z);
    if (!r) return;
    const yaw = st.mode === 'walk' ? st.yaw : 0;
    st.pos.set(x, 0, z); st.yaw = yaw; st.pitch = 0; st.target = null;
    collide(st.pos);
    if (st.mode !== 'walk') { st.mode = 'walk'; applyMode(); }
    placeCam(); updateRoom(true);
  });

  // ------------------------------------------------------------ кадр
  const clock = new THREE.Clock();
  const ease = x => x * x * (3 - 2 * x);
  function step(dt) {
    if (st.mode === 'walk') {
      const turn = (st.keys.has('tl') ? 1 : 0) - (st.keys.has('tr') ? 1 : 0);
      if (turn) { st.yaw += turn * 1.9 * dt; st.target = null; placeCam(); }
      let f = 0, s = 0;
      if (st.keys.has('f')) f += 1; if (st.keys.has('b')) f -= 1;
      if (st.keys.has('r')) s += 1; if (st.keys.has('l')) s -= 1;
      f -= st.joy[1]; s += st.joy[0];
      const sp = (st.run || Math.hypot(st.joy[0], st.joy[1]) > 0.95 ? RUN : WALK) * dt;
      const fx = -Math.sin(st.yaw), fz = -Math.cos(st.yaw), rx = Math.cos(st.yaw), rz = -Math.sin(st.yaw);
      let mx = (fx * f + rx * s), mz = (fz * f + rz * s);
      if (st.target && !f && !s) {
        mx = st.target.x - st.pos.x; mz = st.target.z - st.pos.z;
        const d = Math.hypot(mx, mz);
        if (d < 0.12) st.target = null;
        else {
          const want = Math.atan2(-mx, -mz);
          let da = want - st.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
          st.yaw += da * Math.min(1, dt * 4);
        }
      }
      const l = Math.hypot(mx, mz);
      if (l > 1e-4) {
        if (Math.abs(st.zoom - 1) > 0.005) {                 // пошёл — приближение плавно уходит: взгляд как у идущего человека
          st.zoom += (1 - st.zoom) * Math.min(1, dt * 3); if (Math.abs(st.zoom - 1) < 0.01) st.zoom = 1; applyFov();
        }
        const k = Math.min(1, l) / l;
        const ox = st.pos.x, oz = st.pos.z;
        moveBy(st.pos, mx * k * sp, mz * k * sp);
        if (st.target && Math.hypot(st.pos.x - ox, st.pos.z - oz) < sp * 0.15) st.target = null;
        placeCam();
        updateRoom(false);
      }
      for (const D of doors.values()) {
        const near = Math.hypot(st.pos.x - D.c[0], st.pos.z - D.c[1]) < DOOR_NEAR;
        if (near !== D.near) { D.near = near; D.target = near ? 1 : 0; }
      }
    } else orbit.update();
    for (const D of doors.values()) {
      if (D.open !== D.target) {
        D.open += Math.sign(D.target - D.open) * Math.min(Math.abs(D.target - D.open), dt * 1.4);
        const e = ease(D.open);
        for (const L of D.leaves) L.g.rotation.y = L.ang * e;
      }
    }
    for (const r of rooms.values()) {
      if (!lit(r) || r.lvl === r.target) continue;
      r.lvl += Math.sign(r.target - r.lvl) * Math.min(Math.abs(r.target - r.lvl), dt * 3);
      for (const L of r.lights) L.intensity = r.power * r.lvl;
      const m = ledByRoom.get(r.num);
      if (m) m.emissiveIntensity = 0.05 + 2.6 * r.lvl;
    }
    for (const s of switches) {
      s.dm.emissiveIntensity = s.room.target ? 0 : 2.5;          // подсветка-ориентир, когда свет выключен
      s.rk.rotation.x = s.room.target ? -0.12 : 0.12;
    }
  }
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    if (!st.visible) return;
    step(dt);
    renderer.render(scene, camera);
    if (ui.labels) drawLabels();
    drawMini();
  }
  // приближение в прогулке (щипок, колесо, тачпад, + −): st.zoom 0,8…3,2 — сужает угол обзора камеры
  function applyFov() {
    const w = host.clientWidth, h = host.clientHeight, z = st.mode === 'walk' ? st.zoom : 1, rad = Math.PI / 180;
    const base = st.mode !== 'walk' ? (w < h ? 60 : 42) : w < h ? 2 * Math.atan(Math.tan(HFOV_PORT * rad / 2) * h / w) / rad : FOV_LAND;
    camera.fov = 2 * Math.atan(Math.tan(base * rad / 2) / z) / rad;
    camera.updateProjectionMatrix();
    applyShift();
  }
  function applyShift() {
    const w = host.clientWidth, h = host.clientHeight;
    if (st.mode === 'over' && w && h && ovOff) { camera.setViewOffset(w, h, ovOff[0], ovOff[1], w, h); return; }   // этаж — в свободном от кнопок месте
    if (st.mode !== 'walk' || !w || !h || !st.pitch) { if (camera.view && camera.view.enabled) camera.clearViewOffset(); return; }
    const dy = -Math.tan(st.pitch) / Math.tan(camera.fov * Math.PI / 360) * (h / 2);
    camera.setViewOffset(w, h, 0, dy, w, h);
  }
  function zoomBy(k) { if (st.mode !== 'walk') return; st.zoom = Math.max(0.8, Math.min(3.2, st.zoom * k)); applyFov(); }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    applyFov();
    miniSetup();
    if (st.mode === 'over' && !ovMoved) overview();
  }
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(es => { st.visible = es[0].isIntersecting; }).observe(host);

  function overview() {      // весь этаж, вид с юго-востока под 50°: крупно, как можно, между верхними кнопками и точками обзора
    const P = [...rooms.values()].filter(r => r.num !== 9 && r.num !== 10).flatMap(r => r.poly.flatMap(p => [new THREE.Vector3(p[0], 0, p[1]), new THREE.Vector3(p[0], web.H || 2.7, p[1])]));
    const xs = P.map(p => p.x), zs = P.map(p => p.z);
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const w = host.clientWidth || 800, h = host.clientHeight || 600;
    const dock = parseFloat(getComputedStyle(host).getPropertyValue('--dockh')) || 52;
    const right = w > 1180 && mini ? mini.offsetWidth + 32 : 16;                    // мини-план в этом виде — только на широком экране
    const box = [16, 76, w - right, Math.max(h - dock - 28, 76 + h * 0.25)];         // свободное место: лево, верх, право, низ
    const cam = new THREE.PerspectiveCamera(w < h ? 60 : 42, w / h, 0.1, 500), d = new THREE.Vector3(0.35, 0.95, 0.62).normalize(), v = new THREE.Vector3();
    const at = dist => {                                                          // рамка этажа на экране с такого расстояния, px
      cam.position.set(mx + d.x * dist, d.y * dist, mz + d.z * dist); cam.lookAt(mx, 0, mz); cam.updateMatrixWorld();
      const X = [], Y = []; for (const p of P) { v.copy(p).project(cam); X.push((v.x + 1) / 2 * w); Y.push((1 - v.y) / 2 * h); }
      return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)];
    };
    let lo = Math.hypot(Math.max(...xs) - mx, Math.max(...zs) - mz) + 4, hi = orbit.maxDistance;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, b = at(m); if (b[2] - b[0] <= box[2] - box[0] && b[3] - b[1] <= box[3] - box[1]) hi = m; else lo = m; }
    const b = at(hi);
    ovOff = [(b[0] + b[2] - box[0] - box[2]) / 2, (b[1] + b[3] - box[1] - box[3]) / 2]; ovMoved = false;
    orbit.target.set(mx, 0, mz);
    camera.position.copy(cam.position);
    orbit.update(); applyShift();
  }
  resize();
  overview();
  applyMode();
  frame();

  return {
    setMode, goView, goStart, setLabels, resize,
    lookAt(pos, look) { if (st.mode !== 'walk') { st.mode = 'walk'; applyMode(); } lookFrom(pos, look); placeCam(); updateRoom(true); },
    setAuto(on) {
      st.auto = on;
      if (st.mode === 'walk') for (const r of rooms.values()) if (lit(r)) { r.manual = false; r.target = on && r === st.room ? 1 : 0; }
    },
    get mode() { return st.mode; },
    get room() { return st.room; },
    get pos() { return [st.pos.x, st.pos.z]; },               // для проверок прохода через двери
    get view() { return { zoom: st.zoom, fov: camera.fov }; },  // для проверок угла обзора
    stats: { tris: web.stats.tris, doors: doors.size, switches: switches.length }
  };
}
