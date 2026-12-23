// Lógica da tela Demonstrativo: recebe os números da planilha (window.CIA_DADOS) e devolve os valores do modelo telas/demonstrativo.html.
window.TELAS = window.TELAS || {};
window.TELAS.demonstrativo = class Component extends DCLogic {
constructor(props) { super(props); this.state = Object.assign({}, props && props.estado); }
dados() { return window.CIA_DADOS; }
renderVals() {
const D = this.dados(), S = this.state, v = S.v, t = S.t, N = D.mes.length, ML = D.ml, DM = D.demo || { nomes: {}, un: {} };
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
const UN = grupo ? ['AC', 'LR', 'CF'] : [v];
const temMes = (i) => UN.every((u) => DM.un[u] && DM.un[u].meses.indexOf(i) >= 0);
const cols = []; for (let i = a; i <= b; i++) cols.push(i);
const ok = cols.map(temMes), algum = ok.some((q) => q), nOk = ok.filter((q) => q).length, nDiv = nOk || 1;
const soma = (c, i) => UN.reduce((s, u) => s + ((DM.un[u].v[c] || [])[i] || 0), 0);
const somaT = (k, i) => UN.reduce((s, u) => s + (DM.un[u][k][i] || 0), 0);
const zero = (q) => Math.abs(q) < 0.005;
const fv = (q) => (zero(q) ? '0,00' : (q < 0 ? '-' : '') + Math.abs(q).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const prof = (c) => c.split('.').length;
const mae = (c) => c.slice(0, c.lastIndexOf('.'));
const NOMEF = { '001': 'RECEITAS OPERACIONAIS', '002': 'DESPESAS OPERACIONAIS', '003': 'RECEITAS DE INVESTIMENTO', '004': 'DESPESAS DE INVESTIMENTO', '005': 'ENTRADAS DE FINANCIAMENTO', '006': 'DESPESAS DE FINANCIAMENTO' };
const nomeDe = (c) => DM.nomes[c] || NOMEF[c] || '';
const marca = {};
Object.keys(DM.nomes).forEach((c) => { if (cols.some((i, j) => ok[j] && !zero(soma(c, i)))) { let p = c; marca[p] = true; while (prof(p) > 1) { p = mae(p); marca[p] = true; } } });
Object.keys(NOMEF).forEach((c) => { marca[c] = true; });
const usados = Object.keys(marca).filter((c) => nomeDe(c)).sort();
const temFilha = {}; usados.forEach((c) => { if (prof(c) > 1) temFilha[mae(c)] = true; });
const ab = S.ab || {}, pct = S.pct !== false;
const visivel = (c) => { let p = c; while (prof(p) > 1) { p = mae(p); if (nomeDe(p) && !ab[p]) return false; } return true; };
const vis = usados.filter(visivel);
const DESP = { '002': 1, '004': 1, '006': 1, '009': 1 };
const te = cols.map((i, j) => (ok[j] ? somaT('te', i) : 0)), teTot = te.reduce((s, q) => s + q, 0);
const cel = (q, w, desp) => {
if (q === null) return { v: '', c: '#050006', tp: false, p: '' };
const mostra = pct && desp && !zero(q) && Math.abs(w) >= 0.005;
return { v: fv(q), c: zero(q) ? '#77716A' : '#050006', tp: mostra, p: mostra ? (Math.abs(q) / w * 100).toFixed(2).replace('.', ',') + '%' : '' };
};
const nM = cols.length, SEP = 'inset 1px 0 0 #D9D5CE';
const tipoCol = (j) => (j < nM ? 'm' : j === nM ? 't' : 'a');
const dirCol = (j) => (tipoCol(j) === 'm' ? 'auto' : tipoCol(j) === 't' ? '120px' : '0px');
const corpoX = (j) => (tipoCol(j) === 'm' ? { pos: 'static', dir: 'auto', z: 'auto', sep: 'none', mw: '0px' } : { pos: 'sticky', dir: dirCol(j), z: '1', sep: tipoCol(j) === 't' ? SEP : 'none', mw: '104px' });
const pontaX = (j) => ({ dir: dirCol(j), z: tipoCol(j) === 'm' ? 2 : 3, sep: tipoCol(j) === 't' ? SEP : 'none', mw: tipoCol(j) === 'm' ? '0px' : '104px' });
let z = 0;
const linhas = vis.map((c) => {
const d = prof(c), desp = !!DESP[c.slice(0, 3)];
const vs = cols.map((i, j) => (ok[j] ? soma(c, i) : null));
const vals = vs.map((q, j) => cel(q, te[j], desp));
if (multi) { const tt = vs.reduce((s, q) => s + (q || 0), 0); vals.push(cel(tt, teTot, desp)); vals.push(cel(tt / nDiv, teTot / nDiv, desp)); }
vals.forEach((x, j) => Object.assign(x, corpoX(j)));
return { nome: nomeDe(c), ind: (d - 1) * 22, fw: d === 1 ? 700 : 400, bg: z++ % 2 ? '#F8F7F5' : '#FFFFFF', filhos: !!temFilha[c], sem: !temFilha[c], aberto: !!ab[c], sinal: ab[c] ? '−' : '+', tog: () => this.setState({ ab: Object.assign({}, ab, { [c]: !ab[c] }) }), vals: vals };
});
const MNL = { Jan: 'Janeiro', Fev: 'Fevereiro', Mar: 'Março', Abr: 'Abril', Mai: 'Maio', Jun: 'Junho', Jul: 'Julho', Ago: 'Agosto', Set: 'Setembro', Out: 'Outubro', Nov: 'Novembro', Dez: 'Dezembro' };
const colsH = cols.map((i, j) => ({ t: MNL[ML[i].slice(0, 3)] + '/20' + ML[i].slice(4), sem: !ok[j], temSub: !ok[j], sub: 'sem demonstrativo' }));
if (multi) colsH.push({ t: 'Total', sem: false, temSub: false, sub: '' }, { t: 'Média', sem: false, temSub: true, sub: 'de ' + nOk + (nOk === 1 ? ' mês' : ' meses') });
colsH.forEach((h, j) => Object.assign(h, pontaX(j)));
const corR = (x) => (x < -0.004 ? '#9B1B42' : '#1E6B3A');
const TOT = [['Total Entrada(+):', 'te', '#EFEDE9', '#050006'], ['Total Saída(-):', 'ts', '#FBE7EC', '#9B1B42'], ['Resultado(=):', 'res', '#E3F1E7', '']];
const SH = (r) => (r === 0 ? 'inset 0 1px 0 #CFCAC2' : 'none');
const totV = TOT.map((q) => { const vs = cols.map((i, j) => (ok[j] ? somaT(q[1], i) : null)); if (multi) { const tt = vs.reduce((s2, x) => s2 + (x || 0), 0); vs.push(tt, tt / nDiv); } return vs; });
const totais = TOT.map((q, r) => ({ rot: q[0], bg: q[2], fg: q[3] || '#1E6B3A', sh: SH(r) }));
const totCols = colsH.map((h, j) => Object.assign(pontaX(j), { cel: TOT.map((q, r) => { const x = totV[r][j]; return { v: x === null ? '' : fv(x), bg: q[2], sh: [r === 0 ? 'inset 0 1px 0 #CFCAC2' : '', tipoCol(j) === 't' ? SEP : ''].filter((y) => y).join(', ') || 'none', c: x === null ? '#050006' : q[3] || corR(x) }; }) }));
const comF = usados.filter((c) => temFilha[c]);
const fechadas = vis.filter((c) => temFilha[c] && !ab[c]), abertas = vis.filter((c) => temFilha[c] && ab[c]);
const nAbrir = fechadas.length ? Math.min.apply(null, fechadas.map(prof)) : 0;
const nFechar = abertas.length ? Math.max.apply(null, abertas.map(prof)) : 0;
const so = (L2) => { const o = {}; L2.forEach((c) => { o[c] = true; }); return o; };
const faltamD = cols.filter((i, j) => !ok[j]).map((i) => ML[i]);
const dispD = []; for (let i = 0; i < N; i++) if (temMes(i)) dispD.push(ML[i]);
return {
nav1: ['G', 'AC', 'LR', 'CF'].map(item), nav2: ['BX'].map(item),
tipos: tipos, setas: setas,
bloco: box ? 'Bloco 2 · B2F Negócios' : 'Bloco 1 · Cia Group',
nome: grupo ? 'Cia Group' : box ? 'Ciabox' : 'Cia ' + nomes[v],
sub: 'Demonstrativo financeiro · ' + (grupo ? 'Caxangá, Espinheiro e Casa Forte somadas' : box ? 'Visão individual, fora da soma do Cia Group' : 'Visão individual da unidade') + ' · ' + periodo,
aviso: '',
dm: {
tem: algum, vazio: !algum,
vazioTit: 'Demonstrativo de ' + periodo + ' ainda não disponível',
dica: dispD.length ? 'Meses com demonstrativo nesta visão: ' + dispD[0] + (dispD.length > 1 ? ' a ' + dispD[dispD.length - 1] : '') + '.' : 'Ainda não há mês com demonstrativo nesta visão.',
cols: colsH, linhas: linhas, totais: totais, totCols: totCols,
pct: pct, pctTxt: (pct ? '✓ ' : '') + 'Mostrar % das despesas', pctBg: pct ? '#050006' : '#FFFFFF', pctFg: pct ? '#FFFFFF' : '#050006',
expTudo: () => this.setState({ ab: so(comF) }),
retTudo: () => this.setState({ ab: {} }),
expNivel: () => this.setState({ ab: Object.assign({}, ab, so(comF.filter((c) => prof(c) <= nAbrir))) }),
retNivel: () => this.setState({ ab: so(Object.keys(ab).filter((c) => ab[c] && prof(c) < nFechar)) }),
togPct: () => this.setState({ pct: !pct }),
temNota: algum && faltamD.length > 0,
nota: 'Sem demonstrativo colado na planilha: ' + faltamD.join(', ') + '. ' + (faltamD.length > 1 ? 'Essas colunas ficam' : 'Essa coluna fica') + ' em branco' + (multi ? ' e o total e a média contam só os meses com demonstrativo.' : '.'),
fonte: 'Fonte: Demonstrativo financeiro do Pacto (por receita/despesa e plano de contas), colado na planilha Cia Group · Demonstrativo. Valores em R$. O percentual em azul é a despesa sobre o total de entradas do mês. A média é o total dividido pelos meses com demonstrativo no período.' + (grupo ? ' Caxangá, Espinheiro e Casa Forte somadas.' : '')
}
};
}
};
