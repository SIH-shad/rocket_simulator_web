/* Section 4: the 20 ms loop and the fault lab */
{
  const $ = i => document.getElementById(i);
  /* ---- the loop ---- */
  const TASK = [
    [1.6, 'Check itself', 'Before touching the engine, the computer tests its own memory and arithmetic. A computer that cannot trust itself hands over to its twin.'],
    [4.4, 'Work out the valves', 'It compares measured thrust and mixture with what was asked for, then calculates how far each of the five valves should be open.'],
    [3.6, 'Read the sensors', 'Pressures, temperatures, pump speeds, hydrogen flow and actual valve positions. Every important one is measured at least twice.'],
    [3.2, 'Check the limits', 'Is a turbine too hot? Is the seal between hydrogen and oxygen holding? If enough good sensors say a limit is broken, the engine is stopped.'],
    [2.8, 'Send the commands', 'New positions go to the hydraulic actuators, and a report goes to the rocket\'s flight computers.'],
    [2, 'Read again', 'A second look at the fastest-changing sensors, ready for the next loop.'],
    [1, 'Check its power', 'It measures its own supply voltages.'],
    [1.4, 'Check itself again', 'One last self-test. Then it resets the two watchdog timers and the whole thing starts over.']
  ];
  const pol = (r, a) => [220 + r * Math.sin(a), 220 - r * Math.cos(a)].map(v => v.toFixed(1)).join(','), arc = (r0, r1, a, b) => { const l = b - a > Math.PI ? 1 : 0; return `M${pol(r1, a)}A${r1},${r1} 0 ${l} 1 ${pol(r1, b)}L${pol(r0, b)}A${r0},${r0} 0 ${l} 0 ${pol(r0, a)}Z`; };
  let acc = 0; const seg = TASK.map(x => { const a = acc / 20 * 2 * Math.PI; acc += x[0]; return [a + .012, acc / 20 * 2 * Math.PI - .012]; });
  $('ring').innerHTML = seg.map((s, i) => `<path class="sg1" data-i="${i}" d="${arc(118, 182, s[0], s[1])}" fill="#1b0b02" fill-opacity=".22" style="cursor:pointer"/>`).join('')
    + [0, 5, 10, 15].map(m => { const a = m / 20 * 2 * Math.PI; return `<path d="M${pol(186, a).replace(',', ' ')}L${pol(196, a).replace(',', ' ')}" stroke="#1b0b02" stroke-width="3"/><text x="${pol(210, a).split(',')[0]}" y="${+pol(210, a).split(',')[1] + 5}" text-anchor="middle" fill="#1b0b02">${m || 20}</text>`; }).join('')
    + `<path id="hand" d="M220 107L220 138" stroke="#fff" stroke-width="5" stroke-linecap="round" style="transform-origin:220px 220px"/><text x="220" y="206" text-anchor="middle" fill="#1b0b02" style="font:600 64px 'Barlow Condensed',sans-serif">20</text><text x="220" y="230" text-anchor="middle" fill="#1b0b02">milliseconds</text><text x="220" y="256" text-anchor="middle" fill="#331605" style="font-weight:500">slowed 600 times</text>`;
  let ms = 6.2, hold = 0, ti = -1; const segs = [...document.querySelectorAll('.sg1')];
  const task = i => { if (i === ti) return; ti = i; segs.forEach((s, k) => { s.setAttribute('fill', k === i ? '#072b30' : '#1b0b02'); s.setAttribute('fill-opacity', k === i ? 1 : .22); }); $('rh').textContent = TASK[i][1]; $('rp').textContent = TASK[i][2]; };
  const loopTo = m => { $('hand').style.transform = `rotate(${m * 18}deg)`; let a = 0, i = 0; for (; i < 7 && a + TASK[i][0] <= m; i++) a += TASK[i][0]; task(i); };
  $('ring').addEventListener('click', e => { const i = e.target.dataset.i; if (i === undefined) return; let a = 0; for (let k = 0; k < i; k++) a += TASK[k][0]; ms = a + TASK[i][0] / 2; hold = 5; loopTo(ms); }); loopTo(ms);

  /* ---- fault lab: a small control loop stepped at 50 Hz ---- */
  const FAULTS = {
    one: ['One sensor lies', 'A jump that large in a fiftieth of a second is impossible, so the computer strikes that sensor out and trusts the other one. Nothing else changes.'],
    two: ['Both sensors lie', 'This really happened. On 29 July 1985, Challenger\'s centre engine was shut down 5 minutes 43 seconds into flight by failing temperature sensors. The engine was healthy. The crew still reached a lower orbit on the other two.'],
    hot: ['Turbine overheats', 'Both sensors climb together and agree, so the computer believes them. Past the limit for three loops in a row, it stops the engine before a blade can fail. Now switch automatic shutdown off and try again to see why it exists.'],
    comp: ['Computer A dies', 'On Columbia in 1999, a short circuit five seconds after liftoff knocked out one computer on each of two engines. The twins took over and nobody on board felt anything. Press again to kill B as well.'],
    valve: ['Valve stops moving', 'The computer cannot trust a valve that ignores it, so it locks all five in place with trapped hydraulic oil. The engine keeps pushing at its last setting but can no longer throttle. Try the slider.'],
    leak: ['Nozzle springs a leak', 'This happened too, on Columbia in 1999. A loose pin broke three nozzle cooling tubes. Hydrogen leaked away, pressure sagged, and the computer opened the preburner valve to win it back. Thrust recovered, the turbine ran hotter and oxygen drained faster.']
  };
  $('faults').innerHTML = Object.entries(FAULTS).map(([k, v]) => `<button data-f="${k}">${v[0]}</button>`).join('');
  const LIMIT = 816; let s, buf, time, allow = true;
  const stamp = () => `${Math.floor(time / 60)}:${(time % 60).toFixed(2).padStart(5, '0')}`;
  const log = (m, bad) => { const l = document.createElement('li'); if (bad) l.className = 'bad'; const b = document.createElement('b'), p = document.createElement('span'); b.textContent = stamp(); p.textContent = m; l.append(b, p); $('log').prepend(l); while ($('log').children.length > 40) $('log').lastChild.remove(); };
  const say = m => $('why').innerHTML = m;
  const reset = first => {
    s = { cmd: +$('cp').value, ref: 100, P: 100, dis: 0, i: 62.5, a: true, b: true, lead: 'A', eng: 'Running', heat: 0, fa: 0, fb: 0, badA: false, badB: false, n: 0, lock: false, leak: 0, f: {} }; buf = []; time = 0; $('log').innerHTML = ''; $('fix').className = '';
    for (let i = 0; i < 400; i++) step(true); time = 0; log(first ? 'Engine at mainstage. Thrust and mixture loops closed.' : 'Engine repaired and running again.'); say('Two temperature sensors watch the hydrogen pump\'s turbine. The dashed line is the limit they must not cross.'); boxes();
  };
  const boxes = () => { const on = s.eng === 'Running'; $('ab').innerHTML = `<div class="${!s.a ? 'off' : s.lead === 'A' ? 'act' : ''}">Computer A<b>${!s.a ? 'Failed' : s.lead === 'A' ? 'In charge' : 'Standby'}</b></div><div class="${!s.b ? 'off' : s.lead === 'B' ? 'act' : ''}">Computer B<b>${!s.b ? 'Failed' : s.lead === 'B' ? 'In charge' : 'Standby'}</b></div><div class="${on ? 'act' : 'off'}">Engine<b>${on && s.lock ? 'Locked' : s.eng}</b></div>`; $('fix').className = on && !s.lock && s.a ? '' : 'go'; };
  const stop = (m, how = 'Shut down') => { if (s.eng !== 'Running') return; s.eng = how; log(m, 1); if (how === 'Shut down') log('Oxygen valves closing first, main fuel valve last.'); boxes(); };
  const rnd = a => (Math.random() - .5) * a;
  function step(quiet) {
    time += .02; const run = s.eng === 'Running';
    if (run) {
      if (!s.lock) s.ref += M.clamp(s.cmd - s.ref, -.2, .2);                       // 10% per second
      s.dis += ((s.leak ? -16 : 0) - s.dis) * .03;                                    // leak drags pressure down
      if (!s.lock) { const err = s.ref - s.P; s.i = M.clamp(s.i + err * .035, 30, 95); } const want = 100 + (s.i - 62.5) * 2 + s.dis; s.P += (want - s.P) * .09;
      s.heat += s.f.hot ? .9 : 0;
    } else { s.P += (0 - s.P) * .05; s.heat *= .97; }
    const T = run ? 640 + (s.P - 100) * 2.2 + (s.i - 62.5 - (s.P - 100) / 2) * 9 + s.heat : Math.max(60, (buf.length ? buf[buf.length - 1].T : 600) * .985);
    if (s.f.one) s.fa = 300; if (s.f.two) { s.fa = Math.min(260, s.fa + 1.3); if (time > s.t2 + 1.2) s.fb = Math.min(260, s.fb + 1.6); }
    const a = T + s.fa + rnd(8), b = T + s.fb + rnd(8);
    if (run && !quiet) {
      if (s.f.one && !s.badA) { s.badA = true; log('Turbine sensor A jumped 300 °C in one loop. Not believable. Disqualified.', 1); log('Using sensor B alone.'); }
      const v = [!s.badA && a > LIMIT, !s.badB && b > LIMIT], good = (s.badA ? 0 : 1) + (s.badB ? 0 : 1), hit = v[0] + v[1];
      if (good && hit === good) { s.n++; if (s.n === 1 && !s.warn) { s.warn = 1; log(`Turbine over ${LIMIT} °C on every good sensor. Counting loops.`, 1); } if (s.n === 3) { if (allow) stop('Three loops in a row over the limit. Shutdown.'); else log('Shutdown is switched off. The engine keeps running.', 1); } } else if (hit === 0) s.n = 0;
      if (T > 965) { stop('Turbine blade failure. Engine lost.', 'Destroyed'); say('With shutdown switched off, nothing stopped the heat. On the real engine this could tear the pump apart at more than 34,000 rpm. Turning the limits off is only sensible when you are sure the sensors are lying.'); }
    }
    buf.push({ c: s.cmd, P: s.P, T, a: s.badA ? null : a, b, x: s.badA ? a : null }); if (buf.length > 400) buf.shift();
  }
  $('faults').onclick = e => {
    const k = e.target.dataset.f; if (!k) return; if (s.eng !== 'Running') { say('This engine has stopped. Press "Repair and restart" first.'); return; } if (k !== 'comp' && s.f[k]) return; say(FAULTS[k][1]);
    if (k === 'comp') { if (s.a) { s.a = false; log('Computer A missed its check-in. Watchdog timer ran out after 18 ms.', 1); s.lead = 'B'; log('Computer B is in charge. Less than one loop was lost.'); } else { s.b = false; stop('Computer B failed too. No computer left, so the valves close by themselves.'); } }
    else { s.f[k] = 1; if (k === 'two') { s.t2 = time; log('Turbine sensor A is drifting up.', 1); } if (k === 'hot') log('Turbine temperature is climbing on both sensors.', 1); if (k === 'valve') { s.lock = true; log('Oxidizer preburner valve is not following commands.', 1); log('Hydraulic lockup. All five valves held in place.'); } if (k === 'leak') { s.leak = 1; log('Chamber pressure is sagging. Opening the oxidizer preburner valve.', 1); setTimeout(() => s.leak && s.eng === 'Running' && log('Thrust recovered. Turbine running hotter than before.'), 2600); } }
    boxes();
  };
  $('cp').oninput = e => { s.cmd = +e.target.value; $('cpl').textContent = s.cmd + '%'; }; $('cp').onchange = () => { if (s.eng === 'Running') log(s.lock ? `Command for ${s.cmd}% ignored. Valves are locked.` : `Throttle command: ${s.cmd}%. Moving at 10% per second.`, s.lock); };
  $('inh').onclick = () => { allow = !allow; $('inh').setAttribute('aria-pressed', allow); $('inh').textContent = allow ? 'Automatic shutdown allowed' : 'Automatic shutdown off'; log(allow ? 'Limit shutdown switched on.' : 'Limit shutdown switched off by the crew.', !allow); s.n = 0; };
  $('fix').onclick = () => reset(); 
  const cv = $('strip'), x = cv.getContext('2d');
  function paint() {
    const d = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    const l = 14, r = W - 58, X = i => l + (r - l) * (i + 400 - buf.length) / 399, h2 = H / 2, f = "500 14px Barlow, sans-serif", ff = '600 16px Barlow, sans-serif';
    const plot = (Y, k, c, w, dash) => { x.beginPath(); let up = true; buf.forEach((p, i) => { const v = p[k]; if (v == null) { up = true; return; } up ? x.moveTo(X(i), Y(v)) : x.lineTo(X(i), Y(v)); up = false; }); x.strokeStyle = c; x.lineWidth = w; x.setLineDash(dash || []); x.lineJoin = 'round'; x.stroke(); x.setLineDash([]); };
    const y1 = v => h2 - 14 - (h2 - 52) * v / 120, y2 = v => H - 14 - (h2 - 44) * M.clamp(v, 0, 1050) / 1050;
    x.fillStyle = '#eef6f3'; x.font = ff; x.fillText('Thrust', l, 24); x.fillText('Hydrogen turbine temperature', l, h2 + 22); x.strokeStyle = '#2c6066'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, h2); x.lineTo(W, h2); x.stroke();
    x.font = f; x.fillStyle = '#b5d0cf'; x.fillText('dashed: what was asked for', l + 58, 24);
    x.strokeStyle = '#ff9c72'; x.setLineDash([3, 5]); x.beginPath(); x.moveTo(l, y2(LIMIT)); x.lineTo(r, y2(LIMIT)); x.stroke(); x.setLineDash([]); x.fillStyle = '#ffb79a'; x.fillText('limit ' + LIMIT + ' °C', l, y2(LIMIT) - 6);
    plot(y1, 'c', '#b5d0cf', 1.5, [6, 5]); plot(y1, 'P', '#fff', 3); plot(y2, 'a', '#ffb040', 2); plot(y2, 'b', '#4fd0bd', 2); plot(y2, 'x', '#7c6a4a', 1.5, [2, 4]);
    const e = buf[buf.length - 1]; x.font = ff; x.fillStyle = '#fff'; x.fillText(Math.round(e.P) + '%', r + 8, y1(e.P) + 5); let ya = y2(e.a ?? e.x) + 5, yb = y2(e.b) + 5; if (Math.abs(ya - yb) < 16) { const m = (ya + yb) / 2; ya = m - 8; yb = m + 8; }
    x.fillStyle = s.badA ? '#b09a74' : '#ffb040'; x.fillText('A ' + Math.round(e.a ?? e.x) + '°', r + 6, ya); x.fillStyle = '#4fd0bd'; x.fillText('B ' + Math.round(e.b) + '°', r + 6, yb);
  }
  reset(true); let carry = 0;
  Kit.loop($('computer'), dt => {
    if (!Kit.calm) { if (hold > 0) hold -= dt; else { ms = (ms + dt * 1000 / 600) % 20; loopTo(ms); } }
    carry += dt; while (carry >= .02) { step(); carry -= .02; } paint();
  });
  window.__pc = { f: k => document.querySelector(`[data-f=${k}]`).click() };
}
