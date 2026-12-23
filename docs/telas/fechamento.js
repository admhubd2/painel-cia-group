// Lógica da tela Resultado (fechamento): recebe os números da planilha (window.CIA_DADOS) e devolve os valores do modelo telas/fechamento.html.
window.TELAS = window.TELAS || {};
window.TELAS.fechamento = class Component extends DCLogic {
constructor(props) { super(props); this.state = Object.assign({}, props && props.estado); }
dados() { return window.CIA_DADOS; }
renderVals() {
const D = this.dados(), S = this.state, v = S.v, t = S.t, N = D.mes.length, ML = D.ml, F = D.fech;
const PL = window.CIA_PERIODOS(D.mi), PER = PL.PER, LBL = PL.LBL;
const rg = t === 'P' ? [S.a, S.b] : PER[t][S.k];
const a = rg[0], b = rg[1], len = b - a + 1, multi = len > 1, pa = a - len, temAnt = pa >= 0;
const X = (i, id) => D.mes[i][id];
const resF = (id, i0, i1) => { let s = 0; for (let i = i0; i <= i1; i++) s += X(i, id)[2]; return s; };
const n = (q) => Math.abs(Math.round(q)).toLocaleString('pt-BR');
const f = (q) => (Math.round(q) < 0 ? '−' : '') + 'R$ ' + n(q);
const sg = (q) => (Math.round(q) > 0 ? '+' : Math.round(q) < 0 ? '−' : '') + n(q);
const mil = (q) => (q > 0 ? '+' : q < 0 ? '−' : '') + (Math.abs(q) / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const cor = (q) => (Math.round(q) < 0 ? '#9B3B2E' : Math.round(q) > 0 ? '#2F6B4F' : '#050006');
const pc = (q, w) => (w ? (q / w * 100).toFixed(1).replace('.', ',') : '0,0') + '%';
const nomes = { G: 'Visão agrupada', AC: 'Caxangá', LR: 'Espinheiro', CF: 'Casa Forte', BX: 'Ciabox' };
const box = v === 'BX', grupo = v === 'G', nada = () => {};
const item = (id) => ({ label: nomes[id], res: mil(resF(id, a, b)), on: v === id, bg: v === id ? '#FFFFFF' : 'transparent', fg: v === id ? '#050006' : '#FFFFFF', pick: () => this.setState({ v: id, cp: null }) });
const troca = (nt) => () => { if (nt === 'P') { this.setState({ t: 'P', a: a, b: b, cp: null }); } else { this.setState({ t: nt, k: PER[nt].findIndex((q) => b >= q[0] && b <= q[1]), cp: null }); } };
const tipos = [['M', 'Mês'], ['T', 'Trimestre'], ['S', 'Semestre'], ['A', 'Ano'], ['P', 'De… até…']].map((q) => ({ label: q[1], on: q[0] === t, bg: q[0] === t ? '#050006' : 'transparent', fg: q[0] === t ? '#FFFFFF' : '#050006', pick: troca(q[0]) }));
const seta = (rot, label, okMenos, fnMenos, okMais, fnMais) => ({ rot: rot, label: label, menos: okMenos ? fnMenos : nada, mais: okMais ? fnMais : nada, cMenos: okMenos ? '#050006' : '#C9C5BC', cMais: okMais ? '#050006' : '#C9C5BC', dMenos: !okMenos, dMais: !okMais });
const setas = t === 'P' ? [
seta('De', ML[a], a > 0, () => this.setState({ a: a - 1, cp: null }), a < b, () => this.setState({ a: a + 1, cp: null })),
seta('Até', ML[b], b > a, () => this.setState({ b: b - 1, cp: null }), b < N - 1, () => this.setState({ b: b + 1, cp: null }))
] : [seta({ M: 'Mês', T: 'Trimestre', S: 'Semestre', A: 'Ano' }[t], t === 'M' ? ML[a] : LBL[t][S.k], S.k > 0, () => this.setState({ k: S.k - 1, cp: null }), S.k < PER[t].length - 1, () => this.setState({ k: S.k + 1, cp: null }))];
const periodo = multi ? ML[a] + ' a ' + ML[b] : ML[a];
const MN = { Jan: 'janeiro', Fev: 'fevereiro', Mar: 'março', Abr: 'abril', Mai: 'maio', Jun: 'junho', Jul: 'julho', Ago: 'agosto', Set: 'setembro', Out: 'outubro', Nov: 'novembro', Dez: 'dezembro' };
const longo = (i) => MN[ML[i].slice(0, 3)] + (ML[i].slice(4) !== ML[b].slice(4) ? ' de 20' + ML[i].slice(4) : '');
const antTxt = multi ? 'o período anterior (' + (temAnt ? ML[pa] + ' a ' + ML[a - 1] : '') + ')' : (temAnt ? longo(a - 1) : '');
const UN = grupo ? ['AC', 'LR', 'CF'] : [v];
const temMes = (i) => !!F[String(i)] && UN.every((u) => !!F[String(i)][u]);
const faltam = (i0, i1) => { const r = []; for (let i = Math.max(0, i0); i <= i1; i++) if (!temMes(i)) r.push(ML[i]); return r; };
const disp = []; for (let i = 0; i < N; i++) if (temMes(i)) disp.push(i);
const faixa = (L) => { const out = []; let ini = null, ant = null; L.concat([null]).forEach((i) => { if (ini === null) { ini = i; ant = i; return; } if (i !== null && i === ant + 1) { ant = i; return; } out.push(ini === ant ? ML[ini] : ML[ini] + ' a ' + ML[ant]); ini = i; ant = i; }); return out.join(', '); };
const KS = ['ent', 'sai', 'inv_e', 'inv_s', 'fin_e', 'fin_s'];
const agrega = (i0, i1) => {
if (i0 < 0 || faltam(i0, i1).length) return null;
const B = {}; KS.forEach((k) => { B[k] = {}; });
for (let i = i0; i <= i1; i++) UN.forEach((u) => { const x = F[String(i)][u]; KS.forEach((k) => { x[k].forEach((l) => { const sai = k === 'sai', key = k === 'ent' ? l[1] : l[0], val = sai ? l[3] : l[2]; const o = B[k][key] || (B[k][key] = { cod: l[0], nome: l[1], grupo: sai ? l[2] : '', val: 0, por: {} }); o.val += val; o.por[u] = (o.por[u] || 0) + val; }); }); });
const o = {}; KS.forEach((k) => { o[k] = Object.keys(B[k]).map((c) => B[k][c]); });
const sm = (k) => o[k].reduce((s, q) => s + q.val, 0);
o.E = sm('ent'); o.Sa = sm('sai'); o.ie = sm('inv_e'); o.is = sm('inv_s'); o.fe = sm('fin_e'); o.fs = sm('fin_s');
o.op = o.E - o.Sa; o.inv = o.ie - o.is; o.fin = o.fe - o.fs; o.res = o.op + o.inv + o.fin;
o.grp = {}; o.sai.forEach((q) => { o.grp[q.grupo] = (o.grp[q.grupo] || 0) + q.val; });
return o;
};
const GORD = ['Pessoas', 'Terceirizados', 'Despesas fixas', 'Manutenção e reparo', 'Impostos e taxas', 'Despesas financeiras', 'Devoluções e estornos', 'Propaganda e marketing', 'Serviço tomado'];
const grupos = (o) => GORD.concat(Object.keys(o.grp).filter((k) => GORD.indexOf(k) < 0));
const P = agrega(a, b), A = temAnt ? agrega(pa, a - 1) : null, tem = !!P, comp = !!A;
const semComp = multi ? 'Sem demonstrativo do período anterior para comparar' : (temAnt ? 'Sem demonstrativo de ' + longo(a - 1) + ' para comparar' : 'Sem mês anterior para comparar');
const dif = (x, y) => { if (y === null) return { t: semComp, c: '#584F44' }; const d = x - y; return Math.round(d) === 0 ? { t: 'Igual a ' + antTxt, c: '#584F44' } : { t: (d > 0 ? '▲ ' : '▼ ') + f(Math.abs(d)) + (d > 0 ? ' a mais que ' : ' a menos que ') + antTxt, c: d > 0 ? '#2F6B4F' : '#9B3B2E' }; };
const ENT = { op: 'E', inv: 'ie', fin: 'fe' }, SAI = { op: 'Sa', inv: 'is', fin: 'fs' };
const NATS = [['op', 'Operacional', '#2D66AE'], ['inv', 'Investimento', '#2F855A'], ['fin', 'Financiamento', '#B5566B']];
const nats = tem ? NATS.map((q) => { const val = P[q[0]], d = dif(val, A ? A[q[0]] : null); return { nome: q[1], cor: q[2], per: periodo, v: f(val), vc: cor(val), e: f(P[ENT[q[0]]]), s: f(P[SAI[q[0]]]), d: d.t, dc: d.c, abrir: () => this.setState({ cp: q[0] }) }; }) : [];
const rt = tem ? { tit: multi ? 'Resultado no período' : 'Resultado no mês', per: periodo, v: (Math.round(P.res) > 0 ? '+' : '') + f(P.res), e: f(P.E + P.ie + P.fe), s: f(P.Sa + P.is + P.fs) } : { tit: '', per: '', v: '', e: '', s: '' };
const cA = periodo, cB = temAnt ? (multi ? ML[pa] + ' a ' + ML[a - 1] : ML[a - 1]) : '—';
const fe = S.fe || {}, aberto = (k) => !fe[k], tog = (k) => () => this.setState({ fe: Object.assign({}, fe, { [k]: !fe[k] }) });
const dp = (x, y) => (y === null || Math.round(y) === 0 ? '—' : Math.abs((x - y) / Math.abs(y) * 100) < 0.05 ? '0,0%' : (x - y > 0 ? '+' : '−') + Math.abs((x - y) / Math.abs(y) * 100).toFixed(1).replace('.', ',') + '%');
const cdp = (x, y) => (y === null || Math.round(x - y) === 0 ? '#584F44' : x > y ? '#2F6B4F' : '#9B3B2E');
const dd = (x, y) => (y === null || Math.round(x - y) === 0 ? '' : sg(x - y));
const cdd = (x, y) => (y === null || Math.round(x - y) === 0 ? '#584F44' : x > y ? '#9B3B2E' : '#2F6B4F');
const nota = 'Valores por conta do Demonstrativo financeiro do Pacto. "Sem detalhe": valor lançado direto na conta-mãe.';
let op = { res: '', eTot: '', sTot: '', linE: [], linS: [], tE: { ant: '', at: '', d: '', dc: '#584F44' }, tS: { ant: '', at: '', d: '', dc: '#584F44' }, aum: '', temAum: false, eAb: false, sAb: false, eAbC: false, eAbS: false, sAbC: false, sAbS: false, eRot: 0, sRot: 0, eTog: nada, sTog: nada, notaE: '', notaS: '' };
if (tem) {
const vE = (o, k) => { const q = o.ent.find((z) => z.nome === k); return q ? q.val : 0; };
const ks = P.ent.map((q) => q.nome).concat(A ? A.ent.map((q) => q.nome).filter((k) => !P.ent.some((q) => q.nome === k)) : []);
const ent = ks.map((k) => ({ k: k, x: vE(P, k), y: A ? vE(A, k) : null })).filter((r) => Math.round(r.x) !== 0 || (r.y !== null && Math.round(r.y) !== 0)).sort((p, q) => q.x - p.x || (q.y || 0) - (p.y || 0));
const gs = grupos(P).concat(A ? Object.keys(A.grp).filter((k) => grupos(P).indexOf(k) < 0) : []);
const sais = gs.map((g) => ({ nome: g, x: P.grp[g] || 0, y: A ? (A.grp[g] || 0) : null })).filter((r) => Math.round(r.x) !== 0 || (r.y !== null && Math.round(r.y) !== 0));
const aum = A ? sais.filter((r) => r.x - r.y >= 0.5).sort((p, q) => (q.x - q.y) - (p.x - p.y)).slice(0, 3).map((r) => r.nome.toLowerCase() + ' +' + n(r.x - r.y)) : [];
op = { res: f(P.op), eTot: f(P.E), sTot: f(P.Sa),
linE: ent.map((r) => ({ nome: r.k, ant: r.y === null ? '—' : f(r.y), at: f(r.x), d: dp(r.x, r.y), dc: cdp(r.x, r.y), pt: pc(r.x, P.E) })),
linS: sais.map((r) => ({ nome: r.nome, ant: r.y === null ? '—' : f(r.y), at: f(r.x), d: dd(r.x, r.y), dc: cdd(r.x, r.y), pt: pc(r.x, P.Sa) })),
tE: { ant: A ? f(A.E) : '—', at: f(P.E), d: A ? dp(P.E, A.E) : '—', dc: A ? cdp(P.E, A.E) : '#584F44' },
tS: { ant: A ? f(A.Sa) : '—', at: f(P.Sa), d: A ? dd(P.Sa, A.Sa) : '', dc: A ? cdd(P.Sa, A.Sa) : '#584F44' },
aum: aum.join(', '), temAum: aum.length > 0,
eAb: aberto('opE'), sAb: aberto('opS'), eAbC: comp && aberto('opE'), eAbS: !comp && aberto('opE'), sAbC: comp && aberto('opS'), sAbS: !comp && aberto('opS'),
eRot: aberto('opE') ? 0 : -90, sRot: aberto('opS') ? 0 : -90, eTog: tog('opE'), sTog: tog('opS'),
notaE: semComp + '. ' + nota, notaS: semComp + '. Clique em "Ver composição" no quadro Operacional para ver as contas de cada grupo.' };
}
const NU = { AC: 'Caxangá', LR: 'Espinheiro', CF: 'Casa Forte' };
const quem = (q) => grupo ? [q.cod].concat(UN.filter((u) => Math.round(q.por[u] || 0) !== 0).map((u) => NU[u] + ' ' + n(q.por[u]))).join(' · ') : q.cod;
const TOP = 10;
const linhas = (L) => { const A2 = L.slice().sort((p, q) => q.val - p.val), tot = A2.reduce((s, q) => s + q.val, 0), resto = A2.slice(TOP), tr = resto.reduce((s, q) => s + q.val, 0);
return { tot: tot, lin: A2.slice(0, TOP).map((q) => ({ d: q.nome, p: quem(q), v: n(q.val), pc: tot ? pc(q.val, tot) : '' })), temOutros: resto.length > 0, outros: { t: 'Outras ' + resto.length + ' contas', v: n(tr), pc: tot ? pc(tr, tot) : '' }, vazio: A2.length === 0 }; };
const bloco = (k, tit, cr, e, s, nt, vE, vS) => {
const E = linhas(tem ? P[e] : []), Sx = linhas(tem ? P[s] : []), res = E.tot - Sx.tot;
const parte = (key, t2, o, vz) => ({ tit: t2, tot: f(o.tot), ab: aberto(key), rot: aberto(key) ? 0 : -90, tog: tog(key), lin: o.lin, temOutros: o.temOutros, outros: o.outros, vazio: o.vazio, vazioTxt: vz });
return { tit: tit, cor: cr, res: f(res), partes: [parte(k + 'E', 'Entradas', E, vE), parte(k + 'S', 'Saídas', Sx, vS)], liqTit: (k === 'inv' ? 'Investimento' : 'Financiamento') + ' líquido (entradas − saídas)', liq: f(res), liqC: cor(res), nota: nt };
};
const blocos = [
bloco('inv', 'Atividades de investimento', '#2F855A', 'inv_e', 'inv_s', 'Clique em Entradas ou Saídas para recolher ou abrir. Rendimentos de aplicação e venda de imobilizado (003); compra de equipamentos, reformas e energia solar (004).', 'Nenhuma entrada de investimento no período.', 'Nenhuma saída de investimento no período.'),
bloco('fin', 'Atividades de financiamento', '#B5566B', 'fin_e', 'fin_s', 'Clique em Entradas ou Saídas para recolher ou abrir. Embolsos entre empresas e aportes (005); empréstimos, desembolsos e distribuição de lucros (006); retiradas de sócios.', 'Nenhuma entrada no período (empréstimos, aportes de sócios).', 'Nenhuma saída de financiamento no período.')
];
let chip;
if (tem) { const rf = resF(v, a, b), d = rf - P.res; chip = Math.abs(d) < 0.5 ? { t: '✓ Bate com o fluxo de caixa', bg: '#E3EFE7', fg: '#2F6B4F', dica: 'Demonstrativo: ' + f(P.res) + ' · resultado do fluxo: ' + f(rf) } : { t: '⚠ Diferença de ' + f(Math.abs(d)) + ' para o fluxo', bg: '#F6E3DF', fg: '#9B3B2E', dica: 'Demonstrativo: ' + f(P.res) + ' · resultado do fluxo: ' + f(rf) + ' · conferir nos extratos' }; }
else chip = { t: 'Aguardando demonstrativo', bg: '#E4E2DD', fg: '#050006', dica: 'Faltam os demonstrativos de ' + faltam(a, b).join(', ') };
const cp = tem && S.cp ? S.cp : null;
let compo = { on: false, tit: '', per: '', e: '', s: '', r: '', rc: '#050006', secs: [], nota: '', fechar: nada };
if (cp) {
const lin = (L, w, rot) => L.slice().sort((p, q) => q.val - p.val).map((q) => ({ d: q.nome, p: quem(q), v: f(q.val), pc: w ? pc(q.val, w) + ' ' + rot : '' }));
let secs;
if (cp === 'op') {
secs = [{ tit: 'Entradas operacionais · por conta', tot: f(P.E), lin: lin(P.ent, P.E, 'das entradas') }]
.concat(grupos(P).filter((g) => Math.round(P.grp[g] || 0) !== 0).map((g) => ({ tit: 'Saídas · ' + g, tot: f(P.grp[g]), lin: lin(P.sai.filter((q) => q.grupo === g), P.grp[g], 'do grupo') })));
} else {
secs = [{ tit: 'Entradas · por conta', tot: f(P[ENT[cp]]), lin: lin(P[cp + '_e'], P[ENT[cp]], 'das entradas') }, { tit: 'Saídas · por conta', tot: f(P[SAI[cp]]), lin: lin(P[cp + '_s'], P[SAI[cp]], 'das saídas') }];
}
const val = P[cp];
compo = { on: true, tit: { op: 'Operacional', inv: 'Investimento', fin: 'Financiamento' }[cp] + ' · composição', per: (grupo ? 'Cia Group' : box ? 'Ciabox' : 'Cia ' + nomes[v]) + ' · ' + periodo, e: f(P[ENT[cp]]), s: f(P[SAI[cp]]), r: f(val), rc: cor(val),
secs: secs.map((q) => Object.assign(q, { vazio: q.lin.length === 0 })),
nota: nota + (grupo ? ' Abaixo de cada conta: código no Pacto e quanto veio de cada unidade.' : ' Abaixo de cada conta: código no Pacto.'),
fechar: () => this.setState({ cp: null }) };
}
const fl = faltam(a, b);
return {
nav1: ['G', 'AC', 'LR', 'CF'].map(item), nav2: ['BX'].map(item),
tipos: tipos, setas: setas,
bloco: box ? 'Bloco 2 · B2F Negócios' : 'Bloco 1 · Cia Group',
nome: grupo ? 'Cia Group' : box ? 'Ciabox' : 'Cia ' + nomes[v],
sub: 'Fechamento pelo método direto · ' + (grupo ? 'Caxangá, Espinheiro e Casa Forte somadas' : box ? 'Visão individual, fora da soma do Cia Group' : 'Visão individual da unidade') + ' · ' + periodo,
chip: chip,
aviso: '',
tem: tem, semDados: !tem,
nats: nats, rt: rt, op: op, blocos: blocos, cA: cA, cB: cB,
pend: { tit: 'Fechamento de ' + periodo + ' ainda não disponível', txt: 'Ele aparece quando o demonstrativo do Pacto de todos os meses do período estiver colado na planilha.', dica: disp.length ? 'Com demonstrativo na planilha, nesta visão: ' + faixa(disp) + '.' : 'Nenhum mês com demonstrativo nesta visão.' },
metodo: 'Fonte: Demonstrativo financeiro do Pacto por plano de contas, colado na planilha Cia Group · Demonstrativo. Cada conta entra com o próprio valor, sem repetir o das contas-filhas na conta-mãe. Operacional = receitas e despesas operacionais (001 e 002, sem as retiradas de sócios) e lançamentos sem plano de contas (010); Investimento = 003 e 004; Financiamento = 005, 006 e retiradas de sócios. Valores em R$, arredondados.',
comp: compo
};
}
};
