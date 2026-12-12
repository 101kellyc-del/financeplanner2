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
console.log(bad ? `失敗：${bad}/${n}` : `全部一致：${n} 項`);
process.exit(bad ? 1 : 0);
