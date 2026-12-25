/* The engine itself. Units are metres; y is up, the nozzle exit sits at y = 0. */
function buildEngine(opts = {}) {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), { shell, solid, cyl, bladeDisk, impeller } = Kit;
  const root = new T.Group(), cuts = [], parts = {}, inner = [], spin = [];
  const metal = (c, r = .34, m = 1, x = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m, side: T.DoubleSide }, x));
  const mat = {
    steel: metal(0xc4c8c9, .32), nickel: metal(0x9f9a8f, .42), dark: metal(0x5d6264, .5), copper: metal(0xd07a45, .28),
    foil: metal(0xd9c08a, .38), white: metal(0xe6e8e4, .55, .15), blade: metal(0xe3d9c6, .3), ball: metal(0xf4f4f0, .2, .1),
    seal: metal(0x58a5a0, .4, .6), box: metal(0xd8dad4, .5, .25), hyd: metal(0x3b4144, .4, .8),
    cut: new T.MeshStandardMaterial({ color: 0xe86a2a, roughness: .7, metalness: 0, side: T.DoubleSide })
  };

  /* ---- fluids: colour bands that run along a pipe or down a surface ---- */
  const band = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 4; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, '#666'); g.addColorStop(.45, '#fff'); g.addColorStop(.55, '#fff'); g.addColorStop(1, '#666'); x.fillStyle = g; x.fillRect(0, 0, 128, 4);
    return c;
  })();
  const COL = { h2: 0xff5f86, h2w: 0xffa3b6, lox: 0x4fb8ff, gox: 0xa9dcff, hot: 0xffa52e };
  const fluids = {};
  const fluid = (k, rep) => { const t = new T.CanvasTexture(band); t.wrapS = T.RepeatWrapping; t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.repeat.set(rep, 1); const m = new T.MeshBasicMaterial({ color: COL[k], map: t, toneMapped: false }); (fluids[k] = fluids[k] || []).push(m); return m; };

  /* ---- part registry ---- */
  function part(id, at, out, build, o = {}) {
    const g = new T.Group(), base = V(...at), ex = V(...out); g.position.copy(base); g.userData = { id };
    const p = { id, g, base, ex, inner: [], label: V(...(o.label || [0, 0, 0])) }; build(g, p); root.add(g); parts[id] = p; return p;
  }
  // a piece inside an assembly: slides out in the second half of the slider
  const piece = (p, id, mesh, y, dy, dx = 0, dz = 0) => { const h = new T.Group(); h.add(mesh); h.position.y = y; h.userData = { id }; p.g.add(h); inner.push({ h, y, d: V(dx, dy, dz), id, of: p.id }); return h; };

  /* nozzle */
  const bez = (a, b, c, t) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
  const bell = []; for (let i = 0; i <= 26; i++) { const t = i / 26; bell.push([bez(.3, .93, 1.15, t), bez(2.72, 1.82, 0, t)]); }
  const bellR = y => { for (let i = 1; i < bell.length; i++) if (y >= bell[i][1]) { const a = bell[i - 1], b = bell[i]; return M.lerp(a[0], b[0], (a[1] - y) / (a[1] - b[1])); } return 1.15; };
  const tubes = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 1; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, '#4b4b4b'); g.addColorStop(.35, '#fff'); g.addColorStop(.65, '#ececec'); g.addColorStop(1, '#4b4b4b'); x.fillStyle = g; x.fillRect(0, 0, 64, 1);
    const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.repeat.set(270, 1); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t;
  })();
  const nozMat = metal(0xc9c4ba, .4, 1, { map: tubes });
  let nozFlow, chamberGlow = [];
  part('nozzle', [0, 0, 0], [0, -1.15, 0], (g, p) => {
    const o = bell.map(q => [q[0], q[1]]).concat(bell.slice().reverse().map(q => [q[0] + .022, q[1]]));
    g.add(shell(o, nozMat, mat.cut, cuts, Math.PI * .5, 96));
    for (const y of [.35, .62, .9, 1.17, 1.43, 1.68, 1.92, 2.14]) { const r = bellR(y) + .03; g.add(shell([[r - .01, y - .012], [r + .02, y - .012], [r + .02, y + .012], [r - .01, y + .012]], mat.steel, mat.cut, cuts, Math.PI * .5, 96)); }
    const ring = (y, r, a) => { const c = []; for (let i = 0; i < 14; i++) c.push([r + a * Math.cos(i / 14 * 6.2832), y + a * Math.sin(i / 14 * 6.2832)]); return c; };
    g.add(shell(ring(.03, 1.19, .05), mat.steel, mat.cut, cuts, Math.PI * .5, 96), shell(ring(2.7, .37, .045), mat.steel, mat.cut, cuts));
    // three coolant feed pipes down the outside
    for (const a of [2.1, 3.6, 5.0]) { const pts = []; for (let i = 0; i <= 12; i++) { const y = M.lerp(2.35, .05, i / 12), r = bellR(y) + .085; pts.push(V(Math.sin(a) * r, y, Math.cos(a) * r)); } g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .035, 10), mat.steel)); }
    // hydrogen climbing the tube wall
    nozFlow = fluid('h2w', 1); nozFlow.transparent = true; nozFlow.opacity = .34; nozFlow.map.rotation = Math.PI / 2; nozFlow.map.repeat.set(1, 1.6); nozFlow.side = T.DoubleSide; nozFlow.depthWrite = false;
    const w = bell.map(q => [q[0] + .028, q[1]]).concat(bell.slice().reverse().map(q => [q[0] + .03, q[1]]));
    p.sheath = new T.Mesh(Kit.revolve(w, Math.PI / 4, Math.PI * 1.5, 72), nozFlow); g.add(p.sheath);
  }, { label: [-.75, 1.1, .5] });

  /* chamber: throat at 2.98, injector face at 3.36 */
  part('mcc', [0, 0, 0], [0, -.42, 0], (g, p) => {
    const inn = [[.3, 2.72], [.235, 2.8], [.17, 2.89], [.135, 2.955], [.131, 2.985], [.14, 3.02], [.175, 3.075], [.212, 3.14], [.225, 3.21], [.225, 3.36]];
    const lin = inn.concat(inn.slice().reverse().map(q => [q[0] + .022, q[1]]));
    const L = new T.Group(); L.add(shell(lin, mat.copper, mat.copper, cuts));
    const slots = new T.InstancedMesh(new T.BoxGeometry(.004, .16, .012), mat.dark, 110), m = new T.Matrix4(), q = new T.Quaternion();
    for (let i = 0; i < 110; i++) { const a = Math.PI / 4 + i / 110 * Math.PI * 1.5; q.setFromAxisAngle(V(0, 1, 0), a); m.compose(V(Math.sin(a) * .25, 3.28, Math.cos(a) * .25), q, V(1, 1, 1)); slots.setMatrixAt(i, m); }
    L.add(slots); piece(p, 'liner', L, 0, -.62);
    const jo = [[.33, 2.72], [.34, 2.78], [.27, 2.86], [.235, 2.95], [.235, 3.03], [.265, 3.12], [.285, 3.2], [.285, 3.36]], ji = inn.map(q => [q[0] + .03, q[1]]);
    piece(p, 'jacket', shell(ji.concat(jo.slice().reverse()), mat.nickel, mat.cut, cuts), 0, 0);
    const ring = (y, r, a) => { const c = []; for (let i = 0; i < 14; i++) c.push([r + a * Math.cos(i / 14 * 6.2832), y + a * Math.sin(i / 14 * 6.2832)]); return c; };
    g.add(shell(ring(2.83, .345, .05), mat.steel, mat.cut, cuts), shell(ring(3.27, .33, .045), mat.steel, mat.cut, cuts));
  }, { label: [.24, 3.1, .15] });

  /* injector */
  part('injector', [0, 0, 0], [0, .42, 0], (g, p) => {
    const pos = [[0, 0]]; pos.length = 0;
    for (let k = 1; k <= 13; k++) for (let i = 0; i < 6 * k; i++) pos.push([k, i / (6 * k)]);
    for (let i = 0; i < 54; i++) pos.push([14, i / 54]);                                  // 546 + 54 = 600
    const e = new T.InstancedMesh(new T.CylinderGeometry(.0052, .0052, .2, 6), mat.blade, 600), m = new T.Matrix4();
    pos.forEach(([k, f], i) => { const r = k / 14 * .212, a = f * 6.2832; m.makeTranslation(Math.sin(a) * r, 3.47, Math.cos(a) * r); e.setMatrixAt(i, m); });
    g.add(e);
    piece(p, 'face', shell([[0, 3.362], [.224, 3.362], [.224, 3.376], [0, 3.376]], mat.dark, mat.cut, cuts), 0, -.2);
    g.add(shell([[0, 3.56], [.235, 3.56], [.235, 3.585], [0, 3.585]], mat.steel, mat.cut, cuts));
    const d = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; d.push([.265 * Math.cos(a), 3.6 + .2 * Math.sin(a)]); }
    const di = d.map(q => [q[0] * .87, 3.6 + (q[1] - 3.6) * .82]);
    piece(p, 'dome', shell(d.concat(di.slice().reverse()), mat.nickel, mat.cut, cuts), 0, .28);
  }, { label: [.12, 3.62, .2] });

  part('gimbal', [0, 3.8, 0], [0, 1.02, 0], (g) => {
    g.add(cyl(.12, 0, .05, mat.steel, .1), solid([[0, .05], [.075, .05], [.1, .1], [.1, .14], [.075, .19], [0, .2]], mat.foil));
    g.add(solid([[.07, .17], [.108, .1], [.135, .1], [.135, .2], [.07, .24]], mat.steel)); const b = new T.Mesh(new T.BoxGeometry(.34, .06, .3), mat.nickel); b.position.y = .26; g.add(b);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const s = cyl(.018, .22, .33, mat.dark, .018, 12); s.position.set(x * .13, 0, z * .11); g.add(s); }
  }, { label: [0, .2, .1] });

  /* powerhead: bowl plus three ducts */
  const tube = (pts, r, m, seg = 28, rad = 20) => new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V(...q))), seg, r, rad), m);
  part('manifold', [0, 0, 0], [0, 0, -.95], (g) => {
    g.add(shell([[.3, 3.37], [.36, 3.37], [.36, 3.6], [.3, 3.6]], mat.nickel, mat.cut, cuts));
    g.add(tube([[-.33, 3.47, -.13], [-.45, 3.47, -.15], [-.62, 3.5, -.1]], .085, mat.nickel), tube([[-.33, 3.47, .13], [-.45, 3.47, .15], [-.62, 3.5, .1]], .085, mat.nickel));
    g.add(tube([[.33, 3.47, 0], [.45, 3.47, 0], [.62, 3.5, 0]], .1, mat.nickel));
  }, { label: [.2, 3.5, -.3] });

  /* turbopumps */
  const casing = (r, y0, y1, bulge, m, wall = .022) => { const o = [[r * .72, y0], [r * .95, y0 + .02]]; for (const [y, w, h] of bulge) o.push([r, y - h], [r + w, y - h * .5], [r + w, y + h * .5], [r, y + h]); o.push([r * .95, y1 - .02], [r * .8, y1]); const i = o.map(q => [Math.max(.02, (q[0] > r ? r + (q[0] - r) * .7 : q[0]) - wall), q[1]]); return shell(o.concat(i.slice().reverse()), m, mat.cut, cuts); };
  const balls = r => { const g = new T.Group(); g.add(new T.Mesh(new T.TorusGeometry(r + .018, .007, 8, 32).rotateX(Math.PI / 2), mat.steel)); const b = new T.InstancedMesh(new T.SphereGeometry(.012, 12, 8), mat.ball, 11), m = new T.Matrix4(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832; m.makeTranslation(Math.sin(a) * r, 0, Math.cos(a) * r); b.setMatrixAt(i, m); } g.add(b); return g; };

  part('hpfp', [-.78, 2.62, 0], [-.85, -.35, .1], (g, p) => {
    g.add(casing(.205, 0, .98, [[.17, .035, .05], [.37, .035, .05], [.57, .05, .06]], mat.foil));
    const add = (id, m, y, dy, s) => { const h = piece(p, id, m, y, dy); if (s) spin.push([m, 'hpf']); return h; };
    add('shaft', solid([[0, 0], [.032, 0], [.032, .9], [0, .9]], mat.steel), .03, -.95, 1);
    add('bearing', balls(.045), .06, -1.5); add('imp', impeller(.15, .13, mat.steel), .16, -1.28, 1); add('diff', solid([[.05, -.03], [.18, -.03], [.18, .03], [.05, .03]], mat.dark), .265, -1.12);
    add('imp', impeller(.15, .13, mat.steel), .36, -.96, 1); add('diff', solid([[.05, -.03], [.18, -.03], [.18, .03], [.05, .03]], mat.dark), .465, -.78);
    add('imp', impeller(.15, .13, mat.steel), .56, -.6, 1); add('seal', solid([[.036, -.03], [.12, -.03], [.12, .03], [.036, .03]], mat.seal), .68, .5);
    add('turb', bladeDisk(.165, .115, .05, 63, mat.nickel, mat.blade), .78, .62, 1); add('turb', bladeDisk(.165, .115, .05, 59, mat.nickel, mat.blade), .88, .74, 1);
  }, { label: [-.2, .45, .1] });
  part('hpop', [.76, 2.72, 0], [.85, -.35, .1], (g, p) => {
    g.add(casing(.215, 0, .86, [[.12, .015, .05], [.36, .06, .09]], mat.steel));
    const add = (id, m, y, dy, s) => { const h = piece(p, id, m, y, dy); if (s) spin.push([m, 'hpo']); return h; };
    const back = impeller(.14, .12, mat.nickel, 10), dbl = new T.Group(), f = impeller(.14, .12, mat.nickel, 10); f.position.y = .06; back.rotation.x = Math.PI; back.position.y = -.06; dbl.add(f, back);
    add('shaft', solid([[0, 0], [.034, 0], [.034, .8], [0, .8]], mat.steel), .02, -.95, 1);
    add('imp', impeller(.085, .08, mat.nickel, 9), .12, -1.42, 1); add('bearing', balls(.048), .21, -1.24); add('imp', dbl, .36, -1.02, 1);
    add('seal', solid([[.038, -.05], [.13, -.05], [.13, .05], [.038, .05]], mat.seal), .55, .42);
    [.64, .71, .78].forEach((y, i) => add('turb', bladeDisk(.16, .115, .04, 57, mat.nickel, mat.blade), y, .54 + i * .13, 1));
  }, { label: [.2, .4, .1] });

  const burner = (r, h, n, el) => (g) => {
    g.add(shell([[r - .02, 0], [r, 0], [r, h], [r - .02, h]], mat.nickel, mat.cut, cuts));
    g.add(shell([[0, h * .55], [r - .02, h * .55], [r - .02, h * .6], [0, h * .6]], mat.dark, mat.cut, cuts));
    const m = new T.Matrix4(), e = new T.InstancedMesh(new T.CylinderGeometry(.004, .004, h * .34, 6), mat.blade, n); let i = 0;
    for (let k = 1; i < n; k++) for (let j = 0; j < 6 * k && i < n; j++, i++) { const a = j / (6 * k) * 6.2832, R = k / el * (r - .035); m.makeTranslation(Math.sin(a) * R, h * .74, Math.cos(a) * R); e.setMatrixAt(i, m); }
    g.add(e); const d = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; d.push([(r + .012) * Math.cos(a), h + .1 * Math.sin(a)]); }
    g.add(shell(d.concat(d.slice().reverse().map(q => [q[0] * .86, h + (q[1] - h) * .8])), mat.steel, mat.cut, cuts));
    g.add(shell([[r, h - .03], [r + .03, h - .03], [r + .03, h + .01], [r, h + .01]], mat.steel, mat.cut, cuts));
  };
  part('fpb', [-.78, 3.62, 0], [-.85, .62, .1], burner(.17, .24, 264, 9), { label: [-.1, .2, .1] });
  part('opb', [.76, 3.6, 0], [.85, .62, .1], burner(.135, .22, 120, 6), { label: [.1, .2, .1] });

  part('lpfp', [-1.12, 3.5, -.5], [-1.0, .3, -.25], (g, p) => {
    g.add(casing(.2, 0, .5, [[.13, .04, .07]], mat.foil));
    g.add(solid([[.13, .5], [.2, .5], [.2, .53], [.13, .53]], mat.steel));
    piece(p, 'imp', (() => { const d = bladeDisk(.165, .07, .12, 4, mat.steel, mat.steel, 1.1); spin.push([d, 'lpf']); return d; })(), .36, .6);
    piece(p, 'turb', (() => { const d = bladeDisk(.16, .12, .045, 48, mat.nickel, mat.blade); spin.push([d, 'lpf']); return d; })(), .13, -.45);
  }, { label: [-.15, .4, .1] });
  part('lpop', [1.08, 3.5, -.5], [1.0, .3, -.25], (g, p) => {
    g.add(casing(.2, 0, .42, [[.12, .04, .06]], mat.steel));
    g.add(solid([[.13, .42], [.21, .42], [.21, .45], [.13, .45]], mat.steel));
    piece(p, 'imp', (() => { const d = bladeDisk(.165, .08, .1, 4, mat.steel, mat.steel, 1.1); spin.push([d, 'lpo']); return d; })(), .3, .6);
    piece(p, 'turb', (() => { const d = bladeDisk(.16, .12, .06, 40, mat.nickel, mat.blade); spin.push([d, 'lpo']); return d; })(), .12, -.42);
  }, { label: [.15, .35, .1] });

  /* valves */
  const valve = (r, l) => g => {
    const b = new T.Mesh(new T.SphereGeometry(r, 28, 18), mat.steel); b.scale.y = .92; g.add(b);
    g.add(cyl(r * .5, r * .7, r * .7 + l, mat.hyd, r * .5, 24), cyl(r * .62, r * .7 + l * .55, r * .7 + l * .75, mat.steel, r * .62, 24));
    const f = cyl(r * .82, -r * 1.15, -r * 1.02, mat.steel, r * .82, 24), k = f.clone(); f.rotation.z = Math.PI / 2; k.rotation.z = -Math.PI / 2; g.add(f, k);
  };
  part('mfv', [-.66, 2.28, .52], [-.75, -.5, .5], valve(.1, .2), { label: [-.05, .1, .05] });
  part('ccv', [-.4, 1.98, .8], [-.5, -.8, .7], valve(.065, .15), { label: [0, .1, .05] });
  part('mov', [.42, 3.86, .2], [.35, .85, .45], valve(.085, .18), { label: [.05, .15, .05] });
  part('fpov', [-.44, 3.92, .16], [-.35, .85, .35], valve(.055, .16), { label: [0, .15, .05] });
  part('opov', [.72, 4.02, .28], [.75, .75, .45], valve(.055, .16), { label: [.05, .15, .05] });

  part('controller', [.62, 2.02, .72], [.62, -.72, .75], g => {
    const b = new T.Mesh(new T.BoxGeometry(.55, .4, .3), mat.box); g.add(b);
    for (let i = 0; i < 9; i++) { const f = new T.Mesh(new T.BoxGeometry(.012, .34, .03), mat.dark); f.position.set(-.2 + i * .05, 0, .16); g.add(f); }
    for (let i = 0; i < 6; i++) { const c = cyl(.028, 0, .06, mat.hyd, .028, 16); c.position.set(-.21 + i * .084, .2, .02); g.add(c); }
    const pl = new T.Mesh(new T.BoxGeometry(.16, .09, .01), mat.cut); pl.position.set(-.12, -.1, .18); g.add(pl); g.rotation.y = .5;
  }, { label: [.2, .1, .2] });
  part('pogo', [1.34, 3.06, -.32], [.95, -.05, -.1], g => { g.add(new T.Mesh(new T.SphereGeometry(.16, 36, 24), mat.white), cyl(.05, -.24, -.14, mat.steel), cyl(.03, .14, .22, mat.steel)); }, { label: [.12, 0, .1] });
  part('hex', [.76, 3.5, 0], [.35, .28, 1.05], g => {
    const pts = []; for (let i = 0; i <= 150; i++) { const a = i / 150 * 6.2832 * 5; pts.push(V(Math.sin(a) * .185, -.09 + i / 150 * .16, Math.cos(a) * .185)); }
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 260, .009, 8), mat.copper));
  }, { label: [.15, 0, .1] });
  part('igniter', [0, 3.8, 0], [0, .5, .75], g => { for (const x of [-.09, .09]) { const k = new T.Group(); k.add(cyl(.018, 0, .14, mat.white, .014, 14), cyl(.026, .03, .06, mat.steel, .026, 6)); k.position.set(x, -.02, .12); k.rotation.x = .5; g.add(k); } }, { label: [.05, .1, .08] });

  /* ---- ducts: ends follow the parts they join; they thin to a line as the engine opens ---- */
  const pipeMat = { h2: mat.foil, h2w: mat.steel, lox: mat.steel, gox: mat.steel, hot: mat.nickel }, pipes = [];
  const pipe = (k, r, a, b, mid = [], key = 'flow') => {
    const g = new T.Mesh(new T.BufferGeometry(), pipeMat[k]); g.userData = { id: 'pipes' }; root.add(g);
    pipes.push({ g, k, r, a, b, mid, f: fluid(k, 3), key, fl: null });
  };
  // [part, x, y, z] in the part's own frame; mid points are in engine space
  pipe('h2', .085, [null, -1.12, 4.45, -.5], ['lpfp', 0, .53, 0], [[-1.12, 4.2, -.5]]);
  pipe('lox', .09, [null, 1.08, 4.45, -.5], ['lpop', 0, .45, 0], [[1.08, 4.2, -.5]]);
  pipe('h2', .07, ['lpfp', -.18, .13, .05], ['hpfp', 0, 0, 0], [[-1.52, 3.5, -.2], [-1.5, 2.9, .05], [-1.2, 2.45, .1], [-.86, 2.42, .03]]);
  pipe('lox', .075, ['lpop', .18, .12, .05], ['hpop', .2, .36, 0], [[1.4, 3.45, -.42], [1.36, 3.05, -.3], [1.2, 3.02, -.1]]);
  pipe('h2', .055, ['hpfp', -.1, .57, .2], ['mfv', .02, .09, 0], [[-.98, 3.1, .34], [-.95, 2.75, .48], [-.76, 2.48, .52]]);
  pipe('h2', .04, ['mfv', .1, 0, 0], ['mcc', -.2, 2.83, .26], [[-.44, 2.4, .54], [-.32, 2.65, .42]]);
  pipe('h2', .045, ['mfv', -.02, -.1, 0], ['ccv', -.06, 0, 0], [[-.66, 2.08, .6], [-.56, 1.98, .74]]);
  pipe('h2', .045, ['mfv', -.1, 0, 0], ['nozzle', -.64, 2.34, .19], [[-.82, 2.27, .44], [-.76, 2.31, .3]]);
  pipe('h2w', .04, ['ccv', .06, 0, 0], ['nozzle', -.3, 2.7, .27], [[-.24, 2.02, .82], [-.2, 2.35, .62]]);
  pipe('h2w', .04, ['nozzle', -.22, 2.72, -.32], ['fpb', .19, .2, 0], [[-.42, 2.95, -.36], [-.5, 3.3, -.34], [-.52, 3.75, -.12]]);
  pipe('h2w', .035, ['nozzle', .22, 2.72, -.32], ['opb', -.16, .18, 0], [[.42, 2.95, -.36], [.5, 3.3, -.34], [.52, 3.7, -.12]]);
  pipe('h2w', .035, ['mcc', -.3, 3.27, -.14], ['lpfp', .1, .1, -.16], [[-.55, 3.2, -.45], [-.8, 3.35, -.72]]);
  pipe('h2w', .035, ['lpfp', .18, .13, .06], ['manifold', -.24, 3.55, -.26], [[-.78, 3.7, -.4], [-.5, 3.72, -.36]]);
  pipe('lox', .065, ['hpop', 0, .36, .26], ['mov', .08, 0, 0], [[.8, 3.25, .5], [.74, 3.62, .45], [.64, 3.85, .28]]);
  pipe('lox', .065, ['mov', -.08, 0, 0], ['injector', .1, 3.77, .03], [[.27, 3.9, .15]]);
  pipe('lox', .028, ['hpop', .1, .1, .17], ['opov', .05, 0, 0], [[1.08, 2.95, .36], [1.12, 3.6, .4], [.98, 4.0, .36]]);
  pipe('lox', .024, ['opov', 0, -.05, 0], ['opb', 0, .3, 0], [[.72, 3.95, .16]]);
  pipe('lox', .024, ['opov', -.05, 0, 0], ['fpov', .05, 0, 0], [[.45, 4.2, .34], [0, 4.28, .4], [-.25, 4.1, .28]]);
  pipe('lox', .024, ['fpov', -.05, 0, 0], ['fpb', 0, .32, 0], [[-.65, 4.0, .1]]);
  pipe('lox', .024, ['hpop', -.05, .36, -.27], ['lpop', -.1, .1, -.16], [[.72, 3.2, -.5], [.85, 3.42, -.75]]);
  pipe('gox', .014, ['hex', 0, .07, .185], ['pogo', 0, .22, 0], [[1.0, 3.66, .3], [1.3, 3.5, 0]]);
  pipe('gox', .016, ['hex', .18, .05, 0], [null, .85, 4.45, -.62], [[1.0, 3.72, -.1], [.95, 4.1, -.55]]);

  /* ---- fire ---- */
  const fireMat = (a, b, o) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 }, a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, o: { value: o } },
    vertexShader: 'varying vec3 p;varying vec3 n;varying vec3 e;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
    fragmentShader: `uniform float t,k,o;uniform vec3 a,b;varying vec3 p,n,e;
      float h(vec2 x){return fract(sin(dot(x,vec2(41.3,289.1)))*43758.5);} float N(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float s=N(vec2(atan(p.x,p.z)*4.,p.y*7.+t*9.))*.6+N(vec2(atan(p.x,p.z)*9.,p.y*16.+t*17.))*.4;float y=clamp(p.y/3.36,0.,1.);
      float f=pow(abs(dot(n,e)),.6);gl_FragColor=vec4(mix(a,b,pow(y,2.2))*(.55+s*.8),o*k*f*(.25+.9*pow(y,1.6)));}`
  });
  const fires = [];
  const fire = (p, o, a, b, op, key) => { const m = new T.Mesh(Kit.revolve(o, 0, Math.PI * 2, 48), fireMat(a, b, op)); m.renderOrder = 5; p.g.add(m); fires.push({ m, key }); return m; };
  const gas = bell.slice().reverse().map(q => [q[0] * .96, q[1]]).concat([[.225, 2.8], [.16, 2.89], [.122, 2.985], [.165, 3.075], [.21, 3.2], [.21, 3.35], [0, 3.35], [0, 0]]);
  fire(parts.nozzle, gas, 0x7d9fd0, 0xffe2b0, .42, 'mcc');
  fire(parts.nozzle, gas.map(q => [q[0] * .62, q[1]]), 0x9fb8dd, 0xfff3dc, .42, 'mcc');
  const pot = (r, h) => [[0, 0], [r, 0], [r, h], [0, h]];
  for (const [id, r] of [['fpb', .145], ['opb', .11]]) { const f = fire(parts[id], pot(r, .13), 0xff8a1c, 0xffd27a, 1.6, id); f.material.uniforms.k.value = 2; }

  /* ---- state ---- */
  let ex = 0, dirty = true, flowOn = false; const tmp = V(0, 0, 0);
  const at = e => { const [id, x, y, z] = e; return id ? V(x, y, z).applyEuler(parts[id].g.rotation).add(parts[id].g.position) : V(x, y + 1.0 * ex1, z); };
  let ex1 = 0, ex2 = 0;
  function layout() {
    ex1 = M.smooth(0, .6, ex); ex2 = M.smooth(.45, 1, ex);
    for (const p of Object.values(parts)) p.g.position.copy(p.base).addScaledVector(p.ex, ex1 * (1 + .35 * ex2));
    for (const i of inner) { i.h.position.set(i.d.x * ex2, i.y + i.d.y * ex2, i.d.z * ex2); }
    const thin = M.lerp(1, .2, M.smooth(.02, .5, ex));
    for (const p of pipes) {
      const a = at(p.a), b = at(p.b), A = p.a[0] ? parts[p.a[0]] : null, B = p.b[0] ? parts[p.b[0]] : null;
      const da = A ? A.g.position.clone().sub(A.base) : V(0, ex1, 0), db = B ? B.g.position.clone().sub(B.base) : V(0, ex1, 0);
      const pts = [a, ...p.mid.map((q, i) => V(...q).add(da.clone().lerp(db, (i + 1) / (p.mid.length + 1)))), b];
      const c = new T.CatmullRomCurve3(pts, false, 'centripetal'); p.g.geometry.dispose();
      p.g.geometry = new T.TubeGeometry(c, 34, Math.max(.011, p.r * thin), 12); p.f.map.repeat.x = c.getLength() * 2.2;
    }
    parts.nozzle.sheath.visible = flowOn;
    dirty = false;
  }
  const flowSpeed = { h2: 1, h2w: 1.25, lox: .8, gox: 1.1, hot: 1.6 };
  const hl = { on: null, sel: null }, HL = new T.Color(0x2fb7a6);
  const api = {
    root, parts, mat, cuts, spin, inner,
    explode(v) { ex = v; dirty = true; }, get ex() { return ex; },
    cutaway(on) { cuts.forEach(f => f(on)); },
    flow(on) { flowOn = on; for (const p of pipes) p.g.material = on ? p.f : pipeMat[p.k]; parts.nozzle.sheath.visible = on; fires.forEach(f => f.m.visible = on); },
    update(dt, t, st) {
      if (dirty) layout();
      const sp = st ? st.flow : 1;
      for (const k in fluids) for (const m of fluids[k]) if (m !== nozFlow) m.map.offset.x -= dt * flowSpeed[k] * sp;
      nozFlow.map.offset.x -= dt * .9 * sp;
      for (const f of fires) { f.m.material.uniforms.t.value = t; }
      const rp = st ? st.rpm : { hpf: 34360, hpo: 22220, lpf: 16000, lpo: 5100 };
      for (const [m, k] of spin) m.rotation.y += dt * rp[k] / 34360 * (flowOn ? 7 : 0);
      const fade = 1 - M.smooth(.12, .4, ex); fires[0].m.material.uniforms.k.value = fires[1].m.material.uniforms.k.value = fade;
    },
    // highlight by swapping in a tinted clone of each material
    select(id) {
      if (hl.sel === id) return; hl.sel = id;
      root.traverse(o => { if (!o.isMesh || o.material.isShaderMaterial) return; if (o.userData.m0) { o.material = o.userData.m0; o.userData.m0 = null; } });
      if (!id) return;
      root.traverse(o => {
        if (!o.isMesh || o.material.isShaderMaterial || o.material.isMeshBasicMaterial) return; let q = o, hit = false; while (q && q !== root) { if (q.userData.id === id) { hit = true; break; } q = q.parent; }
        if (hit) { const m = o.material.clone(); m.emissive = HL.clone(); m.emissiveIntensity = .22; o.userData.m0 = o.material; o.material = m; }
      });
    },
    idOf(o) { while (o && o !== root) { if (o.userData.id) return o.userData.id; o = o.parent; } return null; },
    anchor(id, v) { const p = parts[id]; return v.copy(p.label).applyEuler(p.g.rotation).add(p.g.position); }
  };
  api.flow(false); api.cutaway(true); layout(); return api;
}
