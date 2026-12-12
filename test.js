// 與 Excel「驗算」工作表三組情境比對：node test.js
const RR = require('./calc.js'), exp = require('./expected.json');
let bad = 0, n = 0;
const chk = (name, a, b) => { n++; const ok = (a === null || b === null) ? a === b : Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)); if (!ok) { bad++; console.log('不一致', name, a, b); } };
exp.forEach((e, s) => {
  const r = RR.compute(RR.withPreset(s));
  for (const t of 'ABCD') {
    const o = r.O[t];
    chk(`S${s + 1} fin${t}`, o.fin, e['fin' + t]); chk(`S${s + 1} econ${t}`, o.econ, e['econ' + t]);
    chk(`S${s + 1} emc${t}`, o.emcE, e['eme' + t]); chk(`S${s + 1} maxM${t}`, o.maxM, e['mx' + t]);
    n++; if (o.ok !== e['ok' + t]) { bad++; console.log('可負擔不一致', s + 1, t); }
  }
  for (const x of 'BCD') { chk(`S${s + 1} W*${x}`, r.be[x].ws, e['ws' + x]); chk(`S${s + 1} R*${x}`, r.be[x].rs, e['rs' + x]); chk(`S${s + 1} t*${x}`, r.be[x].ts, e['ts' + x]); }
});

// 回歸測試：租屋通勤較久時，時間價值門檻方向應為「低於」
{
  const p = RR.withPreset(0);
  Object.assign(p, { R: 2000, util: 0, meal: 0, furn: 0, move: 0, transA: 0, tA: 90, tB: 10, modeB: '自訂每月金額', custB: 6000 });
  const r = RR.compute(p), ws = r.be.B.ws;
  n++; if (r.be.B.wdir !== 'below') { bad++; console.log('wdir 應為 below'); }
  n++; if (!(ws > 0)) { bad++; console.log('ws 應為正'); }
  for (const [W, rentWins] of [[ws * 0.9, true], [ws * 1.1, false]]) {
    const q = RR.compute({ ...p, W }).O;
    n++; if ((q.A.econ < q.B.econ) !== rentWins) { bad++; console.log('門檻方向與實際成本不符', W); }
  }
  const p2 = RR.withPreset(1), r2 = RR.compute(p2);
  n++; if (r2.be.B.wdir !== 'above') { bad++; console.log('一般情境 wdir 應為 above'); }
}
console.log(bad ? `失敗：${bad}/${n}` : `全部一致：${n} 項`);
process.exit(bad ? 1 : 0);
