/* Section 2: the flow diagram, the throttle, and the start sequence */
{
  const $ = i => document.getElementById(i), svg = $('sch'), F = { h2: 'var(--h2)', h2w: 'var(--h2w)', lox: 'var(--lox)', gox: '#bfe6ff', hot: 'var(--hot)' };
  // [fluid, width, points, flow key]
  const L = [
    ['h2', 9, '90,18 90,82', 'mh'], ['h2', 8, '90,138 90,330 200,330', 'mh'], ['h2', 7, '230,362 230,560', 'mh'],
    ['h2', 6, '230,440 430,440 430,392 452,392', 'mh'], ['h2w', 5, '448,318 345,318 345,52 160,52 160,82', 'mh'], ['h2w', 5, '188,110 300,110 300,208 452,208', 'mh'],
    ['h2', 6, '230,480 385,480', 'ccv'], ['h2', 6, '230,560 394,560', 'mh'], ['h2w', 6, '442,462 385,462', 'mh'],
    ['h2w', 7, '385,480 385,82 250,82 250,126', 'pb'], ['h2w', 6, '385,82 790,82 790,126', 'pb'],
    ['lox', 10, '910,18 910,82', 'mo'], ['lox', 9, '910,138 910,330 802,330', 'mo'], ['lox', 9, '738,330 640,330 640,176 500,176 500,190', 'mov'],
    ['lox', 4, '796,348 962,348 962,58 840,58 840,82', 'mo'], ['lox', 4, '840,138 840,166 906,166', 'mo'], ['lox', 6, '770,362 770,384', 'mo'],
    ['lox', 5, '744,410 690,410 690,28 210,28 210,126', 'fpov'], ['lox', 5, '690,150 742,150', 'opov'],
    ['hot', 11, '230,182 230,206', 'fpb'], ['hot', 11, '260,235 452,235', 'fpb'], ['hot', 11, '770,182 770,206', 'opb'], ['hot', 11, '740,235 548,235', 'opb']
  ];
  const P = Object.assign((s) => 'M' + s.replace(/ /g, 'L'), {});
  const bell = 'M452,250H548V395C548,415 522,420 522,432C522,444 610,490 618,618H382C390,490 478,444 478,432C478,420 452,415 452,395Z';
  const pump = (id, x, y, r, name, side, cls) => `<g data-k="${cls}"><circle cx="${x}" cy="${y}" r="${r}" fill="#0c3a40" stroke="var(--soft)" stroke-width="2"/><g id="${id}" style="transform-origin:${x}px ${y}px">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${x},${y}q${r * .55},${-r * .12} ${r * .72},${-r * .62}" transform="rotate(${i * 60} ${x} ${y})" fill="none" stroke="${name === 't' ? F[side] : F[side]}" stroke-width="3"/>`).join('')}</g></g>`;
  const valve = (id, x, y, n, tx, ty, an, cls) => `<g data-k="${cls}"><circle cx="${x}" cy="${y}" r="15" fill="var(--deep)" stroke="var(--ink)" stroke-width="2"/><path id="v-${id}" d="M${x - 12},${y}H${x + 12}" stroke="var(--foam)" stroke-width="5" style="transform-origin:${x}px ${y}px"/>${n.split('|').map((w, i, a) => `<text x="${tx}" y="${ty + (i - a.length + 1) * 17}" text-anchor="${an}">${w}</text>`).join('')}<text class="v" id="t-${id}" x="${tx}" y="${ty + 17}" text-anchor="${an}"></text></g>`;
  const txt = (x, y, s, a = 'start', c = '', id = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}" ${id ? `id="${id}"` : ''}>${s}</text>`;
  svg.innerHTML = `
    ${L.map((l, i) => `<g data-k="${l[0] === 'hot' ? 'hot' : l[0][0] === 'h' ? 'h2' : 'lox'}"><path d="${P(l[2])}" fill="none" stroke="var(--deep)" stroke-width="${l[1] + 8}"/><path d="${P(l[2])}" fill="none" stroke="${F[l[0]]}" stroke-opacity=".34" stroke-width="${l[1]}" stroke-linejoin="round"/><path class="fl" d="${P(l[2])}" fill="none" stroke="${F[l[0]]}" stroke-width="${l[1] * .62}" stroke-dasharray="13 15" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('')}
    <defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6"/><stop offset=".45" stop-color="#ffe0a0"/><stop offset="1" stop-color="#5d8fd6" stop-opacity=".25"/></linearGradient></defs>
    <path d="${bell}" fill="#0c3a40"/><path id="glow" d="${bell}" fill="url(#gf)"/>
    <g data-k="h2"><path d="M382,618C390,490 478,444 478,432" fill="none" stroke="var(--h2w)" stroke-opacity=".35" stroke-width="7"/><path class="fl" data-i="7" d="M382,618C390,490 478,444 478,432" fill="none" stroke="var(--h2w)" stroke-width="4" stroke-dasharray="9 11" stroke-linecap="round"/><path d="M452,395V318" stroke="var(--h2)" stroke-width="6"/></g>
    <path d="${bell}" fill="none" stroke="var(--soft)" stroke-width="2.5"/>
    <g data-k="hot lox h2"><path d="M446,192H554V250H446Z" fill="#0c3a40" stroke="var(--soft)" stroke-width="2.5"/>${[...Array(13)].map((_, i) => `<path d="M${458 + i * 7},204V244" stroke="var(--soft)" stroke-width="2"/>`).join('')}</g>
    ${[[230, 'fpb'], [770, 'opb']].map(([x, k]) => `<g data-k="hot"><rect x="${x - 34}" y="126" width="68" height="56" rx="6" fill="#0c3a40" stroke="var(--soft)" stroke-width="2.5"/><path id="f-${k}" d="M${x - 24},176Q${x - 20},140 ${x},138Q${x + 20},140 ${x + 24},176Z" fill="var(--hot)"/></g><path d="M${x},262V304" stroke="var(--soft)" stroke-width="7"/>`).join('')}<path d="M770,356V384M118,110H132M868,110H882" stroke="var(--soft)" stroke-width="6"/>
    ${pump('p-lpf', 90, 110, 28, 'p', 'h2', 'h2') + pump('p-lpf2', 160, 110, 28, 't', 'h2w', 'h2') + pump('p-hpf', 230, 330, 32, 'p', 'h2', 'h2') + pump('p-hpf2', 230, 235, 29, 't', 'hot', 'hot') + pump('p-lpo', 910, 110, 28, 'p', 'lox', 'lox') + pump('p-lpo2', 840, 110, 28, 't', 'lox', 'lox') + pump('p-hpo', 770, 330, 32, 'p', 'lox', 'lox') + pump('p-hpo2', 770, 235, 29, 't', 'hot', 'hot') + pump('p-hpo3', 770, 410, 26, 'p', 'lox', 'lox')}
    ${valve('mfv', 230, 402, 'Main fuel', 206, 400, 'end', 'h2') + valve('ccv', 305, 480, 'Coolant', 305, 510, 'middle', 'h2') + valve('mov', 640, 285, 'Main|oxidizer', 618, 292, 'end', 'lox') + valve('fpov', 210, 78, 'Fuel preburner', 203, 18, 'end', 'lox') + valve('opov', 690, 150, 'Oxidizer preburner', 668, 118, 'end', 'lox')}
    <g data-k="h2">${txt(76, 30, 'Liquid hydrogen', 'end')}${txt(76, 172, 'Low-pressure', 'end')}${txt(76, 189, 'fuel pump', 'end')}${txt(76, 206, '', 'end', 'v', 'n-lpf')}
    ${txt(272, 352, 'High-pressure')}${txt(272, 369, 'fuel pump')}${txt(272, 386, '', 'start', 'v', 'n-hpf')}${txt(272, 403, '', 'start', 'v', 'n-pf')}${txt(300, 582, 'Nozzle cooling', 'middle')}${txt(330, 458, '', 'start')}</g>
    <g data-k="lox">${txt(896, 30, 'Liquid oxygen', 'end')}${txt(976, 102, 'Low-pressure')}${txt(976, 119, 'oxygen pump')}${txt(976, 136, '', 'start', 'v', 'n-lpo')}
    ${txt(812, 380, 'High-pressure')}${txt(812, 397, 'oxygen pump')}${txt(812, 414, '', 'start', 'v', 'n-hpo')}${txt(812, 431, '', 'start', 'v', 'n-po')}${txt(770, 456, 'Boost stage', 'middle')}${txt(770, 473, '', 'middle', 'v', 'n-pb')}</g>
    <g data-k="hot">${txt(188, 148, 'Fuel', 'end')}${txt(188, 165, 'preburner', 'end')}${txt(188, 182, '', 'end', 'v', 'n-tf')}${txt(816, 192, 'Oxidizer') + txt(816, 209, 'preburner')}${txt(816, 226, '', 'start', 'v', 'n-to')}</g>
    ${txt(500, 285, 'Chamber', 'middle', 'mc')}${txt(500, 304, '', 'middle', 'v mc', 'n-pc')}${txt(640, 560, 'Thrust in vacuum')}${txt(640, 580, '', 'start', 'v', 'n-th')}${txt(640, 606, 'Hydrogen and oxygen used')}${txt(640, 626, '', 'start', 'v', 'n-mf')}`;
  svg.querySelectorAll('.mc').forEach(t => t.style.fill = '#1b0b02');
  const fl = [...svg.querySelectorAll('.fl')], off = fl.map(() => 0), rot = {};
  const STEPS = {
    all: ['Pick a colour to follow one stream from tank to flame.', 'Moving dashes show flow. They speed up and slow down with the throttle.', 'The orange bar in each valve turns in line with the pipe as the valve opens.'],
    h2: ['Liquid hydrogen at −253 °C gets a first push from the low-pressure pump.', 'The big pump raises it from 17 to 410 bar in three stages.', 'After the main valve it splits three ways.', 'About 19% cools the chamber wall, warms up, turns the low-pressure pump, then cools the powerhead.', 'About 27.5% climbs through the 1,080 nozzle tubes.', 'About 48.5% skips the nozzle through the coolant valve.', 'The last two streams rejoin and feed the preburners: about 76% of all the hydrogen on board.'],
    lox: ['Liquid oxygen at −183 °C passes the low-pressure pump.', 'The main pump takes it to 279 bar.', 'Most goes through the main valve straight to the injector.', 'About a tenth goes through the boost stage, up to 481 bar, because it must push into preburners that are already at 330 bar.', 'A little returns to spin the low-pressure pump.', 'The two small preburner valves meter that tenth. They control the whole engine.'],
    hot: ['Each preburner burns hydrogen with far too little oxygen. The gas is hydrogen-rich steam, hot enough to work but cool enough for metal blades.', 'It drives the two high-pressure turbines.', 'Both exhausts meet in the hot-gas manifold and enter the main injector.', 'There the spare hydrogen finally meets the main oxygen flow and burns at about 3,300 °C.', 'The gas squeezes through the throat at the speed of sound and leaves the nozzle at more than 4 km/s.']
  };
  const pick = p => { document.querySelectorAll('#paths button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p)); svg.querySelectorAll('[data-k]').forEach(g => g.classList.toggle('dim', p !== 'all' && !g.dataset.k.split(' ').includes(p))); $('steps').innerHTML = STEPS[p].map(s => `<li>${s}</li>`).join(''); $('steps').style.listStyle = p === 'all' ? 'disc' : ''; };
  $('paths').addEventListener('click', e => e.target.dataset.p && pick(e.target.dataset.p)); pick('all');

  /* state: steady | starting (tm runs) | off */
  let mode = 'steady', tm = 5, S = M.steady(100), playing = false, downT = 0;
  const n = (x, d = 0) => x.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }), set = (i, s) => { const e = $(i); if (e.textContent !== s) e.textContent = s; };
  const cold = () => { const s = M.starting(0); return s; };
  function paint() {
    const f = S.fire || { fpb: 1, opb: 1, mcc: 1 };
    for (const k of ['mfv', 'mov', 'ccv', 'opov', 'fpov']) { const horiz = k === 'ccv' || k === 'opov'; $('v-' + k).style.transform = `rotate(${(horiz ? 90 : 0) + S[k] * .9 * (horiz ? -1 : 1)}deg)`; set('t-' + k, n(S[k]) + (k === 'mov' ? '%' : '% open')); }
    set('n-lpf', n(Math.round(S.rpm.lpf / 10) * 10) + ' rpm'); set('n-hpf', n(Math.round(S.rpm.hpf / 10) * 10) + ' rpm'); set('n-lpo', n(Math.round(S.rpm.lpo / 10) * 10) + ' rpm'); set('n-hpo', n(Math.round(S.rpm.hpo / 10) * 10) + ' rpm');
    set('n-pf', n(S.pFuel) + ' bar'); set('n-po', n(S.pOx) + ' bar'); set('n-pb', n(S.pBoost) + ' bar'); set('n-tf', f.fpb > .3 ? n(S.tFpb) + ' °C' : 'not lit'); set('n-to', f.opb > .3 ? n(S.tOpb) + ' °C' : 'not lit');
    set('n-pc', n(S.pc) + ' bar'); set('n-th', n(2278.8 * S.P / 109) + ' kN'); set('n-mf', n(S.P > 2 ? S.mh + S.mo : 0) + ' kg every second');
    $('glow').style.opacity = f.mcc * M.clamp(.35 + S.P / 160, 0, 1); $('f-fpb').style.opacity = f.fpb; $('f-opb').style.opacity = f.opb;
    svg.querySelectorAll('.mc').forEach(t => t.style.fill = f.mcc > .35 ? '#1b0b02' : 'var(--ink)');
    $('ev2').hidden = mode === 'steady' || mode === 'down'; $('steps').hidden = !$('ev2').hidden;
    set('pwl', mode === 'steady' ? $('pw').value + '%' : mode === 'off' ? 'Engine off' : 'Computer is starting the engine'); $('pw').disabled = mode !== 'steady';
    set('clock', mode === 'steady' ? 'Running' : mode === 'off' ? 'Stopped' : `${tm.toFixed(2)} s after the start command`);
    $('play').textContent = playing ? 'Pause' : mode === 'start' && tm < 5 && tm > 0 ? 'Continue' : 'Start the engine'; $('cut').disabled = mode === 'off';
  }

  /* chart of the start */
  const ch = $('chart'), CV = [['mfv', 'Main fuel', '#ff7f9e'], ['mov', 'Main oxidizer', '#6cc4ff'], ['ccv', 'Coolant', '#9db8b6'], ['fpov', 'Fuel preburner', '#ffb040'], ['opov', 'Oxidizer preburner', '#4fd0bd']];
  let X = t => t, cw = 0;
  function draw() {
    cw = ch.clientWidth || 700; const h = 300, l = 38, r = cw < 520 ? 14 : 136, t0 = 12, b = 262; X = t => l + (cw - l - r) * t / 5; const Y = v => b - (b - t0) * v / 100;
    const line = k => { let d = ''; for (let i = 0; i <= 200; i++) { const t = i / 40; d += (i ? 'L' : 'M') + X(t).toFixed(1) + ',' + Y(M.table(M.start[k], t)).toFixed(1); } return d; };
    let ends = [...CV.map(c => [c[1], c[2], Y(M.table(M.start[c[0]], 5))]), ['Chamber pressure', '#ffffff', Y(100)]].sort((a, z) => a[2] - z[2]); ends.forEach((e, i) => { if (i) e[2] = Math.max(e[2], ends[i - 1][2] + 16); });
    ch.setAttribute('viewBox', `0 0 ${cw} ${h}`);
    ch.innerHTML = [0, 25, 50, 75, 100].map(v => `<path d="M${l},${Y(v)}H${cw - r}" stroke="#2c6066"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end" fill="#b5d0cf">${v}%</text>`).join('') + [0, 1, 2, 3, 4, 5].map(t => `<text x="${X(t)}" y="282" text-anchor="middle" fill="#b5d0cf">${t} s</text>`).join('')
      + M.startEvents.map(e => `<circle cx="${X(e[0])}" cy="${b}" r="4" fill="#e8762f"/>`).join('')
      + `<path d="${line('pc')}L${X(5)},${b}L${X(0)},${b}Z" fill="#fff" opacity=".1"/>` + CV.map(c => `<path d="${line(c[0])}" fill="none" stroke="${c[2]}" stroke-width="2"/>`).join('') + `<path d="${line('pc')}" fill="none" stroke="#fff" stroke-width="3.5"/>`
      + (r > 100 ? ends.map(e => `<text x="${cw - r + 8}" y="${e[2] + 4}" fill="${e[1]}">${e[0]}</text>`).join('') : '') + `<g id="cur"><path d="M0,${t0}V${b}" stroke="#e8762f" stroke-width="2"/><circle cx="0" cy="${t0}" r="6" fill="#e8762f"/></g>`; cur();
  }
  const key = document.createElement('p'); key.className = 'key'; key.style.cssText = 'font-size:14px;display:none'; key.innerHTML = CV.map(c => `<span style="color:${c[2]};margin-right:12px">${c[1]}</span>`).join('') + '<span>Chamber pressure</span>'; ch.after(key);
  const wrap = document.createElement('div'); ch.before(wrap); wrap.append(ch, key);
  function cur() { const c = $('cur'); if (c) c.setAttribute('transform', `translate(${X(M.clamp(tm, 0, 5))} 0)`); key.style.display = cw < 520 ? '' : 'none'; }
  let evI = -1; const ev = () => { let i = 0; M.startEvents.forEach((e, k) => { if (tm >= e[0] - .005) i = k; }); if (i === evI) return; evI = i; const e = M.startEvents[i]; $('ev').innerHTML = $('ev2').innerHTML = `<span class="t num">${e[0].toFixed(2)} s</span><h3>${e[1]}</h3><p>${e[2]}</p>`; };
  const goto = t => { tm = M.clamp(t, 0, 5); mode = tm >= 5 && !playing ? 'steady' : 'start'; S = mode === 'steady' ? M.steady(+$('pw').value) : M.starting(tm); cur(); ev(); paint(); };
  $('play').onclick = () => { if (playing) { playing = false; paint(); return; } if (mode !== 'start' || tm >= 5) tm = 0; $('pw').value = 100; playing = true; goto(tm); };
  $('play2').onclick = () => { playing = false; tm = 0; $('play').onclick(); document.querySelector('.fg').scrollIntoView({ behavior: Kit.calm ? 'auto' : 'smooth' }); };
  $('cut').onclick = () => { playing = false; mode = 'down'; downT = 0; };
  $('pw').oninput = e => { S = M.steady(+e.target.value); paint(); };
  let drag = false; const at = e => { playing = false; $('pw').value = 100; const b = ch.getBoundingClientRect(); const a = X(0), z = X(5); goto((e.clientX - b.left - a) / (z - a) * 5); };
  ch.addEventListener('pointerdown', e => { drag = true; ch.setPointerCapture(e.pointerId); at(e); }); ch.addEventListener('pointermove', e => drag && at(e)); for (const k of ['pointerup', 'pointercancel']) ch.addEventListener(k, () => drag = false);
  const cro = new ResizeObserver(draw); cro.observe(wrap); draw(); ev(); paint();

  const keyFlow = k => { const s = S.flow; return k === 'mh' || k === 'mo' ? s : k === 'pb' ? s : k === 'mov' ? s * Math.min(1, S.mov / 50) : k === 'ccv' ? s * S.ccv / 100 : k === 'fpov' ? s * Math.min(1, S.fpov / 45) : k === 'opov' ? s * Math.min(1, S.opov / 45) : s * (S.fire ? S.fire[k] : 1); };
  Kit.loop($('flow'), dt => {
    if (playing) { goto(tm + dt / 4); if (tm >= 5) { playing = false; goto(5); } }
    if (mode === 'down') { // shutdown: oxygen first, hydrogen last
      downT += dt / 2; const f = Math.exp(-downT * 1.6), z = M.starting(0), s = M.steady(100); S = Object.assign(z, { P: f * 100, pc: 189 * f, opov: 62 * Math.max(0, 1 - downT / 1.2), fpov: 76 * Math.max(0, 1 - downT / 1.7), mov: 100 * M.clamp(1 - (downT - .3) / 2.4, 0, 1), mfv: 100 * M.clamp(1 - (downT - 1.6) / 1.4, 0, 1), ccv: 100 * M.clamp(1 - (downT - 1.8) / 1.2, 0, 1), flow: f, pFuel: 388 * f, pOx: 265 * f, pBoost: 454 * f, mh: 67 * f, mo: 406 * f, tFpb: 696 * f, tOpb: 452 * f, fire: { fpb: f, opb: f, mcc: f } }); for (const k in s.rpm) S.rpm[k] = s.rpm[k] * f;
      if (downT > 3.4) { S = M.starting(0); S.ccv = 0; mode = 'off'; tm = 0; cur(); evI = -1; $('ev').innerHTML = $('ev2').innerHTML = '<h3>Shut down safely</h3><p>Oxygen is cut first and hydrogen last, so the engine never runs hot on its way down. The main fuel valve stays open for more than a second after the command.</p>'; } paint();
    }
    if (Kit.calm) return;
    fl.forEach((p, i) => { const l = L[i] || L[7]; off[i] -= dt * 85 * keyFlow(l[3]); p.style.strokeDashoffset = off[i] % 280; p.style.opacity = M.clamp(keyFlow(l[3]) * 6, .08, 1); });
    for (const [id, k] of [['p-lpf', 'lpf'], ['p-lpf2', 'lpf'], ['p-hpf', 'hpf'], ['p-hpf2', 'hpf'], ['p-lpo', 'lpo'], ['p-lpo2', 'lpo'], ['p-hpo', 'hpo'], ['p-hpo2', 'hpo'], ['p-hpo3', 'hpo']]) { rot[id] = (rot[id] || 0) + dt * S.rpm[k] / 34360 * 720; $(id).style.transform = `rotate(${rot[id] % 360}deg)`; }
  });
  window.__flow = { goto, set: x => S = x };
}
