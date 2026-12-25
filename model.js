/* Numbers behind the page: engine state, start sequence, and the ascent simulation.
   Engine figures are anchored to the SSME orientation manual (104.5% power) and the
   L3Harris spec sheet (109%); anything between is interpolated. */
const M = (() => {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const table = (tb, x) => {
    if (x <= tb[0][0]) return tb[0][1];
    for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) {
      const [x0, y0] = tb[i - 1], [x1, y1] = tb[i];
      return lerp(y0, y1, (x - x0) / (x1 - x0));
    }
    return tb[tb.length - 1][1];
  };

  /* ---------- steady running at a power level (percent) ---------- */
  function steady(P) {
    const k = P / 104.5;
    return {
      P, on: 1, t: null,
      pc: 206.4 * P / 109,                                  // bar, main chamber
      mfv: 100, mov: 100,
      ccv: clamp(table([[67, 50], [100, 100]], P), 0, 100),
      opov: table([[67, 47], [100, 62.5], [109, 67]], P),
      fpov: table([[67, 56], [100, 76], [109, 81]], P),
      rpm: {
        lpf: 16000 * Math.pow(k, .55), hpf: 34360 * Math.pow(k, .62),
        lpo: 5100 * Math.pow(k, .55), hpo: 22220 * Math.pow(k, .75)
      },
      pFuel: 410 * Math.pow(k, 1.25), pOx: 279 * Math.pow(k, 1.2), pBoost: 481 * Math.pow(k, 1.3),
      pFpb: 330 * Math.pow(k, 1.25), pOpb: 332 * Math.pow(k, 1.25),
      tFpb: 710 + (P - 104.5) * 3.2, tOpb: 466 + (P - 104.5) * 3,
      mh: 70.3 * k, mo: 424 * k,                            // kg/s
      flow: k
    };
  }

  /* ---------- start sequence, seconds after the start command ---------- */
  const start = {
    mfv: [[0, 0], [.67, 100]],
    fpov: [[.1, 0], [.38, 56], [.72, 56], [.77, 46], [.86, 56], [1.15, 56], [1.2, 47], [1.42, 47], [1.9, 54], [2.4, 54], [3.8, 74], [5, 76]],
    opov: [[.12, 0], [.36, 42], [.84, 46], [.95, 54], [1.16, 54], [1.24, 42], [1.5, 46], [2, 51], [2.4, 51], [3.8, 61.5], [5, 62.5]],
    mov: [[.2, 0], [1.25, 58], [2.4, 58], [3.8, 100]],
    ccv: [[0, 100], [1.5, 100], [2, 70], [2.4, 70], [3.8, 100]],
    pc: [[0, 0], [1.42, 1], [1.5, 6], [1.62, 17], [2, 25], [2.4, 25], [2.6, 27], [3.75, 92], [4.1, 99], [5, 100]],
    hpf: [[0, 0], [.25, 300], [.6, 2400], [.75, 2700], [1.25, 5400], [1.5, 10500], [2, 17500], [2.4, 18000], [3.8, 32600], [5, 33440]],
    fpb: [[0, 0], [.35, 0], [.6, .12], [1.35, .2], [1.42, .55], [2, .6], [3.8, 1]],
    opb: [[0, 0], [1.1, 0], [1.3, .1], [1.55, .15], [1.62, .55], [2, .6], [3.8, 1]],
    mcc: [[0, 0], [.9, 0], [1.42, .08], [1.52, .55], [2, .62], [3.8, 1]]
  };
  const startEvents = [
    [0, 'Start command', 'The main fuel valve swings open first. Hydrogen always leads, so nothing in the engine ever meets pure hot oxygen. All six spark plugs begin firing.'],
    [.1, 'Fuel preburner fed', 'The fuel preburner valve cracks open to 56% and the first turbine starts to feel gas.'],
    [.72, 'A deliberate dip', 'Cold hydrogen boiling in warm pipes makes the fuel pressure surge about twice a second. The computer pinches the fuel preburner valve exactly in time with the dip, so the mixture never runs hot.'],
    [1.25, 'First hard check', 'Is the big fuel pump turning at 4,600 rpm or more? If not, the computer stops the engine here.'],
    [1.4, 'Fuel preburner primes', 'Its oxygen dome fills completely and it lights properly.'],
    [1.5, 'Main chamber primes', 'Chamber pressure jumps. A tenth of a second later the oxidizer preburner follows.'],
    [2, 'Holding at one quarter', 'Pressure waits near 25% while the computer confirms that all three fires are burning. The coolant valve is pulled in to 70%.'],
    [2.4, 'Thrust loop closes', 'Until now the valves followed a script. From here the computer measures chamber pressure and steers it up the ramp.'],
    [3.8, 'Mixture loop closes', 'The computer starts trimming the fuel preburner valve to hold 6 kg of oxygen to 1 kg of hydrogen.'],
    [5, 'Full power', 'Stable at 100%, about five seconds after a cold start.']
  ];
  function starting(t) {
    const s = steady(100), f = table(start.pc, t) / 100, h = table(start.hpf, t), r = h / 33440;
    return Object.assign(s, {
      t, on: f > .03 ? 1 : 0, P: f * 100, pc: 206.4 * f / 1.09,
      mfv: table(start.mfv, t), mov: table(start.mov, t), ccv: table(start.ccv, t),
      opov: table(start.opov, t), fpov: table(start.fpov, t),
      rpm: { lpf: 15600 * r, hpf: h, lpo: 4980 * table(start.opb, t), hpo: 21500 * table(start.opb, t) * Math.min(1, r * 1.1) },
      pFuel: 388 * r * r + 2 * Math.min(1, t), pOx: 265 * f, pBoost: 454 * f, pFpb: 312 * f, pOpb: 314 * f,
      tFpb: lerp(-200, 696, table(start.fpb, t)), tOpb: lerp(-200, 452, table(start.opb, t)),
      mh: 67 * Math.max(r, .03 * Math.min(1, t * 3)), mo: 406 * f,
      flow: Math.max(f, r * .5), fire: { fpb: table(start.fpb, t), opb: table(start.opb, t), mcc: table(start.mcc, t) }
    });
  }

  /* ---------- ascent, tuned to the published Artemis I timeline ---------- */
  const R = 6371e3, MU = 3.986e14, WE = 408.4;
  const air = h => {
    const T = h < 11e3 ? 288.15 - .0065 * h : h < 20e3 ? 216.65 : h < 47e3 ? 216.65 + (h - 20e3) * .002 : h < 80e3 ? 270 - (h - 47e3) * .0025 : 190;
    const p = h < 11e3 ? 101325 * Math.pow(T / 288.15, 5.2559) : h < 20e3 ? 22632 * Math.exp(-(h - 11e3) / 6341.6) : 5475 * Math.exp(-(h - 20e3) / 6700);
    return { p, rho: p / (287 * T), a: Math.sqrt(1.4 * 287 * T) };
  };
  const FV = 2278.8e3, MD = 513.8, AE = 4.17;            // one engine at 109%
  const thr0 = [[-6.6, 0], [-1.6, 100], [0, 100], [1.5, 109], [44, 109], [50, 100], [78, 100], [84, 109], [117, 109], [121, 85], [131, 85], [135, 109]];
  // each five-segment booster, MN
  const srb = [[0, 0], [.3, 14.6], [14, 15.6], [22, 14], [32, 11.6], [46, 11], [58, 12.6], [72, 14], [88, 13.8], [102, 12.6], [112, 10.6], [120, 5.2], [126, 1.2], [131, .2]];
  const srbTotal = (() => { let s = 0; for (let t = 0; t < 131; t += .1) s += table(srb, t) * .1; return s; })();
  const TS = 131, TF = 191, TL = 196, TE = 481, SEP = 493;
  function ascent(k) {
    const out = [], dt = .1;
    let m = -0, h = 0, v = 0, g = Math.PI / 2, x = 0, core = 977e3, sp = 1, up = k.up, thr = 100;
    // state is kept in the rotating frame until the turn, then speed is treated as Earth-relative
    let vx = 0, vy = 0;
    const COREDRY = 85.3e3, SRBDRY = 97.5e3, SRBPROP = 628e3, FAIR = 1.4e3, LAS = 7e3;
    for (let i = 0; i <= Math.round(TE / dt); i++) {
      const t = i * dt, A = air(Math.max(0, h)), srbF = t < TS ? table(srb, t) : 0;
      sp = clamp(sp - srbF * dt / srbTotal, 0, 1);
      m = COREDRY + core + up + (t < TF ? FAIR : 0) + (t < TL ? LAS : 0) + (t < TS ? 2 * (SRBDRY + SRBPROP * sp) : 0);
      const V = Math.hypot(vx, vy);
      let P = table(thr0, t);
      if (t > 140) P = clamp(Math.min(P, k.glim * 9.81 * m / (4 * FV) * 109), 67, 109);
      if (t > TE - 6) P = Math.min(P, 67);
      const Tcore = 4 * (FV * P / 109 - A.p * AE), T = Tcore + 2 * srbF * 1e6;
      const q = .5 * A.rho * V * V, mach = V / A.a;
      const cd = table([[0, .3], [.8, .36], [1.1, .62], [1.6, .56], [3, .38], [6, .28]], mach);
      const D = q * cd * (t < TS ? 77 : 55.4);
      let th;                                            // thrust direction above local horizon
      if (t < 9) th = Math.PI / 2;
      else if (t < 26) th = Math.PI / 2 - k.kick * smooth(9, 26, t);
      else if (t < TS) th = Math.atan2(vy, vx) * 1;
      else { const lt = Math.atan(k.a - k.b * (t - TS) / 350); th = lerp(out[out.length - 1].gam, lt, smooth(TS, TS + 20, t)); }
      const r = R + h, vin = vx + WE, grav = MU / (r * r) - vin * vin / r;
      const ax = T / m * Math.cos(th) - (V ? D / m * vx / V : 0) - vy * vin / r;
      const ay = T / m * Math.sin(th) - (V ? D / m * vy / V : 0) - grav;
      if (i % 5 === 0 || i === Math.round(TE / dt)) out.push({
        t, h, x, V, th, gam: V > 1 ? Math.atan2(vy, vx) : Math.PI / 2, q, mach, m, P, core: core / 977e3, srb: t < TS ? sp : 0,
        srbF, T, Tcore, acc: (T - D) / m / 9.81, pa: A.p / 1e5
      });
      vx += ax * dt; vy += ay * dt; if (h <= 0 && vy < 0) vy = 0;
      h += vy * dt; x += vx * dt * R / r; core -= 4 * MD * P / 109 * dt;
    }
    out.end = { h, vin: Math.hypot(vx + WE, vy), V: Math.hypot(vx, vy), gam: Math.atan2(vy, vx + WE) * 57.3, core, m };
    return out;
  }
  const K = { kick: .125159, a: .862984, b: .806691, up: 78881, glim: 3.70538 };

  return { clamp, lerp, smooth, table, steady, start, startEvents, starting, ascent, air, K, thr0, srb, TS, TF, TL, TE, SEP, AE };
})();
if (typeof module !== 'undefined') module.exports = M;
