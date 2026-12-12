// 租屋與通勤財務決策模型：與 Excel「驗算」工作表使用相同公式與假設
(function (root) {
  const VEH = { mode: '貸款', fee: 0, tax: 0, life: 0, othM: 0, othO: 0, S: 15, a: 1 };
  const DEF = {
    Y: 4, EAR: 0.015, days: 20, M: 10, W: 200, G: 30, B0: 30000, Bm: 8000, rentG: 0, fuelG: 0, tchg: 0, rchg: 0,
    R: 8500, kdep: 2, refund: 1, util: 1800, furn: 5000, move: 2000, meal: 2000, subsidy: 0, transA: 300, tA: 10, aA: 0.75,
    lifeB: 0, othMA: 0, othOA: 0, othMB: 0, othOB: 0, modeB: '月票', pass: 1200, fare: 30, xfer: 0, custB: 1200, shuttle: 0, family: 0, tB: 60, aB: 0.5,
    C: { ...VEH, P: 90000, cur: 60000, DP: 30000, i: 0.04, n: 36, dep: 0.15, E: 40, park: 300, mnt: 3000, ins: 1500, t: 18 },
    D: { ...VEH, P: 650000, cur: 400000, DP: 200000, i: 0.03, n: 60, dep: 0.12, E: 12, park: 3000, mnt: 12000, ins: 15000, t: 30 },
  };
  const PRESETS = [
    { name: '情境一：一般大學生', set: {} },
    { name: '情境二：長途通勤學生', set: { EAR: 0.02, B0: 50000, Bm: 12000, R: 9000, tB: 100, 'C.t': 35 } },
    { name: '情境三：高時間價值新鮮人', set: { Y: 5, EAR: 0.025, days: 22, M: 12, W: 400, B0: 25000, Bm: 25000, R: 12000, tB: 90, 'C.t': 35 } },
  ];
  function withPreset(i) {
    const p = JSON.parse(JSON.stringify(DEF));
    for (const [k, v] of Object.entries(PRESETS[i].set)) { const s = k.split('.'); s.length > 1 ? (p[s[0]][s[1]] = v) : (p[k] = v); }
    return p;
  }
  function compute(p) {
    const N = Math.max(1, Math.round(p.Y * 12)), rd = Math.pow(1 + p.EAR, 1 / 12) - 1, df = t => Math.pow(1 + rd, -t);
    const gr = (g, t) => Math.pow(1 + g, Math.floor((t - 1) / 12));
    const flag = t => ((t - 1) % 12 + 1) <= Math.min(12, Math.max(0, p.M)) ? 1 : 0;
    const pv = f => { let s = 0; for (let t = 1; t <= N; t++) s += f(t) * df(t); return s; };
    const mx = f => { let m = 0; for (let t = 1; t <= N; t++) m = Math.max(m, f(t)); return m; };
    const hrs = (tm, a) => pv(t => flag(t) * 2 * tm * (1 + p.tchg) / 60 * p.days * a);
    const O = {};
    const dep = p.kdep * p.R, cashA = t => p.R * gr(p.rentG, t) - p.subsidy + p.util + p.meal + p.othMA + flag(t) * p.transA;
    O.A = { c0: dep + p.furn + p.move + p.othOA, pvD: pv(cashA), pvRec: dep * p.refund * df(N), H: hrs(p.tA, p.aA), maxM: mx(cashA) };
    O.A.fin = O.A.c0 + O.A.pvD - O.A.pvRec;
    const fareM = p.modeB === '自訂每月金額' ? p.custB : p.xfer * p.days + (p.modeB === '單次購票' ? 2 * p.fare * p.days : p.pass);
    const cashB = t => flag(t) * (fareM + p.shuttle) + p.family + p.lifeB + p.othMB;
    O.B = { c0: p.othOB, pvD: pv(cashB), pvRec: 0, H: hrs(p.tB, p.aB), maxM: mx(cashB), fareM };
    O.B.fin = O.B.c0 + O.B.pvD;
    for (const k of ['C', 'D']) {
      const v = p[k], loanMode = v.mode === '貸款';
      const Pe = v.mode === '已有車' ? v.cur : v.P;
      const nn = Math.max(1, Math.round(v.n)), down = loanMode ? v.DP : Pe, L = loanMode ? Math.max(0, Pe - v.DP) : 0, r = v.i / 12;
      const pm = L > 0 ? (r === 0 ? L / nn : L * r / (1 - Math.pow(1 + r, -nn))) : 0;
      const fuel = v.E > 0 ? 2 * v.S * p.days / v.E * p.G : 0;
      const loanF = t => t <= Math.min(nn, N) ? pm : 0;
      const dayF = t => v.park + v.life + v.othM + flag(t) * fuel * gr(p.fuelG, t) + (t % 12 === 0 ? v.mnt + v.ins + v.tax : 0);
      const RV = Pe * Math.pow(1 - v.dep, N / 12) * (1 + p.rchg);
      const bal = L > 0 && N < nn ? (r === 0 ? L - pm * N : L * Math.pow(1 + r, N) - pm * (Math.pow(1 + r, N) - 1) / r) : 0;
      const o = { c0: down + v.fee + v.othO, pvL: pv(loanF), pvD: pv(dayF), pvB: bal * df(N), pvRec: RV * df(N), H: hrs(v.t, v.a),
        maxM: mx(t => loanF(t) + dayF(t)), pm, L, RV, bal, fuel };
      o.fin = o.c0 + o.pvL + o.pvD + o.pvB - o.pvRec;
      O[k] = o;
    }
    const ann = x => rd === 0 ? x / N : x * rd / (1 - Math.pow(1 + rd, -N));
    for (const k of 'ABCD') {
      const o = O[k];
      o.pvT = p.W * o.H; o.econ = o.fin + o.pvT; o.emcF = ann(o.fin); o.emcE = ann(o.econ);
      o.gapI = Math.max(0, o.c0 - p.B0); o.gapM = Math.max(0, o.maxM - p.Bm); o.ok = o.gapI === 0 && o.gapM === 0;
    }
    const kR = pv(t => gr(p.rentG, t)) + p.kdep * (1 - p.refund * df(N));
    const be = {}, tm = { B: p.tB, C: p.C.t, D: p.D.t };
    for (const x of 'BCD') {
      const a = O.A, b = O[x];
      const ws = b.H === a.H ? null : (a.fin - b.fin) / (b.H - a.H);
      const rs = p.R + (b.econ - a.econ) / kR;
      const g = tm[x] ? b.H / tm[x] : 0, ts = g * p.W ? (a.econ - b.fin) / (p.W * g) : null;
      be[x] = { ws: ws !== null && ws >= 0 ? ws : null, wdir: b.H > a.H ? 'above' : 'below', rs: rs >= 0 ? rs : null, ts: ts !== null && ts > 0 ? ts : null,
        lower: a.econ < b.econ ? 'A' : x, diff: Math.abs(a.econ - b.econ) };
    }
    return { N, rd, O, be, kR };
  }
  const api = { DEF, PRESETS, withPreset, compute };
  if (typeof module !== 'undefined') module.exports = api; else root.RR = api;
})(this);
