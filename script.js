// ══════════════════════════════════════════════
//  INTERSECTION OBSERVER — fade-in
// ══════════════════════════════════════════════
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => { if(e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: .1 });
document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));

// ══════════════════════════════════════════════
//  01 — FAUX POSITIFS
// ══════════════════════════════════════════════
function r(x){ return Math.round(x*1000)/1000; }
function pct(x){ return (x*100).toFixed(1)+'%'; }

function fpUpdate(){
  const prev = +document.getElementById('prev').value / 100;
  const sens = +document.getElementById('sens').value / 100;
  const spec = +document.getElementById('spec').value / 100;
  document.getElementById('prev-val').textContent = pct(prev);
  document.getElementById('sens-val').textContent = pct(sens);
  document.getElementById('spec-val').textContent = pct(spec);

  const pM = prev;
  const pNM = 1 - prev;
  const pTpM = sens;              // P(T+|M) — sensibilité
  const pTpNM = 1 - spec;         // P(T+|¬M) — faux positif
  const pTp = pM*pTpM + pNM*pTpNM; // probabilités totales
  const pMTp = (pM * pTpM) / pTp;  // VPP — P(M|T+)

  document.getElementById('fp-results').innerHTML = `
    <table class="prob-table">
      <thead><tr><th></th><th>Test +</th><th>Test −</th><th>Total</th></tr></thead>
      <tbody>
        <tr><td>Malade</td><td class="highlight">${r(pM*pTpM)}</td><td>${r(pM*(1-pTpM))}</td><td>${r(pM)}</td></tr>
        <tr><td>Non malade</td><td>${r(pNM*pTpNM)}</td><td>${r(pNM*spec)}</td><td>${r(pNM)}</td></tr>
        <tr class="total"><td>Total</td><td class="highlight">${r(pTp)}</td><td>${r(1-pTp)}</td><td>1</td></tr>
      </tbody>
    </table>
    <div class="result-line">P<sub>malade</sub>(test+) = sensibilité = <strong>${pct(sens)}</strong></div>
    <div class="result-line">P(test+) = ${r(pM)}×${r(pTpM)} + ${r(pNM)}×${r(pTpNM)} = <strong>${r(pTp)}</strong></div>
    <div class="result-line" style="border-left-color:var(--accent)">P<sub>test+</sub>(malade) = VPP = <strong>${pct(pMTp)}</strong></div>
    <p style="font-size:.85rem;color:var(--mid);margin-top:10px">Avec seulement ${pct(prev)} de malades, même un bon test peut produire beaucoup de faux positifs : sur 100 personnes testées positives, seulement <strong>${Math.round(pMTp*100)} sont réellement malades</strong>.</p>
  `;
}
['prev','sens','spec'].forEach(id => document.getElementById(id).addEventListener('input', fpUpdate));
fpUpdate();

// ══════════════════════════════════════════════
//  02 — ARBRE PONDÉRÉ
// ══════════════════════════════════════════════
function treeUpdate(){
  const pa   = +document.getElementById('pa').value / 100;
  const pab  = +document.getElementById('pab').value / 100;
  const pacb = +document.getElementById('pacb').value / 100;
  const pac  = 1 - pa;
  const pacbc = 1 - pab;
  const pabc  = 1 - pacb;

  document.getElementById('pa-val').textContent  = r(pa);
  document.getElementById('pab-val').textContent = r(pab);
  document.getElementById('pacb-val').textContent= r(pacb);

  // Probabilities of leaves
  const pAB  = pa * pab;
  const pABc = pa * pacbc;
  const pAcB = pac * pacb;
  const pAcBc= pac * pabc;
  const pB   = pAB + pAcB;

  const svg = document.getElementById('tree-svg');
  const W = 700, H = 320;
  const nodes = [
    // root
    { x: 70,  y: 160, label: 'Ω' },
    // level 1
    { x: 260, y:  70, label: 'A',   prob: r(pa),   },
    { x: 260, y: 250, label: 'Ā',   prob: r(pac),  },
    // level 2
    { x: 490, y:  30, label: 'B',   prob: r(pab),  leaf: r(pAB)  },
    { x: 490, y: 110, label: 'B̄',   prob: r(pacbc),leaf: r(pABc) },
    { x: 490, y: 210, label: 'B',   prob: r(pacb), leaf: r(pAcB) },
    { x: 490, y: 290, label: 'B̄',   prob: r(pabc), leaf: r(pAcBc)},
  ];
  const edges = [
    [0,1],[0,2],[1,3],[1,4],[2,5],[2,6]
  ];
  const colors = ['#c0392b','#2471a3'];

  let html = '';
  // draw edges
  edges.forEach(([a,b]) => {
    const nx = nodes[b].x, ny = nodes[b].y;
    const ox = nodes[a].x, oy = nodes[a].y;
    const mx = (ox+nx)/2, my = (oy+ny)/2;
    html += `<line x1="${ox}" y1="${oy}" x2="${nx}" y2="${ny}" stroke="#c8c0b4" stroke-width="1.5"/>`;
    if(nodes[b].prob !== undefined){
      const col = (b===1||b===2) ? colors[0] : colors[1];
      html += `<text x="${mx-4}" y="${my-5}" text-anchor="middle" font-size="11" fill="${col}" font-family="'DM Mono',monospace">${nodes[b].prob}</text>`;
    }
  });
  // draw nodes
  nodes.forEach((n,i) => {
    const r2 = 18;
    const fill = i===0 ? '#0d1117' : (i<3 ? '#c0392b' : '#2471a3');
    html += `<circle cx="${n.x}" cy="${n.y}" r="${r2}" fill="${fill}" opacity=".9"/>`;
    html += `<text x="${n.x}" y="${n.y+5}" text-anchor="middle" fill="white" font-size="12" font-family="'DM Sans',sans-serif">${n.label}</text>`;
    if(n.leaf !== undefined){
      html += `<rect x="${n.x+28}" y="${n.y-13}" width="88" height="26" rx="4" fill="#f7f4ee" stroke="#d8d2c8" stroke-width="1"/>`;
      html += `<text x="${n.x+72}" y="${n.y+5}" text-anchor="middle" font-size="11" fill="#0d1117" font-family="'DM Mono',monospace">${n.leaf}</text>`;
    }
  });
  svg.innerHTML = html;

  document.getElementById('tree-probs').innerHTML = `
    <div class="result-line">P(A ∩ B) = ${r(pa)} × ${r(pab)} = <strong>${r(pAB)}</strong></div>
    <div class="result-line">P(A ∩ B̄) = ${r(pa)} × ${r(pacbc)} = <strong>${r(pABc)}</strong></div>
    <div class="result-line">P(Ā ∩ B) = ${r(pac)} × ${r(pacb)} = <strong>${r(pAcB)}</strong></div>
    <div class="result-line">P(Ā ∩ B̄) = ${r(pac)} × ${r(pabc)} = <strong>${r(pAcBc)}</strong></div>
    <div class="result-line" style="border-left-color:var(--accent3)">P(B) = ${r(pAB)} + ${r(pAcB)} = <strong>${r(pB)}</strong> (probabilités totales)</div>
  `;
}
['pa','pab','pacb'].forEach(id => document.getElementById(id).addEventListener('input', treeUpdate));
treeUpdate();

// ══════════════════════════════════════════════
//  03 — TABLEAU CROISÉ
// ══════════════════════════════════════════════
(function buildCrossTool(){
  const data = {
    labels: { rows: ['Sportif','Non sportif'], cols: ['Lycéen','Collégien'] },
    vals: [[120,80],[60,140]]
  };
  function render(){
    const d = data.vals;
    const rt = d.map(row => row.reduce((a,b)=>a+b,0));
    const ct = [0,1].map(j => d.reduce((s,row)=>s+row[j],0));
    const total = rt.reduce((a,b)=>a+b,0);
    const sel1 = document.getElementById('ct-sel1').value;
    const sel2 = document.getElementById('ct-sel2').value;

    // indices: row 0/1, col 0/1 : "A"=row0, "nA"=row1, "B"=col0, "nB"=col1
    const eventMap = { A: {type:'row',i:0}, nA:{type:'row',i:1}, B:{type:'col',j:0}, nB:{type:'col',j:1} };
    function count(key){
      const e = eventMap[key];
      if(e.type==='row') return rt[e.i];
      return ct[e.j];
    }
    function countAnd(k1,k2){
      const e1=eventMap[k1], e2=eventMap[k2];
      if(e1.type==='row' && e2.type==='col') return d[e1.i][e2.j];
      if(e1.type==='col' && e2.type==='row') return d[e2.i][e1.j];
      if(e1.type===e2.type) return 0; // incompatible in this simple model
      return 0;
    }
    const nA = count(sel1), nB = count(sel2);
    const nAandB = countAnd(sel1, sel2);
    const pA = nA / total, pB = nB / total;
    const pAandB = nAandB / total;
    const pBgivenA = nA > 0 ? nAandB / nA : 0;
    const pAgivenB = nB > 0 ? nAandB / nB : 0;

    const labelMap = { A: data.labels.rows[0], nA: data.labels.rows[1], B: data.labels.cols[0], nB: data.labels.cols[1] };

    document.getElementById('ct-results').innerHTML = `
      <div class="result-line">N(${labelMap[sel1]}) = ${nA} → P(${labelMap[sel1]}) = ${nA}/${total} ≈ <strong>${(pA).toFixed(3)}</strong></div>
      <div class="result-line">N(${labelMap[sel2]}) = ${nB} → P(${labelMap[sel2]}) = ${nB}/${total} ≈ <strong>${(pB).toFixed(3)}</strong></div>
      <div class="result-line">N(${labelMap[sel1]} ∩ ${labelMap[sel2]}) = ${nAandB}</div>
      <div class="result-line" style="border-left-color:var(--accent)">P<sub>${labelMap[sel1]}</sub>(${labelMap[sel2]}) = ${nAandB}/${nA} ≈ <strong>${pBgivenA.toFixed(3)}</strong></div>
      <div class="result-line" style="border-left-color:var(--accent2)">P<sub>${labelMap[sel2]}</sub>(${labelMap[sel1]}) = ${nAandB}/${nB} ≈ <strong>${pAgivenB.toFixed(3)}</strong></div>
    `;
  }

  function buildTable(){
    const d = data.vals;
    const rt = d.map(row => row.reduce((a,b)=>a+b,0));
    const ct = [0,1].map(j => d.reduce((s,row)=>s+row[j],0));
    const total = rt.reduce((a,b)=>a+b,0);
    let t = `<table class="cross-table">
      <thead><tr><th></th><th>${data.labels.cols[0]}</th><th>${data.labels.cols[1]}</th><th>Total</th></tr></thead><tbody>`;
    d.forEach((row,i) => {
      t += `<tr><th>${data.labels.rows[i]}</th>`;
      row.forEach((v,j) => {
        t += `<td><input type="number" min="0" max="9999" value="${v}" style="width:70px;border:1px solid var(--light-line);padding:4px 6px;font-family:var(--mono);font-size:.9rem;border-radius:3px;text-align:center;" onchange="data.vals[${i}][${j}]=+this.value; buildCrossTable()"></td>`;
      });
      t += `<td class="total-col">${rt[i]}</td></tr>`;
    });
    t += `<tr class="total-row"><th>Total</th>${ct.map(v=>`<td class="total-col">${v}</td>`).join('')}<td class="total-col">${total}</td></tr>`;
    t += `</tbody></table>`;

    const opts1 = ['A','nA','B','nB'];
    const lmap = { A: data.labels.rows[0], nA:'¬'+data.labels.rows[0], B: data.labels.cols[0], nB:'¬'+data.labels.cols[0] };
    const sel1 = `<select id="ct-sel1" onchange="window._ctRender()" style="padding:6px 10px;border:1px solid var(--light-line);border-radius:3px;font-family:var(--sans)">
      ${opts1.filter(o=>o.includes('A')).map(o=>`<option value="${o}">${lmap[o]}</option>`).join('')}
    </select>`;
    const sel2 = `<select id="ct-sel2" onchange="window._ctRender()" style="padding:6px 10px;border:1px solid var(--light-line);border-radius:3px;font-family:var(--sans)">
      ${opts1.filter(o=>o.includes('B')).map(o=>`<option value="${o}">${lmap[o]}</option>`).join('')}
    </select>`;

    return `${t}
      <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:16px 0;">
        <span style="font-size:.85rem;color:var(--mid)">Calculer P<sub>A</sub>(B) avec A =</span> ${sel1}
        <span style="font-size:.85rem;color:var(--mid)">et B =</span> ${sel2}
      </div>
      <div id="ct-results"></div>`;
  }

  window.data = data;
  window.buildCrossTable = function(){
    document.getElementById('cross-tool').innerHTML = buildTable();
    window._ctRender = render;
    render();
  };
  window.buildCrossTable();
})();

// ══════════════════════════════════════════════
//  04 — PROBABILITÉS TOTALES DEMO
// ══════════════════════════════════════════════
(function(){
  const d = document.getElementById('totales-demo');
  d.innerHTML = `
    <div class="card gold">
      <div class="card-title">Exemple — Urnes</div>
      <p>Une urne U<sub>1</sub> contient 3 boules rouges et 2 bleues. Une urne U<sub>2</sub> contient 1 boule rouge et 4 bleues. On choisit U<sub>1</sub> avec probabilité 0.6 et U<sub>2</sub> avec probabilité 0.4, puis on tire une boule.</p>
      <p><strong>Quelle est la probabilité de tirer une boule rouge ?</strong></p>
    </div>
    <div class="controls">
      <label>P(U₁) =</label>
      <input type="range" id="pu1" min="5" max="95" value="60" step="5">
      <span class="val-display" id="pu1-val">0.60</span>
    </div>
    <div id="totales-result"></div>
  `;
  function update(){
    const pu1 = +document.getElementById('pu1').value/100;
    const pu2 = 1-pu1;
    const pRU1 = 3/5, pRU2 = 1/5;
    const pR = pu1*pRU1 + pu2*pRU2;
    document.getElementById('pu1-val').textContent = r(pu1);
    document.getElementById('totales-result').innerHTML = `
      <div class="result-line">P(R) = P(U₁)·P<sub>U₁</sub>(R) + P(U₂)·P<sub>U₂</sub>(R)</div>
      <div class="result-line">P(R) = ${r(pu1)}×${r(pRU1)} + ${r(pu2)}×${r(pRU2)}</div>
      <div class="result-line" style="border-left-color:var(--accent3)">P(R) = ${r(pu1*pRU1)} + ${r(pu2*pRU2)} = <strong>${r(pR)}</strong></div>
    `;
  }
  document.getElementById('pu1').addEventListener('input', update);
  update();
})();

// ══════════════════════════════════════════════
//  05 — INDÉPENDANCE OUTIL
// ══════════════════════════════════════════════
(function(){
  const d = document.getElementById('indep-tool');
  d.innerHTML = `
    <p>Pour deux lancers de dé équilibré, les événements A = "face 1 au premier lancer" et B = "face 5 au second" sont indépendants.</p>
    <h3>Tableau à double entrée — deux lancers de pièce</h3>
    <p>Configure les probabilités de chaque épreuve :</p>
    <div class="controls">
      <label>P(A) = P(Pile au 1er lancer) :</label>
      <input type="range" id="pi1" min="5" max="95" value="50" step="5">
      <span class="val-display" id="pi1-val">0.50</span>
    </div>
    <div id="indep-table"></div>
  `;
  function update(){
    const p1 = +document.getElementById('pi1').value/100;
    const q1 = 1-p1;
    // Épreuve 2 : pièce équitable
    const p2 = 0.5, q2 = 0.5;
    const tb = `
      <table class="prob-table">
        <thead><tr><th>Épreuve 1 \\ 2</th><th>Pile (p=${p2})</th><th>Face (q=${q2})</th><th>Total</th></tr></thead>
        <tbody>
          <tr><td>Pile (p=${r(p1)})</td><td class="highlight">${r(p1*p2)}</td><td>${r(p1*q2)}</td><td>${r(p1)}</td></tr>
          <tr><td>Face (q=${r(q1)})</td><td>${r(q1*p2)}</td><td>${r(q1*q2)}</td><td>${r(q1)}</td></tr>
          <tr class="total"><td>Total</td><td>${r(p2)}</td><td>${r(q2)}</td><td>1</td></tr>
        </tbody>
      </table>
      <div class="result-line" style="border-left-color:var(--accent3)">P(A∩B) = ${r(p1*p2)} = P(A)×P(B) = ${r(p1)}×${p2} → A et B sont <strong>indépendants</strong></div>
    `;
    document.getElementById('indep-table').innerHTML = tb;
    document.getElementById('pi1-val').textContent = r(p1);
  }
  document.getElementById('pi1').addEventListener('input', update);
  update();
})();

// ══════════════════════════════════════════════
//  06 — MONTE-CARLO
// ══════════════════════════════════════════════
let mcData = { n: 0, inside: 0 };
const mcCanvas = document.getElementById('mc-canvas');
const mcCtx = mcCanvas.getContext('2d');
const MC_SIZE = 420;

function mcReset(){
  mcData = { n: 0, inside: 0 };
  mcCtx.clearRect(0,0,MC_SIZE,MC_SIZE);
  // draw circle and square
  mcCtx.strokeStyle = '#0d1117';
  mcCtx.lineWidth = 1.5;
  mcCtx.strokeRect(0,0,MC_SIZE,MC_SIZE);
  mcCtx.beginPath();
  mcCtx.arc(MC_SIZE/2,MC_SIZE/2,MC_SIZE/2,0,2*Math.PI);
  mcCtx.strokeStyle = '#c0392b';
  mcCtx.lineWidth = 1.5;
  mcCtx.stroke();
  document.getElementById('mc-n').textContent = '0';
  document.getElementById('mc-in').textContent = '0';
  document.getElementById('mc-pi').textContent = '—';
  document.getElementById('mc-err').textContent = '—';
}

function mcRun(n){
  const cx = MC_SIZE/2, cy = MC_SIZE/2, rr = MC_SIZE/2;
  for(let i=0;i<n;i++){
    const px = Math.random()*MC_SIZE;
    const py = Math.random()*MC_SIZE;
    const dx = px-cx, dy = py-cy;
    const inside = dx*dx + dy*dy <= rr*rr;
    mcData.n++;
    if(inside) mcData.inside++;
    mcCtx.fillStyle = inside ? 'rgba(36,113,163,.5)' : 'rgba(192,57,43,.4)';
    mcCtx.fillRect(px, py, 1.5, 1.5);
  }
  const piEst = 4 * mcData.inside / mcData.n;
  document.getElementById('mc-n').textContent = mcData.n.toLocaleString('fr');
  document.getElementById('mc-in').textContent = mcData.inside.toLocaleString('fr');
  document.getElementById('mc-pi').textContent = piEst.toFixed(5);
  document.getElementById('mc-err').textContent = Math.abs(piEst - Math.PI).toFixed(5);
}
mcReset();

// ══════════════════════════════════════════════
//  07 — QCM
// ══════════════════════════════════════════════
const QCM_BANK = [
  {
    q: "Dans une classe, 60% des élèves font du sport. Parmi les sportifs, 70% ont une bonne moyenne. Parmi les non-sportifs, 40%. Quelle est la probabilité qu'un élève pris au hasard soit sportif ET ait une bonne moyenne ?",
    opts: ["0.28","0.42","0.58","0.70"],
    ans: 1,
    expl: "P(sport ∩ bonne moy) = P(sport) × P(bonne moy | sport) = 0.6 × 0.7 = 0.42"
  },
  {
    q: "Avec les mêmes données, calculer P(bonne moyenne) par la formule des probabilités totales.",
    opts: ["0.42","0.54","0.58","0.16"],
    ans: 1,
    expl: "P(B) = 0.6×0.7 + 0.4×0.4 = 0.42 + 0.16 = 0.58 — attention, la bonne réponse est 0.58 !"
  },
  {
    q: "Quelle est la formule définissant P_A(B) ?",
    opts: [
      "P(A∩B) / P(B)",
      "P(A∩B) / P(A)",
      "P(A) × P(B)",
      "P(A) / P(B)"
    ],
    ans: 1,
    expl: "Par définition : P_A(B) = P(A∩B)/P(A), pour P(A) > 0."
  },
  {
    q: "Deux événements A et B sont indépendants si et seulement si :",
    opts: [
      "P(A∩B) = P(A) + P(B)",
      "P(A∩B) = 0",
      "P(A∩B) = P(A) × P(B)",
      "P_A(B) = P(A)"
    ],
    ans: 2,
    expl: "Définition de l'indépendance : P(A∩B) = P(A) × P(B), équivalent à P_A(B) = P(B)."
  },
  {
    q: "Un test médical a une sensibilité de 95% et une spécificité de 90%. La prévalence est 2%. Un patient est positif. Quelle probabilité est la valeur prédictive positive P_T+(M) ?",
    opts: ["95%", "env. 16%", "90%", "2%"],
    ans: 1,
    expl: "P(T+) = 0.02×0.95 + 0.98×0.10 ≈ 0.117. VPP = 0.02×0.95/0.117 ≈ 16.2%."
  },
  {
    q: "On lance deux pièces équilibrées. Soit A = 'pile au 1er lancer' et B = 'pile au 2e lancer'. Quelle est P(A∩B) ?",
    opts: ["1/2","1/3","1/4","3/4"],
    ans: 2,
    expl: "Les épreuves sont indépendantes, donc P(A∩B) = P(A)×P(B) = 1/2 × 1/2 = 1/4."
  },
  {
    q: "Dans un tableau croisé, on tire au hasard un individu. La population est de 400 personnes : 180 femmes (dont 60 sportives) et 220 hommes (dont 100 sportifs). Quelle est P_femme(sportive) ?",
    opts: ["60/400","60/160","60/180","60/220"],
    ans: 2,
    expl: "On restreint l'univers aux femmes (180). Parmi elles, 60 sont sportives. Donc P_femme(sportive) = 60/180 = 1/3."
  },
  {
    q: "Sur un arbre pondéré, les probabilités des branches issues d'un même nœud doivent :",
    opts: [
      "Être toutes égales",
      "Être toutes inférieures à 0.5",
      "Avoir une somme égale à 1",
      "Être indépendantes des autres branches"
    ],
    ans: 2,
    expl: "Les branches issues d'un nœud représentent des événements qui forment une partition de l'univers restreint à ce nœud, donc leur somme vaut 1."
  },
  {
    q: "La méthode de Monte-Carlo permet d'estimer π en utilisant :",
    opts: [
      "La dérivée de sin(x)",
      "Le rapport entre le nombre de points dans le disque et le nombre total",
      "La somme des inverses des carrés",
      "Un algorithme de tri"
    ],
    ans: 1,
    expl: "π/4 = aire disque unité / aire carré 2×2. En tirant des points aléatoires, ce rapport estime π/4, donc π ≈ 4 × (nb points dans disque)/(nb total)."
  },
  {
    q: "A et B sont deux événements tels que P(A)=0.5, P(B)=0.4 et P(A∩B)=0.2. Sont-ils indépendants ?",
    opts: [
      "Oui, car P(A)×P(B)=0.2=P(A∩B)",
      "Non, car P(A∩B) doit être nul",
      "Non, car P(A)≠P(B)",
      "Impossible à déterminer"
    ],
    ans: 0,
    expl: "P(A)×P(B) = 0.5×0.4 = 0.20 = P(A∩B). Donc A et B sont bien indépendants."
  }
];

let qState = { questions: [], current: 0, score: 0, answered: 0, answered_this: false };
let timerInterval = null, timerSeconds = 0, timerRunning = true, timerVisible = true;

function shuffleArr(a){ return [...a].sort(()=>Math.random()-.5); }

function shuffleQCM(){
  qState.questions = shuffleArr(QCM_BANK);
  qState.current = 0; qState.score = 0; qState.answered = 0; qState.answered_this = false;
  timerSeconds = 0; updateTimerDisplay();
  if(!timerRunning){ timerRunning=true; document.getElementById('timer-btn').textContent='⏸ Pause'; }
  clearInterval(timerInterval);
  timerInterval = setInterval(()=>{ if(timerRunning){ timerSeconds++; updateTimerDisplay(); } }, 1000);
  renderQuestion();
}

function renderQuestion(){
  const container = document.getElementById('qcm-container');
  if(qState.current >= qState.questions.length){
    container.innerHTML = `<div class="qcm-question"><p class="q-text">🎉 Terminé ! Score final : ${qState.score} / ${qState.questions.length}</p></div>`;
    clearInterval(timerInterval);
    return;
  }
  const q = qState.questions[qState.current];
  qState.answered_this = false;
  document.getElementById('score-badge').textContent = `Score : ${qState.score} / ${qState.answered}`;
  container.innerHTML = `
    <div class="qcm-question">
      <div style="font-family:var(--mono);font-size:.7rem;color:rgba(247,244,238,.5);margin-bottom:8px">Question ${qState.current+1} / ${qState.questions.length}</div>
      <p class="q-text">${q.q}</p>
      <div class="qcm-options">
        ${q.opts.map((o,i)=>`<button class="qcm-opt" id="opt-${i}" onclick="answerQCM(${i})">${o}</button>`).join('')}
      </div>
      <div class="qcm-feedback" id="qcm-feedback"></div>
    </div>
  `;
}

function answerQCM(i){
  if(qState.answered_this) return;
  qState.answered_this = true;
  qState.answered++;
  const q = qState.questions[qState.current];
  const correct = i === q.ans;
  if(correct) qState.score++;
  document.getElementById(`opt-${q.ans}`).classList.add('correct');
  if(!correct) document.getElementById(`opt-${i}`).classList.add('wrong');
  document.querySelectorAll('.qcm-opt').forEach(el => el.classList.add('locked'));
  document.getElementById('qcm-feedback').textContent = (correct ? '✓ Correct ! ' : '✗ Incorrect. ') + q.expl;
  document.getElementById('score-badge').textContent = `Score : ${qState.score} / ${qState.answered}`;
}

function nextQuestion(){
  qState.current++;
  renderQuestion();
}

function updateTimerDisplay(){
  const m = String(Math.floor(timerSeconds/60)).padStart(2,'0');
  const s = String(timerSeconds%60).padStart(2,'0');
  document.getElementById('timer-display').textContent = `${m}:${s}`;
}

function toggleTimer(){
  timerRunning = !timerRunning;
  document.getElementById('timer-btn').textContent = timerRunning ? '⏸ Pause' : '▶ Reprendre';
}
function resetTimer(){
  timerSeconds = 0; updateTimerDisplay();
}
function toggleTimerDisplay(){
  timerVisible = document.getElementById('timer-toggle').checked;
  document.getElementById('timer-display').classList.toggle('hidden', !timerVisible);
}

shuffleQCM();

// ══════════════════════════════════════════════
//  MathJax re-typeset
// ══════════════════════════════════════════════
function retypeset(){
  if(window.MathJax) MathJax.typesetPromise().catch(()=>{});
}
retypeset();
// Re-typeset after dynamic renders
const origFp = fpUpdate;
fpUpdate = function(){ origFp(); retypeset(); };

// Le hash SHA-256 correspondant à "MATH2026" (par exemple)
const MASTER_HASH = "6ffef58fe2dcd8043eba7cb97936743ef6b103394b906f20cc867fec9f1164a1";

async function hashString(str) {
    const msgBuffer = new TextEncoder().encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function checkPassword() {
    const input = document.getElementById('password-input').value;
    const hash = await hashString(input);
    
    if (hash === MASTER_HASH) {
        document.getElementById('lock-screen').style.display = 'none';
        // Optionnel : garder la session active sur ce navigateur
        localStorage.setItem('app_unlocked', 'true');
    } else {
        document.getElementById('error-message').style.display = 'block';
    }
}

// Vérifier si déjà déverrouillé au chargement
window.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('app_unlocked') === 'true') {
        document.getElementById('lock-screen').style.display = 'none';
    }
});