/* Section 3: the rocket in cutaway, from ignition to stage separation. 1 unit = 10 m. */
{
  const $ = i => document.getElementById(i), T = THREE, cv = $('c2'), V = (x, y, z) => new T.Vector3(x, y, z);
  const A = M.ascent(M.K), last = A[A.length - 1], TMAX = 500;
  const LIM = A.find(s => s.t > 200 && s.P < 108.5).t, MAXQ = A.reduce((a, b) => b.q > a.q ? b : a).t;
  const at = t => {
    if (t <= 0) return Object.assign({}, A[0], { t, V: 0, q: 0, acc: 1, P: 0, h: 0, th: Math.PI / 2 });
    if (t >= M.TE) { const d = t - M.TE; return Object.assign({}, last, { t, h: last.h + last.V * Math.sin(last.gam) * d, acc: 0, P: 0, srbF: 0 }); }
    const i = Math.min(A.length - 2, Math.floor(t * 2)), a = A[i], b = A[i + 1], k = t * 2 - i, o = {}; for (const j in a) o[j] = M.lerp(a[j], b[j], k); return o;
  };
  const engine = (t, s) => t < 0 ? M.starting(M.clamp(t + 6.6, 0, 5)) : t < M.TE ? M.steady(s.P) : Object.assign(M.starting(0), { mfv: t < M.TE + 3 ? 100 : 0, ccv: 0, P: 0 });
  const SAY = [
    [-7, 'On the pad', 'Both core tanks are full: 2 million litres of hydrogen below, 742,000 litres of oxygen above. The oxygen weighs six times more, so it rides on top to keep the rocket stable.'],
    [-6.6, 'Four engines light', 'They start 0.12 seconds apart so the shock is spread out. Each engine\'s own computer runs the five-second start from the section above.'],
    [-1.6, 'The last chance to stop', 'All four computers report thrust and health. One bad report now and every engine shuts down with the rocket still bolted to the pad.'],
    [0, 'Liftoff', 'The boosters light and cannot be turned off again. The engine computers open the oxidizer preburner valves and push from 100% to 109%.'],
    [14, 'The tanks are draining', 'Every second the four engines swallow about 1,600 litres of oxygen and 4,200 litres of hydrogen. Gas made by the engines flows back up to fill the empty space, or the tanks would crumple.'],
    [44, 'Easing off', 'Air pushes harder as speed builds. The flight computer asks for 100% and the engine computers pinch their preburner valves. Inside the boosters, the propellant is shaped so their thrust sags at the same moment.'],
    [Math.round(MAXQ) - 3, 'Peak air load', 'Speed is still rising but the air is thinning. This is where the two balance and the rocket is squeezed hardest. On Artemis I it came at 1 minute 11 seconds.'],
    [84, 'Back to 109%', 'Look inside the boosters: they burn from the centre outward along their whole length. The hole gets wider until only the steel case is left.'],
    [100, 'The flame opens up', 'At sea level, outside air squeezes the exhaust into a narrow column. Up here almost nothing holds it in, so the same engine makes about 20% more thrust.'],
    [117, 'Down to 85%', 'The boosters are fading. The engines throttle back to reduce the load on the bolts that must break cleanly in a moment.'],
    [131, 'Boosters away', 'Small motors push them clear. The core stage has used only a quarter of its propellant, and its four engines now carry everything.'],
    [142, 'Steering by swivelling', 'With the boosters gone, the four engines do all the steering. Hydraulic arms tilt each one a few degrees, many times a second.'],
    [190, 'Shedding dead weight', 'The air is gone, so the side panels fall away at 3:11 and the escape tower follows at 3:16.'],
    [215, 'The long push sideways', 'Orbit is about speed, not height. The rocket tips nearly flat. The liquid stays pressed to the bottom of each tank, because the thrust acts like gravity.'],
    [330, 'Lighter and faster', 'Thrust has not changed, but the rocket weighs far less than it did, so the acceleration keeps climbing. Both tanks are timed to run low together. That is what the mixture valve is for.'],
    [Math.round(LIM), 'Holding back', 'The stage is nearly empty. Full thrust would now crush the structure and the crew, so the computers step the throttle down a little at a time.'],
    [474, 'Ready to stop', 'The engines drop to 67%, their lowest setting, so that cutoff is gentle and exact.'],
    [481, 'Main engine cutoff', 'The preburner oxygen valves close first and the main fuel valves close last. Eight minutes of work are over in a few seconds.'],
    [493, 'Core stage separates', 'The upper stage and Orion go on. The core stage, with its four engines, falls back and breaks up over the ocean. The next flight needs new ones.']
  ];
  const ROWS = [['lh', 'Hydrogen left', 'var(--h2)'], ['lo', 'Oxygen left', 'var(--lox)'], ['sr', 'Booster propellant left', '#d8c7b6'], ['pw', 'Engine power', 'var(--foam)'], ['pc', 'Chamber pressure', '#fff'], ['rp', 'Hydrogen pump speed', 'var(--h2w)'], ['op', 'Oxidizer preburner valve', 'var(--teal)'], ['fp', 'Fuel preburner valve', 'var(--hot)'], ['ai', 'Outside air pressure', '#9fc3ff']];
  $('pan').innerHTML = '<h3>Inside right now</h3>' + ROWS.map(r => `<div class="m"><span>${r[1]}</span><b id="m-${r[0]}"></b><i id="b-${r[0]}" style="--c:${r[2]}"></i></div>`).join('');
  const BIG = [['tm', 'Time'], ['al', 'Altitude'], ['sp', 'Speed'], ['ac', 'Felt acceleration'], ['qq', 'Air load']];
  $('big').innerHTML = BIG.map(b => `<span>${b[1]}<b id="g-${b[0]}"></b></span>`).join('');
  $('tk').innerHTML = SAY.filter(s => s[0] > -7 && s[0] !== -1.6).map(s => `<button data-t="${s[0]}" title="${s[1]}" aria-label="${s[1]}" style="left:calc(13px + (100% - 26px)*${(s[0] + 7) / 507})"></button>`).join('');
  let t = -7, playing = false, cam = 'all', sayI = -1;
  const clock = t => { const a = Math.abs(t), m = Math.floor(a / 60), s = Math.floor(a % 60); return (t < 0 ? 'T−' : 'T+') + m + ':' + String(s).padStart(2, '0'); };
  const set = (i, s) => { const e = $(i); if (e.textContent !== s) e.textContent = s; }, bar = (k, v, s) => { set('m-' + k, s); $('b-' + k).style.setProperty('--v', M.clamp(v, 0, 1).toFixed(3)); };
  const nf = (x, d = 0) => x.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
  function hud(s, e) {
    set('g-tm', clock(t)); set('g-al', s.h < 2e4 ? nf(s.h / 1e3, 1) + ' km' : nf(s.h / 1e3) + ' km'); set('g-sp', nf(Math.round(s.V * 3.6 / 10) * 10) + ' km/h'); set('g-ac', nf(s.acc, 1) + ' g'); set('g-qq', nf(s.q / 1e3, 1) + ' kPa');
    bar('lh', s.core, nf(s.core * 100) + '%'); bar('lo', s.core, nf(s.core * 100) + '%'); bar('sr', s.srb, t < 131 ? nf(s.srb * 100) + '%' : 'gone'); bar('pw', e.P / 109, nf(e.P) + '%'); bar('pc', e.pc / 206, nf(e.pc) + ' bar'); bar('rp', e.rpm.hpf / 36000, nf(Math.round(e.rpm.hpf / 10) * 10) + ' rpm');
    bar('op', e.opov / 100, nf(e.opov) + '% open'); bar('fp', e.fpov / 100, nf(e.fpov) + '% open'); const pa = M.air(s.h).p / 1e5; bar('ai', pa / 1.013, pa > .01 ? nf(pa, 2) + ' bar' : 'almost none');
    let i = 0; SAY.forEach((q, k) => { if (t >= q[0] - .01) i = k; }); if (i !== sayI) { sayI = i; $('say').innerHTML = `<b>${SAY[i][1]}</b>${SAY[i][2]}`; }
    $('ft').value = t; $('ft').setAttribute('aria-valuetext', clock(t)); $('fp').textContent = playing ? 'Pause' : t >= TMAX ? 'Fly again' : t > -7 ? 'Continue' : 'Launch';
  }
  $('fp').onclick = () => { if (t >= TMAX) t = -7; playing = !playing; }; $('ft').oninput = e => { t = +e.target.value; };
  $('tk').onclick = e => { if (e.target.dataset.t) { t = +e.target.dataset.t + .05; } };

  let R; try { R = Kit.renderer(cv); } catch (e) { }
  let draw = () => { };
  if (R) {
    R.autoClear = false; R.localClippingEnabled = true;
    const scene = new T.Scene(), camr = new T.PerspectiveCamera(30, 1, .05, 400); scene.environment = Kit.studio(R, 0x1c3a42); R.toneMappingExposure = .8;
    const sun = new T.DirectionalLight(0xfff0dc, 1.7); sun.position.set(-5, 6, 7); scene.add(sun);
    const mt = (c, r = .6, m = .1, x = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m, side: T.DoubleSide, envMapIntensity: .42 + m * .5 }, x));
    const foam = mt(0xc65a1c, .9, 0), white = mt(0xe4e8e6, .55, 0), grey = mt(0x9aa1a3, .4, .8), dark = mt(0x4a5154, .5, .7), cutM = mt(0xf0e2cf, .8, 0), alu = mt(0xb9c2c4, .35, .9), cuts = [];
    const rocket = new T.Group(), core = new T.Group(), top = new T.Group(); rocket.add(core, top); scene.add(rocket); const MID = 4.2; core.position.y = top.position.y = -MID;
    const sh = (o, m, p = core, gap = Math.PI * .62) => { const g = Kit.shell(o, m, cutM, cuts, gap, 56); p.add(g); return g; };
    const wall = (r, a, b, w = .02) => [[r - w, a], [r, a], [r, b], [r - w, b]];
    // tank outline with rounded ends
    const tank = (r, a, b, d) => { const o = [[0, a]]; for (let i = 1; i <= 10; i++) { const p = i / 10 * Math.PI / 2; o.push([r * Math.sin(p), a + d - d * Math.cos(p)]); } for (let i = 0; i <= 10; i++) { const p = i / 10 * Math.PI / 2; o.push([r * Math.cos(p), b - d + d * Math.sin(p)]); } return o; };
    const rAt = (o, y) => { let r = 0; for (let i = 1; i < o.length; i++) { const [r0, y0] = o[i - 1], [r1, y1] = o[i]; if (y >= y0 && y <= y1) r = Math.max(r, M.lerp(r0, r1, (y - y0) / (y1 - y0 || 1))); } return r; };
    sh(wall(.42, .4, .92), foam); sh(wall(.42, .92, 4.7), foam); sh(wall(.42, 4.7, 5.25), foam); sh(wall(.42, 5.25, 6.65), foam); sh(wall(.42, 6.65, 6.9), foam);
    for (const y of [.92, 4.7, 5.25, 6.65]) sh([[.4, y - .015], [.426, y - .015], [.426, y + .015], [.4, y + .015]], foam);
    const liquids = [];
    for (const [a, b, d, c, k] of [[.95, 4.68, .22, 0xff5f86, 'lh'], [5.28, 6.63, .24, 0x3f9dee, 'lo']]) {
      const o = tank(.392, a, b, d); core.add((() => { const inn = o.map(p => [Math.max(0, p[0] - .012), p[1] + (p[1] < (a + b) / 2 ? .012 : -.012)]); const g = Kit.shell(o.concat(inn.reverse()), alu, cutM, cuts, Math.PI * .62, 56); return g; })());
      const pl = new T.Plane(), m = new T.MeshStandardMaterial({ color: c, roughness: .15, metalness: 0, emissive: c, emissiveIntensity: .12, envMapIntensity: .5, side: T.DoubleSide, clippingPlanes: [pl] });
      const li = o.map(p => [p[0] * .955, a + .014 + (p[1] - a) * .99]), body = new T.Mesh(Kit.revolve(li, 0, Math.PI * 2, 56), m); core.add(body);
      const cap = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: c, roughness: .1, emissive: c, emissiveIntensity: .45, envMapIntensity: .5, side: T.DoubleSide })); core.add(cap); liquids.push({ a, b, li, pl, body, cap, k });
    }
    // oxygen feed lines outside the hydrogen tank, and hydrogen feeds in the engine bay
    for (const p of [2.2, -2.2]) { const x = Math.sin(p) * .46, z = Math.cos(p) * .46; const c = new T.CatmullRomCurve3([V(x * .5, 5.32, z * .5), V(x, 5.0, z), V(x, 4.6, z), V(x, 1.1, z), V(x * .6, .72, z * .6), V(x * .42, .42, z * .42)]); core.add(new T.Mesh(new T.TubeGeometry(c, 60, .024, 10), alu)); }
    // engines
    const eng = [], bell = []; for (let i = 0; i <= 14; i++) { const u = i / 14; bell.push([((1 - u) ** 2 * .3 + 2 * u * (1 - u) * .93 + u * u * 1.15) / 10, -((1 - u) * (1 - u) * 1.3 + 2 * u * (1 - u) * 2.2 + u * u * 4.02) / 10]); }
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const g = new T.Group(); g.position.set(x * .19, .5, z * .19); core.add(g); eng.push(g);
      const m = (o, mm) => { const k = new T.Mesh(o, mm); g.add(k); return k; }; m(Kit.revolve(bell.concat(bell.slice().reverse().map(p => [p[0] + .003, p[1]])), 0, 6.2832, 40), grey);
      for (const y of [-.36, -.3, -.24]) m(new T.TorusGeometry(.108 + (y + .36) * -.35 + .003, .003, 6, 40).rotateX(Math.PI / 2).translate(0, y, 0), alu);
      m(new T.CylinderGeometry(.03, .032, .09, 20).translate(0, -.09, 0), mt(0xc9764a, .3, 1)); m(new T.SphereGeometry(.034, 20, 14).translate(0, -.045, 0), alu);
      m(new T.CylinderGeometry(.022, .022, .11, 16).translate(-.07, -.09, 0), mt(0xc9a866, .4, .9)); m(new T.CylinderGeometry(.024, .024, .09, 16).translate(.07, -.09, 0), alu); m(new T.BoxGeometry(.05, .038, .03).translate(.045, -.16, .05), white);
      m(new T.CylinderGeometry(.012, .012, .05, 12).translate(0, -.01, 0), dark);
    }
    core.add(new T.Mesh(new T.CylinderGeometry(.4, .4, .025, 48).translate(0, .53, 0), dark));
    // boosters: case, propellant that burns outward, nozzle
    const srbs = [-1, 1].map(s => {
      const g = new T.Group(), home = V(s * .635, -MID, 0); rocket.add(g); const o = wall(.185, .3, 4.95, .012); const c2 = []; g.add(Kit.shell(o, white, cutM, c2, Math.PI * .62, 40));
      g.add(new T.Mesh(Kit.revolve([[0, 5.42], [.04, 5.4], [.186, 4.95], [0, 4.95]], 0, 6.2832, 40), white), new T.Mesh(Kit.revolve([[.07, .3], [.1, .3], [.19, .02], [.16, .02]], 0, 6.2832, 40), dark), new T.Mesh(Kit.revolve(wall(.215, .12, .42), 0, 6.2832, 40), white));
      for (const y of [1.2, 2.15, 3.1, 4.05]) { const r = Kit.shell([[.18, y - .012], [.192, y - .012], [.192, y + .012], [.18, y + .012]], grey, cutM, c2, Math.PI * .62, 40); g.add(r); }
      for (const y of [.62, 4.72]) g.add(new T.Mesh(new T.BoxGeometry(.09, .05, .05).translate(-s * .21, y, 0), grey));
      c2.forEach(f => f(true)); const grain = new T.Group(); g.add(grain); const bore = new T.Mesh(new T.CylinderGeometry(1, 1, 4.5, 32, 1, true).translate(0, 2.6, 0), new T.MeshBasicMaterial({ color: 0xffa040, side: T.DoubleSide, toneMapped: false })); g.add(bore); return { g, s, home, grain, bore, f: -1 };
    });
    const grainM = mt(0x8d8178, .95, 0), grainC = mt(0xb3a598, .95, 0);
    const setGrain = (b, f) => {
      if (Math.abs(b.f - f) < .008 && !(f === 0 && b.f !== 0)) return; b.f = f; b.grain.children.forEach(c => c.geometry.dispose()); b.grain.clear(); if (f <= .002) return;
      const ri = Math.sqrt(.172 ** 2 - f * (.172 ** 2 - .05 ** 2)), o = [[ri, .36], [.172, .36], [.172, 4.86], [ri, 4.86]], gap = Math.PI * .62; b.grain.add(new T.Mesh(Kit.revolve(o, gap / 2, Math.PI * 2 - gap, 32), grainM)); for (const p of [gap / 2, -gap / 2]) { const c = new T.Mesh(Kit.outline(o), grainC); c.rotation.y = p - Math.PI / 2; b.grain.add(c); } b.ri = ri;
    };
    // upper part
    const add = (o, m, p = top) => { const k = new T.Mesh(Kit.revolve(o, 0, 6.2832, 48), m); p.add(k); return k; };
    add([[0, 6.9], [.42, 6.9], [.26, 7.75], [.26, 7.95], [0, 7.95]], white); add([[0, 7.95], [.25, 7.95], [.25, 8.4], [0, 8.4]], alu); add([[0, 8.4], [.25, 8.4], [.09, 8.72], [0, 8.74]], mt(0x6d777a, .4, .5));
    const panels = [0, 1, 2].map(i => { const k = new T.Mesh(Kit.revolve([[.255, 7.95], [.266, 7.95], [.266, 8.4], [.255, 8.4]], i * 2.0944, 2.07, 20), white); top.add(k); k.userData.a = i * 2.0944 + 1.04; return k; });
    const las = new T.Group(); top.add(las); add([[.25, 8.4], [.262, 8.4], [.1, 8.76], [.05, 8.95], [.04, 8.95], [.09, 8.74]], white, las); add([[0, 8.95], [.045, 8.95], [.045, 9.55], [.03, 9.62], [.045, 9.7], [0, 9.8]], white, las);
    cuts.forEach(f => f(true));

    /* exhaust */
    const plume = (r0, colA, colB) => {
      const g = new T.CylinderGeometry(1, 1, 1, 36, 40, true).translate(0, -.5, 0), m = new T.ShaderMaterial({
        transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
        uniforms: { t: { value: 0 }, r0: { value: r0 }, len: { value: 3 }, ex: { value: 0 }, k: { value: 1 }, dia: { value: 0 }, op: { value: .3 }, a: { value: new T.Color(colA) }, b: { value: new T.Color(colB) } },
        vertexShader: 'uniform float r0,len,ex;varying float v;varying vec3 n,e;varying float an;void main(){v=-position.y;float r=r0*(1.+ex*pow(v,.62)*9.+v*.9);vec3 p=vec3(position.x*r,-v*len,position.z*r);an=atan(position.x,position.z);vec4 q=modelViewMatrix*vec4(p,1.);n=normalize(normalMatrix*vec3(position.x,ex*.6,position.z));e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
        fragmentShader: `uniform float t,k,dia,op,ex;uniform vec3 a,b;varying float v,an;varying vec3 n,e;float h(vec2 x){return fract(sin(dot(x,vec2(41.3,289.1)))*43758.5);}float N(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
          void main(){float s=N(vec2(an*3.,v*26.-t*26.))*.55+N(vec2(an*8.,v*60.-t*48.))*.45;float f=pow(abs(dot(n,e)),1.4);float d=dia*pow(.5+.5*cos(v*95.),6.)*exp(-v*7.);
          float I=(exp(-v*(3.2+ex*3.))*(1.-smoothstep(.55,1.,v)))*(.6+.7*s)*f*k;vec3 c=mix(b,a,exp(-v*5.))*I+vec3(1.,.93,.82)*d*f*k*1.4;gl_FragColor=vec4(c,clamp(I*op,0.,1.));}`
      }); const o = new T.Mesh(g, m); o.renderOrder = 4; o.frustumCulled = false; return o;
    };
    const pe = eng.map(g => { const p = plume(.108, 0xfff0d8, 0x9db8ff); p.position.y = -.4; g.add(p); return p; });
    const pb = srbs.map(b => { const p = plume(.15, 0xfff0c0, 0xff8a26); p.position.y = .02; b.g.add(p); return p; });
    // pad
    const pad = new T.Group(); scene.add(pad); const tw = mt(0x59666a, .7, .4);
    { const bx = (w, h, d, x, y, z, m) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(x, y, z); pad.add(k); }; bx(5.2, .5, 3.6, -.6, -.62, -.1, mt(0x6e7a7c, .9, .1)); bx(11, .3, 8, 0, -1.02, -.4, mt(0x8b9186, 1, 0));
      for (const [x, z] of [[-.28, -.28], [.28, -.28], [-.28, .28], [.28, .28]]) bx(.05, 10.6, .05, -1.95 + x, 4.9, -.7 + z, tw); for (let i = 0; i < 20; i++) { bx(.6, .03, .6, -1.95, .1 + i * .53, -.7, tw); } for (const y of [2.6, 5, 7.2, 8.5]) bx(1.1, .07, .1, -1.2, y, -.45, tw); pad.children.forEach(c => c.position.y -= 0); }
    // smoke puffs
    const puffT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    const puffs = [...Array(46)].map((_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, color: i % 3 ? 0xf3efe8 : 0xe2d7c8 })); s.userData = { a: i * 2.4, r: .5 + (i * 37 % 17) / 17, h: (i * 53 % 19) / 19 }; s.renderOrder = 6; pad.add(s); return s; });
    // sky: a real sphere-and-atmosphere ray test, so the horizon drops and curves with altitude
    const sky = new T.Scene(), skyM = new T.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { h: { value: 0 }, x: { value: 0 }, inv: { value: new T.Matrix4() }, cw: { value: new T.Matrix4() } },
      vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `precision highp float;uniform float h,x;uniform mat4 inv,cw;varying vec2 u;const float R=6371.;
        float H(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
        float F(vec2 p){return N(p)*.5+N(p*2.1)*.27+N(p*4.3)*.15+N(p*9.)*.08;}
        void main(){vec4 q=inv*vec4(u,1.,1.);vec3 d=normalize(mat3(cw)*(q.xyz/q.w));float b=(R+h)*d.y,c=h*(2.*R+h),D=b*b-c;vec3 col;
        vec3 space=vec3(.004,.010,.016),blue=mix(vec3(.10,.36,.62),vec3(.02,.12,.30),clamp(h/28.,0.,1.));
        if(d.y<0.&&D>0.){float s=c/(-b+sqrt(D));vec2 p=vec2(d.x*s+x,d.z*s);float near=1.-smoothstep(0.,14.,h);vec3 sea=mix(vec3(.012,.085,.13),vec3(.03,.16,.18),N(p*.02));vec3 land=mix(vec3(.10,.17,.10),vec3(.17,.20,.12),N(p*3.));
          float coast=smoothstep(12.,3.,p.x+N(vec2(p.y*.08,1.))*9.);col=mix(sea,land,coast);float cl=smoothstep(.5,.76,F(p*.035+3.))*smoothstep(1.5,9.,h);col=mix(col,vec3(.86,.9,.92),cl*.85);
          float hz=1.-exp(-s*mix(.045,.0011,clamp(h/60.,0.,1.)));col=mix(col,mix(vec3(.50,.68,.78),vec3(.30,.55,.78),clamp(h/40.,0.,1.)),hz);}
        else{float m=d.y<0.?(R+h)*sqrt(max(0.,1.-d.y*d.y))-R:h;m=max(m,0.);float a=exp(-m/11.);float ho=pow(1.-abs(d.y),5.);col=mix(space,blue,clamp(a*1.25,0.,1.));col=mix(col,vec3(.52,.72,.84),clamp(exp(-m/9.)*ho*1.1,0.,1.));
          vec2 g=vec2(atan(d.x,d.z)*170.,d.y*190.);float st=step(.9935,H(floor(g)));vec2 fr=fract(g)-.5;col+=st*smoothstep(.22,.0,length(fr))*(1.-clamp(a*2.5,0.,1.))*(.4+.6*H(floor(g)+7.));}
        gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);}`
    }); const tri = new T.Mesh(new T.PlaneGeometry(2, 2), skyM); tri.frustumCulled = false; sky.add(tri);

    const orb = Kit.orbit(cv, { yaw: -.28, pitch: .05, dist: 20, lo: -1.3, hi: 1.3 }); let zoom = 1; orb.onzoom = r => { zoom = M.clamp(zoom * r, .35, 2.2); };
    const box = document.querySelector('.v3'); let W = 1, H = 1; const size = () => { W = box.clientWidth; H = box.clientHeight; R.setSize(W, H, false); camr.aspect = W / H; camr.updateProjectionMatrix(); }; const fro = new ResizeObserver(size); fro.observe(box);
    const goal = V(0, 0, 0), foc = V(0, 0, 0); let gd = 20, snap = true;
    const pick = k => { cam = k; zoom = 1; document.querySelectorAll('[data-cam]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cam === k)); orb.pitch = k === 'eng' ? -.18 : .05; orb.yaw = k === 'eng' ? -.5 : -.28; };
    document.querySelectorAll('[data-cam]').forEach(b => b.onclick = () => pick(b.dataset.cam)); pick('all');
    const ax = V(0, 1, 0), tmp = V(0, 0, 0), nrm = V(0, 0, 0);
    draw = (dt, now, s, e) => {
      const wide = W > 940, tilt = s.th - Math.PI / 2; rocket.rotation.z = tilt; rocket.updateMatrixWorld(true);
      // liquid levels: the clipping plane follows the rocket's own axis
      for (const l of liquids) { const y = l.a + .03 + (l.b - l.a - .1) * M.clamp(s.core, 0, 1); nrm.copy(ax).applyQuaternion(rocket.quaternion); tmp.set(0, y, 0).applyMatrix4(core.matrixWorld); l.pl.setFromNormalAndCoplanarPoint(nrm.negate(), tmp); const r = rAt(l.li, y); l.cap.position.y = y; l.cap.scale.set(r, 1, r); }
      const pa = M.air(s.h).p / 101325, ex = Math.pow(1 - pa, 5) * 1.0 * (1 - pa > .9 ? 1 : .7) + .0;
      eng.forEach((g, i) => { const on = t < 0 ? M.clamp((M.table(M.start.pc, t + 6.6 - i * .12)) / 100, 0, 1) : e.P / 109; const w = t > 2 && t < M.TE ? 1 : 0; g.rotation.set(w * (.02 * Math.sin(now * 1.3 + i) + .012 * Math.sin(now * 3.1)), 0, w * (.02 * Math.sin(now * 1.1 + 1) - .03 * M.smooth(9, 14, t) * (1 - M.smooth(20, 30, t)))); const u = pe[i].material.uniforms; pe[i].visible = on > .03; u.t.value = now; u.k.value = on * M.lerp(1.15, .75, ex); u.len.value = M.lerp(2.6, 6, ex); u.ex.value = ex * .85; u.dia.value = M.smooth(.25, .9, pa) * .9 * on; u.op.value = .25; });
      srbs.forEach((b, i) => {
        const d = t - 131; b.g.visible = d < 14; const o = Math.max(0, d); b.g.position.set(b.home.x + b.s * (o * .16 + o * o * .03), b.home.y - o * o * .11, 0); b.g.rotation.z = -b.s * o * .05; setGrain(b, s.srb); const f = s.srbF / 15.6; b.bore.visible = f > .01 && t > 0; const r = Math.min(.168, (b.ri || .05) + .001); b.bore.scale.set(r, 1, r); b.bore.material.color.setRGB(1, .45 + .25 * f, .12 + .2 * f);
        const u = pb[i].material.uniforms; pb[i].visible = f > .01 && t > 0; u.t.value = now; u.k.value = (.5 + f) * 1.9; u.len.value = M.lerp(7, 11, ex) * (.35 + .65 * f); u.ex.value = .05 + ex * .5; u.op.value = .85;
      });
      panels.forEach(p => { const d = Math.max(0, t - 191); p.visible = d < 8; p.position.set(Math.sin(p.userData.a) * d * .5, -d * d * .06, Math.cos(p.userData.a) * d * .5); });
      { const d = Math.max(0, t - 196); las.visible = d < 6; las.position.set(d * d * .06, d * d * .5 + d * .5, 0); }
      { const d = Math.max(0, t - M.SEP); core.position.y = -MID - d * .16 - d * d * .02; }
      pad.visible = s.h < 700; pad.position.y = -MID + .4 - s.h / 10; pad.position.x = 0;
      puffs.forEach(p => { const u = p.userData, a = M.clamp((t + 5.5) / 5, 0, 1) * 1.0 + M.clamp((t + .3) / 6, 0, 1) * 3; p.visible = a > .02 && t < 40; p.position.set(Math.cos(u.a) * (1 + a * 1.9 * u.r), -.75 + u.h * a * .55, Math.sin(u.a) * (.8 + a * 1.2 * u.r) - .3); const z = .6 + a * (.9 + u.r * .5); p.scale.set(z, z, 1); p.material.opacity = .8 * M.clamp(a, 0, 1) * (1 - M.smooth(16, 40, t)); });
      // camera
      const tan = Math.tan(camr.fov * Math.PI / 360), c = Math.abs(Math.cos(tilt)), sn = Math.abs(Math.sin(tilt)), avW = wide ? Math.max(.3, 1 - 800 / W) : .92, avH = wide ? .74 : .82, B = 10.4;
      if (cam === 'all') { gd = Math.max((B * c + 2 * sn) / (2 * tan * avH), (B * sn + 2.2 * c) / (2 * tan * camr.aspect * Math.max(avW, sn > .75 ? .55 : avW))); goal.set(0, .15, 0); }
      else if (cam === 'tank') { gd = Math.max((6.6 * c + 1.4 * sn) / (2 * tan * avH), (6.6 * sn + 2 * c) / (2 * tan * camr.aspect * avW)); goal.set(0, 3.75 - MID, 0).applyQuaternion(rocket.quaternion); }
      else { gd = wide ? 5.2 : 6.4; goal.set(0, .15 - MID, 0).applyQuaternion(rocket.quaternion); }
      const k = snap || Kit.calm ? 1 : Math.min(1, dt * 4); snap = false; foc.lerp(goal, k); orb.target.copy(foc); orb.dist += (gd * zoom - orb.dist) * k;
      if (wide) camr.setViewOffset(W, H, sn > .6 && cam === 'all' ? 0 : -W * .02, H * .07, W, H); else camr.clearViewOffset();
      orb.apply(camr); if (s.h < 60) camr.position.y = Math.max(camr.position.y, -MID - .25), camr.lookAt(orb.target); camr.updateMatrixWorld();
      skyM.uniforms.h.value = Math.max(.03, s.h / 1e3); skyM.uniforms.x.value = s.x / 1e3; skyM.uniforms.inv.value.copy(camr.projectionMatrixInverse); skyM.uniforms.cw.value.copy(camr.matrixWorld);
      R.clear(); R.render(sky, camr); R.render(scene, camr);
    };
  } else $('sky').querySelector('.v3').insertAdjacentHTML('beforeend', '<p class="nogl">3D graphics are turned off in this browser. The numbers beside this still follow the flight.</p>');
  Kit.loop($('sky'), (dt, now) => {
    if (playing) { const sp = t < 1 ? 1 : +$('fs').value; t = Math.min(TMAX, t + dt * sp); if (t >= TMAX) playing = false; }
    const s = at(t), e = engine(t, s); draw(dt, now, s, e); hud(s, e);
  });
  window.__fl = { set: x => { t = x; }, cam: k => document.querySelector(`[data-cam=${k}]`).click() };
}
