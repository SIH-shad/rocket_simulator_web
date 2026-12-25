/* Section 1: the exploded engine */
{
  const $ = i => document.getElementById(i), T = THREE, stage = $('stage'), cv = $('c1');
  let R; try { R = Kit.renderer(cv); } catch (e) { stage.insertAdjacentHTML('beforeend', '<p class="nogl">This browser has 3D graphics turned off, so the model cannot be drawn. The flow diagram and engine computer below still work.</p>'); }
  let sel = 'hpfp';
  const show = id => {
    sel = id; const [n, grp, txt, kv] = PARTS[id];
    $('info').innerHTML = `<small>${grp}</small><h3>${n}</h3><p>${txt}</p><dl>${kv.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
    document.querySelectorAll('#list button,#tags button').forEach(b => b.classList.toggle('on', b.dataset.id === id)); eng && eng.select(id); onpick && onpick(id);
  };
  $('list').innerHTML = PART_LIST.map(([g, ids]) => `<div><h4>${g}</h4>${ids.map(i => `<button data-id="${i}">${PARTS[i][0]}</button>`).join('')}</div>`).join('');
  let eng = null, onpick = null;
  if (R) {
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60); scene.environment = Kit.studio(R);
    const key = new T.DirectionalLight(0xfff1e0, 1.5); key.position.set(-4, 6, 5); scene.add(key);
    eng = buildEngine(); scene.add(eng.root);
    const orb = Kit.orbit(cv, { yaw: .32, pitch: .1, dist: 10.4, min: 2.2, max: 19, target: new T.Vector3(0, 2.1, 0) });
    window.__apart = { eng, orb, R, scene, cam };
    const ids = Object.keys(PARTS).filter(i => eng.parts[i]); let W = 1, H = 1;
    // one tag per assembly, plus one per piece inside it (shown when that assembly is chosen and opened)
    const items = ids.map(id => ({ id, main: 1 })), seen = {};
    for (const p of eng.inner) { const k = p.of + p.id; if (!seen[k]) { seen[k] = 1; items.push({ id: p.id, of: p.of, h: p.h }); } }
    $('tags').innerHTML = items.map(t => `<button data-id="${t.id}" data-of="${t.of || ''}" tabindex="-1">${PARTS[t.id][0]}</button>`).join('');
    const tags = [...$('tags').children], sizes = []; $('lines').innerHTML = items.map(() => '<path/>').join(''); const ln = [...$('lines').children]; let focus = 'hpfp';
    const size = () => { W = stage.clientWidth; H = stage.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; frame(); tags.forEach((t, i) => { const d = t.style.display; t.style.display = ''; sizes[i] = t.offsetWidth; t.style.display = d; }); };
    let userZoom = 1; let dist = 10; const home = new T.Vector3(), fp = new T.Vector3(), goal = new T.Vector3(0, 2, 0);
    const frame = () => { // keep the whole engine in view as it opens, with room for title and controls
      const e = M.smooth(0, 1, eng.ex), h = M.lerp(4.7, 7.5, e), w = M.lerp(3.6, 6.6, e), t = Math.tan(cam.fov * Math.PI / 360), pad = W < 941 ? .62 : .8;
      cam.setViewOffset(W, H, 0, W < 941 ? H * .0 : H * .03, W, H);
      dist = Math.max(h / (2 * t * pad), w / (2 * t * cam.aspect * .86)) * userZoom;  const near = 1 - M.smooth(.4, .95, userZoom); home.set(0, M.lerp(1.95, 1.98, e), 0); eng.anchor(focus, fp); goal.lerpVectors(home, fp, near);
    };
    new ResizeObserver(size).observe(stage);
    const lab = v => v < 3 ? 'Assembled' : v < 45 ? 'Opening up' : v < 60 ? 'Main assemblies' : v < 97 ? 'Opening the pumps' : 'Every piece';
    const setEx = v => { eng.explode(v / 100); $('ex').value = v; $('exl').textContent = lab(v); frame(); };
    let intro = Kit.calm ? 2 : 0; $('ex').addEventListener('input', e => { intro = 2; setEx(+e.target.value); });
    let running = true;
    const tog = (b, f) => $(b).addEventListener('click', () => { const on = $(b).getAttribute('aria-pressed') !== 'true'; $(b).setAttribute('aria-pressed', on); f(on); });
    tog('bcut', on => eng.cutaway(on)); tog('bflow', on => { eng.select(null); eng.flow(running = on); eng.select(sel); });
    $('zi').onclick = () => orb.onzoom(.8); $('zo').onclick = () => orb.onzoom(1.25);
    $('zr').onclick = () => { userZoom = 1; orb.yaw = .32; orb.pitch = .1; frame(); };
    orb.onzoom = r => { userZoom = M.clamp(userZoom * r, .18, 1.8); frame(); };
    const ray = new T.Raycaster(), mp = new T.Vector2();
    cv.addEventListener('click', e => {
      if (orb.moved > 6) return; const b = cv.getBoundingClientRect(); mp.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(mp, cam);
      const hit = ray.intersectObject(eng.root, true).find(h => { if (h.object.material.isShaderMaterial || h.object === eng.parts.nozzle.sheath) return false; for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; });
      const id = hit && eng.idOf(hit.object); if (id) { for (let o = hit.object; o && o !== eng.root; o = o.parent) if (eng.parts[o.userData.id]) focus = o.userData.id; show(id); }
    });
    for (const l of [$('list'), $('tags')]) l.addEventListener('click', e => { const i = e.target.dataset.id; if (i) { if (e.target.dataset.of) focus = e.target.dataset.of; show(i); } });
    onpick = id => { if (eng.parts[id]) focus = id; frame(); };
    eng.flow(true); const v = new T.Vector3(), st = M.steady(104.5);
    const ttl = document.querySelector('.ttl');
    const labels = () => {
      let tb = ttl.offsetTop + ttl.offsetHeight + 24; const wide = W > 760, L = [], Rr = [], top = wide ? 30 : tb, bot = H - 165, close = userZoom < .6, open = eng.ex > .6; ttl.style.opacity = close ? 0 : 1; if (close) tb = 30;
      items.forEach((it, i) => {
        const show1 = it.main ? (close || !wide ? it.id === focus : true) : open && it.of === focus && (close || it.id === sel || wide && userZoom < .8);
        tags[i].style.display = ln[i].style.display = show1 ? '' : 'none'; if (!show1) return;
        if (it.main) eng.anchor(it.id, v); else it.h.getWorldPosition(v);
        v.project(cam); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; (x < W * .5 ? L : Rr).push({ i, x, y });
      });
      const place = (a, left) => {
        a.sort((p, q) => p.y - q.y); const y0 = left ? tb : top, gap = 27; let last = y0 - gap; for (const p of a) { p.ty = Math.max(p.y, last + gap); last = p.ty; }
        let lim = bot; for (let k = a.length - 1; k >= 0; k--) { if (a[k].ty > lim) a[k].ty = lim; lim = a[k].ty - gap; }
        for (const p of a) { const w = sizes[p.i] || 120, tx = left ? Math.max(16, W * .04) : W - w - 16, ex = left ? tx + w + 4 : tx - 4; tags[p.i].style.transform = `translate(${tx}px,${p.ty - 12}px)`; ln[p.i].setAttribute('d', `M${ex} ${p.ty}L${left ? ex + 14 : ex - 14} ${p.ty}L${p.x} ${p.y}`); }
      };
      place(L, true); place(Rr, false);
    };
    Kit.loop(stage, (dt, t) => {
      if (intro < 1) { intro += dt / 3.2; if (intro > .15) setEx(46 * M.smooth(.15, 1, intro)); }
      orb.target.lerp(goal, Kit.calm ? 1 : Math.min(1, dt * 7)); orb.dist += (dist - orb.dist) * (Kit.calm ? 1 : Math.min(1, dt * 7)); if (Kit.calm) dt = 0; orb.apply(cam); eng.update(dt, Kit.calm ? 1 : t, st); R.render(scene, cam); labels();
    });
    if (Kit.calm) setEx(46);
  } else for (const l of [$('list')]) l.addEventListener('click', e => { const i = e.target.dataset.id; if (i) show(i); });
  show('hpfp');
}
