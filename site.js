const reports = {
  lu:{
    measure:'Geometric mean speedup',
    charts:[
      {
        title:'Sparse LU',opponent:'oneMKL PARDISO',subtitle:'SuiteSparse Core · FP64 · 8 threads',
        max:2, divisions:4,
        groups:[['Xeon','Cold',1.32],['Xeon','10 solves',1.33],['EPYC','Cold',1.53],['EPYC','10 solves',1.71]],
        caption:'On EPYC Turin, native-lu is <b>1.71× faster</b> over ten solves. The first solve includes symbolic analysis. The next nine reuse it.'
      },
      {
        title:'Python refactorization',opponent:'SciPy SuperLU',subtitle:'Chemical process models · 10 solves · 20 pairs',
        max:10, divisions:5,
        groups:[['AMD EPYC','10 solves',7.32],['AMD Ryzen','10 solves',5.83]],
        caption:'Changing the matrix values while keeping the pattern gives a <b>7.32× speedup</b> on EPYC. Summed wall time improves by 17.67×.'
      }
    ],
    notes:[
      ['Accuracy','113 of 116 Core matrices and all 46 nonsingular Validation matrices meet the 10⁻¹² GOLD threshold. Cold speedup on Xeon reaches 1.36× on Validation.'],
      ['Comparison sets','SuiteSparse Core includes 102 mutually passing pairs on Xeon and 103 on EPYC. The Python benchmark covers 20 matched chemical process cases. Two SciPy timeouts are excluded.'],
      ['Complex and ARM64','Complex SuiteSparse solves run 1.54× faster on Xeon and 1.91× faster on EPYC than PARDISO. On Neoverse-V2, real LU runs 3.29× faster than 8-thread faer and 5.38× faster than single-thread SuperLU.']
    ]
  },
  hsl:{
    measure:'Speedup · geometric mean',
    charts:[
      {
        title:'Optimization and linear solves',opponent:'MUMPS',subtitle:'IPOPT 3.14 · native-hsl MA57 8 threads · MUMPS 1 thread',
        max:3.5, divisions:7,
        groups:[['End to end','42 problems',1.93],['Linear solve','42 problems',2.86]],
        caption:'All 42 problems pass on Ryzen 7 9800X3D. End-to-end speedup is <b>1.93×</b> with eight native-hsl threads and 1.62× with both solvers on one thread.'
      },
      {
        title:'MA57 vs CoinHSL MA27',opponent:'CoinHSL MA27',subtitle:'IPOPT 3.14 · native-hsl MA57 8 threads · MA27 1 thread',
        max:1.75, divisions:7,
        groups:[['Full suite','42 problems',1.09],['COPS physics','Subset',1.39]],
        caption:'On Ryzen 7 9800X3D, the geometric mean speedup over MA27 is <b>1.09×</b> with eight native-hsl threads. With both solvers on one thread, it is 0.92×.'
      }
    ],
    notes:[
      ['SuiteSparse','At 8 threads, geometric mean speedup over MKL PARDISO is 1.78× on Xeon with AVX-512 and 1.58× on the 156-matrix Ryzen suite.'],
      ['MA57 refactorization','Deferred matched ordering cuts refactor time on the TSOPF_FS_b162_c1 AC-OPF KKT system from 103.9 ms to 12.3 ms, an 8.5× speedup.'],
      ['Complex factors','On large complex symmetric and Hermitian fronts, blocked SIMD runs 5× to 7× faster than the previous scalar kernel on one thread. Backward error stays within 1.4 × 10⁻¹⁶.']
    ]
  },
  grid:{
    measure:'Median wall time in seconds',
    charts:[
      {
        title:'AC N−1 voltage screening',opponent:'LightSim2Grid',subtitle:'1888_rte · 2,531 branches · 8 workers',
        max:.8,divisions:4,
        groups:[
          ['Fixed V','KLU',.121,.239,1.95],
          ['Fixed V','Static',.121,.205,1.67],
          ['Q limits','KLU',.235,.653,2.77],
          ['Q limits','Static',.235,.456,1.92]
        ],
        caption:'native-grid wins <b>16 of 16 rounds</b> against both backends. At fixed voltage, paired speedups are 1.95× over KLU and 1.67× over KLUStaticPivot. With Q limits, they reach 2.77× and 1.92× respectively.'
      },
      {
        title:'Full-grid outages',opponent:'PowSyBl OpenLoadFlow',subtitle:'1888_rte · Q limits · 8 workers',
        max:6,divisions:6,
        groups:[['Without bus export','Seconds',.235,4.44]],
        caption:'native-grid screens voltages in <b>0.235 s</b>. OpenLoadFlow also checks operating limits. In three separate trials per configuration, its median time is 4.44 s without bus export and 7.98 s with full export.'
      }
    ],
    notes:[
      ['Woodbury updates','The AC N−1 screen uses low-rank updates to the intact Jacobian. native-grid and LightSim2Grid use a base-case warm start, eight workers, and a tolerance of 10⁻¹⁰ pu. Speedups are medians of paired ratios over 16 interleaved rounds. At 10⁻⁶ pu, native-grid takes 0.087 s at fixed voltage.'],
      ['Outage agreement','All engines agree on 1,566 converged outages, 964 islanding outages, and one nonconvergent outage. The largest voltage difference is about 6.1 × 10⁻¹¹ pu.'],
      ['Branch leverage','HSL supplies inertia-preserving KKT factors and selected inverse entries. All-branch DC outage leverage takes 2.45 ms on 1888_rte and 16.97 ms on 13659_pegase, 6.6× and 75.9× faster than repeated solves.'],
      ['Operating points','All 198 PGLib-OPF v23.07 cases pass up to 78,478 buses. Independent 128-bit MPFR/MPC checks give KKT residuals below 10⁻⁹ and power flow errors below 1.3 × 10⁻¹⁰ pu. PSS/E RAW v33 passes 434 of 438 points up to 31,777 buses.'],
      ['Balanced faults','Complex selected inversion computes all 1,888 driving-point impedances in 2.98 ms on 1888_rte with four phase shifters. Repeated solves take 208 ms.'],
      ['Complete security study','Power flow, 64 outages, leverage, hard AC-OPF, sensitivities, four-outage preventive SCOPF, fault analysis, and harmonics take 303 ms and 53 MiB peak RAM on 1888_rte.']
    ]
  }
};
const samples = {
  lu: {
    name: 'refactor.py',
    code: `import numpy as np
from scipy.sparse import csc_matrix
from native_lu import splu

A = csc_matrix([[3., 1.], [2., 4.]])
b = np.array([4., 6.])

with splu(A) as lu:
    x = lu.solve(b)
    lu.refactor(A.data * 2.0)
    x2 = lu.solve(b)`,
    note: 'With native-lu installed, use splu in place of scipy.sparse.linalg.splu. Refactor requires an unchanged sparsity pattern.'
  },
  hsl: {
    name: 'inverse.py',
    code: `import numpy as np
from scipy.sparse import csc_matrix
from python.scipy_compat import spldlt

A = csc_matrix([[2., 0., 1.],
                [0., 2., 1.],
                [1., 1., 0.]])

with spldlt(A) as ldlt:
    x = ldlt.solve(np.array([3., 3., 2.]))
    print(ldlt.inertia, ldlt.inv_diag())`,
    note: 'Run from the native-hsl checkout after building the release library. The diagonal is computed without forming a dense inverse.'
  },
  grid: {
    name: 'sensitivities.py',
    code: `# Use a loaded native-grid case.
solution = case.solve(tol=1e-9)
s = case.sensitivities(solution)`,
    note: 'On 1888_rte, the sensitivity calculation takes 10.5 ms. It returns nodal dV/dQ, dLMP/dP, capacity cost slopes, and a shortlist of switches ranked by curvature.'
  }
};
const $ = selector => document.querySelector(selector);
function select(group,id) {
  document.querySelectorAll('button[data-'+group+']').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset[group]===id));
  });
}
function chart(spec,id) {
  const {title,opponent,subtitle,max,divisions,groups,caption}=spec;
  const time=id==='grid';
  const display=value=>time?String(value):value.toFixed(2)+'×';
  const position=value=>(100*value/max).toFixed(3)+'%';
  const tick=(v,baseline=false)=>`<div aria-hidden="true" class="tick ${baseline?'baseline':''}" style="bottom:${position(v)}"><span>${baseline?'1×':Number(v.toFixed(2))}</span></div>`;
  let axis='';
  for(let i=0;i<=divisions;i++){
    const v=max*i/divisions;
    if(time || Math.abs(v-1)>max*.075)axis+=tick(v);
  }
  if(!time)axis+=tick(1,true);
  const bars=groups.map(([label,scope,native,other=1,paired])=>{
    const backend=scope==='Static'?'KLUStaticPivot':scope;
    const context=paired?(label==='Fixed V'?'Fixed voltage':'Q limits')+' · '+backend:
      time?label:label+' · '+scope;
    const col=(val,kind)=>`<span class="column ${kind}" style="--height:${position(val)}"><span>${display(val)}</span></span>`;
    const delta=Math.abs(other-native);
    const diff=delta<1?Math.round(delta*1000)+' ms':Number(delta.toFixed(3))+' s';
    const lead=paired?'native-grid is '+paired.toFixed(2)+'× faster over 16 paired rounds.':
      time?(native<other?'native-grid':opponent)+' finishes '+diff+' sooner.':
      'native-'+id+' uses '+Math.round(100/native)+'% of the time taken by '+opponent+'.';
    return `<button type="button" class="pair" data-finding="${context}  /  ${lead}" aria-label="${context}. native-${id} ${display(native)}${time?' s':''}, ${opponent} ${display(other)}${time?' s':''}. ${lead}" aria-pressed="false">
        ${col(native,'own')}${col(other,'peer')}
        <span class="category">${label}<small>${scope}</small></span>
      </button>`;
  }).join('');
  return `<figure class="chart ${time?'seconds':''}" style="--count:${groups.length}">
    <h3>${title}</h3>
    <p>${subtitle}</p>
    <div class="legend"><span>native-${id}</span><span>${opponent}</span></div>
    <div class="plot">${axis}${bars}</div>
    <figcaption><div>${caption}</div><output></output></figcaption>
  </figure>`;
}
function benchmark(id) {
  select('bench', id);
  const {measure,charts,notes}=reports[id];
  $('#results').innerHTML=`
    <div class="folio"><span>${measure}</span><i></i><span>${id==='grid'?'Lower':'Higher'} is faster</span></div>
    <div class="plots">${charts.map(spec=>chart(spec,id)).join('')}</div>`;
  $('#notes').innerHTML=notes.map(([h,p])=>`<div><h4>${h}</h4><p>${p}</p></div>`).join('');
  document.querySelectorAll('.chart').forEach(figure=>{
    let pin;
    function inspect(pair){
      figure.querySelectorAll('.pair').forEach(item=>{
        item.classList.toggle('reading',item===pair);
        item.setAttribute('aria-pressed',String(item===pin));
      });
      figure.querySelector('output').textContent=pair?.dataset.finding||'';
    }
    for(const pair of figure.querySelectorAll('.pair')){
      pair.onpointermove=event=>{if(event.pointerType==='mouse' && !pair.classList.contains('reading'))inspect(pair)};
      pair.onpointerleave=()=>inspect(pin);
      pair.onfocus=()=>inspect(pair);
      pair.onblur=()=>inspect(pin);
      pair.onclick=()=>{pin=pair===pin?null:pair;inspect(pin)};
      pair.onkeydown=event=>{if(event.key==='Escape'){pin=null;inspect()}};
    }
  });
}
let reset;
function copyStatus(text='Copy') {
  clearTimeout(reset);
  $('#copy-code span').textContent=text;
  $('#copy-code use').setAttribute('href',text==='Copied'?'#check':'#copy');
  if(text!=='Copy') reset=setTimeout(()=>copyStatus(),2100);
}
function example(id) {
  select('example',id);
  copyStatus();
  const {name,code,note}=samples[id];
  $('#filename').textContent=name;
  $('#note').textContent=note;
  $('#source').innerHTML=code.replace(/#.*|\b(import|from|as|with)\b|\b([\w]+)(?=\()|\b\d+(?:\.\d*|e-\d+)?/g,
    (match,keyword,fn)=>`<span class="${keyword?'kw':fn?'fn':match.startsWith('#')?'comment':'num'}">${match}</span>`);
}
$('#copy-code').addEventListener('click',async ()=>{
  const code=$('#source');
  try {
    await navigator.clipboard.writeText(code.textContent);
    copyStatus('Copied');
  } catch {
    const range=document.createRange();
    range.selectNodeContents(code);
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    if(document.execCommand('copy')) {
      selection.removeAllRanges();
      copyStatus('Copied');
    } else copyStatus('Select & copy');
  }
});
document.querySelectorAll('[data-bench]').forEach(el=>el.addEventListener('click',()=>benchmark(el.dataset.bench)));
document.querySelectorAll('[data-example]').forEach(el=>el.addEventListener('click',()=>example(el.dataset.example)));
const menu=$('.menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  $('#nav').classList.toggle('open',open);
}
menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('#nav').classList.contains('open')){setMenu(false);menu.focus()}
});
benchmark('lu');
example('lu');
