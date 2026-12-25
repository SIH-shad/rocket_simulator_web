/* Shared 3D helpers: solids of revolution that can be opened up, pipes, orbiting by drag. */
const Kit = (() => {
  const T = window.THREE; if (T && T.ColorManagement) T.ColorManagement.legacyMode = false; // hex colours are sRGB

  // Surface of revolution from a closed outline [[r, y], ...]. Creases sharper than ~32 degrees stay sharp.
  function revolve(o, phi0 = 0, len = Math.PI * 2, seg = 64) {
    const n = o.length, pos = [], nor = [], uv = [], idx = [];
    const norm = i => { const a = o[i], b = o[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
    const N = o.map((_, i) => norm(i));
    let area = 0; for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const a = o[i], b = o[(i + 1) % n]; if (a[0] < 1e-6 && b[0] < 1e-6) continue;
      const me = N[i], pr = N[(i + n - 1) % n], nx = N[(i + 1) % n];
      const mix = (u, w) => u[0] * w[0] + u[1] * w[1] > .85 ? [(u[0] + w[0]) / 2, (u[1] + w[1]) / 2] : u;
      const na = mix(me, pr), nb = mix(me, nx), base = pos.length / 3;
      for (let s = 0; s <= seg; s++) {
        const p = phi0 + len * s / seg, S = Math.sin(p), C = Math.cos(p);
        pos.push(a[0] * S, a[1], a[0] * C, b[0] * S, b[1], b[0] * C);
        nor.push(sg * na[0] * S, sg * na[1], sg * na[0] * C, sg * nb[0] * S, sg * nb[1], sg * nb[0] * C);
        uv.push(s / seg, a[1], s / seg, b[1]);
        if (s < seg) { const q = base + s * 2; sg > 0 ? idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3) : idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); return g;
  }
  const outline = o => { const s = new T.Shape(); o.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return new T.ShapeGeometry(s); };

  // A shell with a full version and a version with the front quarter removed.
  function shell(o, mat, cutMat, cuts, gap = Math.PI * .5, seg = 64) {
    const g = new T.Group(), full = new T.Mesh(revolve(o, 0, Math.PI * 2, seg), mat), open = new T.Group();
    open.add(new T.Mesh(revolve(o, gap / 2, Math.PI * 2 - gap, seg), mat));
    const f = outline(o);
    for (const p of [gap / 2, -gap / 2]) { const c = new T.Mesh(f, cutMat); c.rotation.y = p - Math.PI / 2; open.add(c); }
    g.add(full, open); cuts.push(on => { full.visible = !on; open.visible = on; });
    return g;
  }
  const solid = (o, mat, seg = 48) => new T.Mesh(revolve(o, 0, Math.PI * 2, seg), mat);
  const cyl = (r, y0, y1, mat, r1 = r, seg = 40) => solid([[0, y0], [r, y0], [r1, y1], [0, y1]], mat, seg);

  function bladeDisk(R, hub, h, n, mat, bladeMat, twist = .5) {
    const g = new T.Group();
    g.add(solid([[.02, -h * .7], [hub * .55, -h * .7], [hub * .7, -h * .35], [hub, -h * .5], [hub, h * .5], [hub * .7, h * .35], [hub * .55, h * .7], [.02, h * .7]], mat));
    const b = new T.InstancedMesh(new T.BoxGeometry(R * .035, h * 1.05, R - hub), bladeMat, n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    for (let i = 0; i < n; i++) {
      const p = i / n * Math.PI * 2; q.setFromEuler(e.set(0, p, twist, 'YXZ'));
      m.compose(new T.Vector3(Math.sin(p) * (R + hub) / 2, 0, Math.cos(p) * (R + hub) / 2), q, new T.Vector3(1, 1, 1)); b.setMatrixAt(i, m);
    }
    g.add(b); return g;
  }
  function impeller(R, h, mat, n = 12) {
    const g = new T.Group();
    g.add(solid([[.03, -h / 2], [R, -h / 2], [R, -h * .38], [R * .62, -h * .2], [R * .36, h * .15], [R * .3, h / 2], [.03, h / 2]], mat));
    g.add(solid([[R * .5, h * .5], [R * .62, h * .5], [R * .7, h * .12], [R, -h * .08], [R, -h * .17], [R * .66, h * .02], [R * .56, h * .3]], mat));
    const b = new T.InstancedMesh(new T.BoxGeometry(R * .03, h * .42, R * .72), mat, n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    for (let i = 0; i < n; i++) {
      const p = i / n * Math.PI * 2; q.setFromEuler(e.set(.3, p + .7, 0, 'YXZ'));
      m.compose(new T.Vector3(Math.sin(p) * R * .64, -h * .1, Math.cos(p) * R * .64), q, new T.Vector3(1, 1, 1)); b.setMatrixAt(i, m);
    }
    g.add(b); return g;
  }

  // Soft studio lighting baked to an environment map, so metals have something to reflect.
  function studio(renderer, tint = 0x0c3a40) {
    const s = new T.Scene(), box = (w, h, d, x, y, z, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    box(20, 20, 20, 0, 0, 0, tint, .9);
    box(4, 9, .1, -7, 3, 7, 0xffffff, 6); box(.1, 7, 3, 9, 2, 1, 0xffc890, 4); box(7, .1, 7, 0, 9.5, 0, 0xffffff, 2.4);
    box(3, 8, .1, 5, 1, -9, 0xa8e4ee, 5); box(12, .1, 12, 0, -9.5, 0, 0x7a4a2a, 1); box(.1, 9, 1.2, -9.4, 0, -4, 0xffffff, 6);
    const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .035).texture; p.dispose(); return t;
  }

  function renderer(canvas) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); return r;
  }

  // Drag sideways to turn, drag up/down to tilt (mouse), buttons to zoom. Vertical swipes still scroll the page.
  function orbit(el, o) {
    const s = Object.assign({ yaw: 0, pitch: .1, dist: 9, min: 3, max: 20, target: new T.Vector3(), moved: 0, idle: 1e9 }, o);
    const pts = new Map(); let pinch = 0; const zoom = r => s.onzoom ? s.onzoom(r) : (s.dist = M.clamp(s.dist * r, s.min, s.max));
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); s.moved = 0; s.idle = 0; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); s.moved += Math.abs(dx) + Math.abs(dy); s.idle = 0;
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
      s.yaw -= dx * .007; if (e.pointerType !== 'touch' || Math.abs(dy) < Math.abs(dx)) s.pitch = M.clamp(s.pitch + dy * .005, s.lo ?? -.9, s.hi ?? 1.2);
      s.onmove && s.onmove();
    });
    const up = e => { pts.delete(e.pointerId); pinch = 0; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(e.deltaY * .002)); }, { passive: false });
    el.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key];
      if (k) { e.preventDefault(); s.yaw += k[0]; s.pitch = M.clamp(s.pitch + k[1], s.lo ?? -.9, s.hi ?? 1.2); s.idle = 0; }
      if (e.key === '+' || e.key === '=') zoom(.88); if (e.key === '-') zoom(1.13);
    });
    s.apply = cam => { const c = Math.cos(s.pitch); cam.position.set(s.target.x + Math.sin(s.yaw) * c * s.dist, s.target.y + Math.sin(s.pitch) * s.dist, s.target.z + Math.cos(s.yaw) * c * s.dist); cam.lookAt(s.target); };
    return s;
  }

  // Runs a draw loop only while the element is on screen.
  function loop(el, fn) {
    let on = false, id = 0, last = 0;
    const tick = n => { id = requestAnimationFrame(tick); const dt = Math.min(.05, (n - last) / 1000 || 0); last = n; fn(dt, n / 1000); };
    const io = new IntersectionObserver(es => { const v = es[es.length - 1].isIntersecting; if (v && !on) { on = true; last = performance.now(); id = requestAnimationFrame(tick); } else if (!v && on) { on = false; cancelAnimationFrame(id); } }, { rootMargin: '60px' });
    io.observe(el); return { stop() { io.disconnect(); cancelAnimationFrame(id); on = false; } };
  }
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  return { revolve, outline, shell, solid, cyl, bladeDisk, impeller, studio, renderer, orbit, loop, calm };
})();
