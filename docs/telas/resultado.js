// Lógica da tela Caixa (fluxo de caixa): recebe os números da planilha (window.CIA_DADOS) e devolve os valores do modelo telas/resultado.html.
window.TELAS = window.TELAS || {};
window.TELAS.resultado = class Component extends DCLogic {
constructor(props) { super(props); this.state = Object.assign({}, props && props.estado); }
dados() { return window.CIA_DADOS; }
renderVals() {
const D = this.dados(), S = this.state, v = S.v, t = S.t, N = D.mes.length, ML = D.ml;
const PL = window.CIA_PERIODOS(D.mi), PER = PL.PER, LBL = PL.LBL;
const hoje = new Date(), mesAtual = hoje.getFullYear() * 100 + hoje.getMonth() + 1, parcial = (i) => D.mi[i][0] * 100 + D.mi[i][1] >= mesAtual;
const atu = String((D.leitura && D.leitura.fluxo) || '').slice(0, 5), MESL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const rg = t === 'P' ? [S.a, S.b] : PER[t][S.k];
const a = rg[0], b = rg[1], len = b - a + 1, multi = len > 1;
const X = (i, id) => D.mes[i][id];
const soma = (id, f, i0, i1) => { let s = 0; for (let i = i0; i <= i1; i++) s += X(i, id)[f]; return s; };
const res = (id) => soma(id, 2, a, b);
const xa = X(a, v), xb = X(b, v), xg = X(b, 'G');
const n = (q) => Math.abs(Math.round(q)).toLocaleString('pt-BR');
const f = (q) => (Math.round(q) < 0 ? '−' : '') + 'R$ ' + n(q);
const fs = (q) => (Math.round(q) > 0 ? '+' : Math.round(q) < 0 ? '−' : '') + 'R$ ' + n(q);
const mil = (q) => (q > 0 ? '+' : q < 0 ? '−' : '') + (Math.abs(q) / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const cor = (q) => (Math.round(q) < 0 ? '#9B3B2E' : Math.round(q) > 0 ? '#2F6B4F' : '#050006');
const pc = (q, w) => (w ? (q / w * 100).toFixed(1).replace('.', ',') : '0,0') + '%';
const nomes = { G: 'Visão agrupada', AC: 'Caxangá', LR: 'Espinheiro', CF: 'Casa Forte', BX: 'Ciabox' };
const box = v === 'BX', grupo = v === 'G', nada = () => {};
const item = (id) => ({ label: nomes[id], res: mil(res(id)), on: v === id, bg: v === id ? '#FFFFFF' : 'transparent', fg: v === id ? '#050006' : '#FFFFFF', pick: () => this.setState({ v: id }) });
const troca = (nt) => () => { if (nt === 'P') { this.setState({ t: 'P', a: a, b: b }); } else { this.setState({ t: nt, k: PER[nt].findIndex((q) => b >= q[0] && b <= q[1]) }); } };
const tipos = [['M', 'Mês'], ['T', 'Trimestre'], ['S', 'Semestre'], ['A', 'Ano'], ['P', 'De… até…']].map((q) => ({ label: q[1], on: q[0] === t, bg: q[0] === t ? '#050006' : 'transparent', fg: q[0] === t ? '#FFFFFF' : '#050006', pick: troca(q[0]) }));
const seta = (rot, label, okMenos, fnMenos, okMais, fnMais) => ({ rot: rot, label: label, menos: okMenos ? fnMenos : nada, mais: okMais ? fnMais : nada, cMenos: okMenos ? '#050006' : '#C9C5BC', cMais: okMais ? '#050006' : '#C9C5BC', dMenos: !okMenos, dMais: !okMais });
const setas = t === 'P' ? [
seta('De', ML[a], a > 0, () => this.setState({ a: a - 1 }), a < b, () => this.setState({ a: a + 1 })),
seta('Até', ML[b], b > a, () => this.setState({ b: b - 1 }), b < N - 1, () => this.setState({ b: b + 1 }))
] : [seta({ M: 'Mês', T: 'Trimestre', S: 'Semestre', A: 'Ano' }[t], t === 'M' ? ML[a] : LBL[t][S.k], S.k > 0, () => this.setState({ k: S.k - 1 }), S.k < PER[t].length - 1, () => this.setState({ k: S.k + 1 }))];
const periodo = multi ? ML[a] + ' a ' + ML[b] + ' · ' + len + ' meses' : ML[a];
const pa = a - len, temAnt = pa >= 0, ant = temAnt ? soma(v, 2, pa, a - 1) : 0;
const resAnt = multi ? (temAnt ? 'Período anterior (' + ML[pa] + ' a ' + ML[a - 1] + '): ' + fs(ant) : 'Sem período anterior igual na planilha') : (temAnt ? 'Mês anterior: ' + fs(ant) : 'Sem mês anterior na planilha');
let vazios = 0, semRet = 0;
for (let i = a; i <= b; i++) { const w = X(i, v)[3]; if (w === null) vazios++; else semRet += w; }
const r = D.mes.map((q) => q[v][2]), mp = Math.max(0, ...r), mn = Math.max(0, ...r.map((q) => -q)), H = 150;
const ap = Math.round(H * mp / (mp + mn || 1)), an = H - ap;
const bars = r.map((q, i) => {
const hp = q > 0 ? Math.max(2, Math.round(ap * q / mp)) : 0, hn = q < 0 ? Math.max(2, Math.round(an * -q / mn)) : 0, sel = i >= a && i <= b;
return { m: ML[i].slice(0, 3).toLowerCase(), y: i === 0 || D.mi[i][1] === 1 ? String(D.mi[i][0]) : ' ', hp: hp, gap: ap - hp, hn: hn, gapn: an - hn, cp: sel ? '#050006' : '#A49E92', cn: sel ? '#9B3B2E' : '#C9968D', fw: sel ? 700 : 500, cl: sel ? '#050006' : '#584F44', sel: sel, aria: ML[i] + ': ' + fs(q), pick: () => this.setState({ t: 'M', k: i }) };
});
const iMax = r.indexOf(Math.max(...r)), iMin = r.indexOf(Math.min(...r));
const rv = res(v);
const dItem = (nome, val, dark) => ({ nome: nome, v: val, bg: dark ? '#050006' : '#F4F3F0', fg: dark ? '#FFFFFF' : '#050006', lb: dark ? '#C9C5BC' : '#584F44' });
const det = grupo ? { tit: 'Geração de caixa de ' + (multi ? ML[a] + ' a ' + ML[b] : ML[a]) + ', separada por unidade', itens: [dItem('Cia Group', fs(rv), true)].concat(['AC', 'LR', 'CF'].map((id) => dItem(nomes[id], fs(res(id))))) }
: { tit: 'Geração de caixa de ' + (multi ? ML[a] + ' a ' + ML[b] : ML[a]) + ', separada', itens: [dItem('Geração de caixa', fs(rv), true), dItem(multi ? 'Disponibilidade no início' : 'Disponibilidade anterior', f(xa[0])), dItem(multi ? 'Disponibilidade no fim' : 'Disponibilidade', f(xb[1]))] };
const rotulos = [['Bradesco · conta corrente', 'C/C e caixa'], ['Banco do Brasil · conta corrente', 'C/C e caixa'], ['Caixa Econômica · conta corrente', 'C/C e caixa'], ['BNB · conta corrente', 'C/C e caixa'], ['Caixa interno (Adm)', 'C/C e caixa'], ['Stone', 'C/C e caixa'], ['Bradesco · aplicação', 'Aplicação'], ['Caixa Econômica · aplicação', 'Aplicação'], ['BNB · título', 'Título e garantia'], ['Capitalização', 'Título e garantia'], ['Fundo imobiliário', 'Título e garantia'], ['Banco do Brasil · garantia', 'Título e garantia']];
const curto = (s) => s.replace('conta corrente', 'c/c').replace('Caixa Econômica', 'CEF').replace('Banco do Brasil', 'BB');
const RING = [[14, '#00B894', '#050006'], [8, '#008A17', '#050006'], [9, '#EE7FAC', '#050006'], [15, '#257DE0', '#050006'], [16, '#F2A600', '#050006'], [18, '#6A4CE2', '#FFFFFF'], [19, '#EC4647', '#050006']];
const tt = xb[1];
const top = RING.map((q) => q[0]).filter((i) => tt > 0 && xb[i] / tt >= 0.01).sort((x, y) => xb[y] - xb[x]).slice(0, 5);
const fat = RING.filter((q) => top.indexOf(q[0]) >= 0).map((q) => ({ key: 'c' + q[0], nome: curto(rotulos[q[0] - 8][0]), val: xb[q[0]], cor: q[1], tx: q[2] }));
const resto = rotulos.map((q, j) => ({ nome: curto(q[0]), val: xb[8 + j], i: 8 + j })).filter((c) => Math.round(c.val) !== 0 && top.indexOf(c.i) < 0).sort((x, y) => y.val - x.val);
const vOut = resto.reduce((s, c) => s + c.val, 0);
if (tt > 0 && vOut / tt >= 0.0005) fat.push({ key: 'out', nome: 'Outras contas', val: vOut, cor: '#584F44', tx: '#FFFFFF' });
const hz = fat.some((q) => q.key === S.hz) ? S.hz : null, hq = fat.find((q) => q.key === hz);
const somaF = fat.reduce((s, q) => s + q.val, 0) || 1, PC = 110, PR = 104, CIRC = 2 * Math.PI * 52;
const pt = (g, r) => [+(PC + r * Math.sin(g)).toFixed(2), +(PC - r * Math.cos(g)).toFixed(2)];
const fatias = [], rotPizza = [], seps = [], limites = [];
let acum = 0;
fat.forEach((q) => {
const g0 = acum / somaF * 2 * Math.PI, s0 = acum / somaF * CIRC; acum += q.val; const g1 = acum / somaF * 2 * Math.PI, len = q.val / somaF * CIRC;
const op = !hz || hz === q.key ? 1 : 0.3, sh = tt ? q.val / tt : 0;
fatias.push({ cor: q.cor, op: op, da: len.toFixed(3) + ' ' + CIRC.toFixed(3), off: (-s0).toFixed(3) });
if (fat.length > 1) seps.push({ g: (g0 * 180 / Math.PI).toFixed(2) });
limites.push([g0, g1, q.key]);
if (sh >= 0.07) { const lp = fat.length === 1 ? [PC, PC] : pt((g0 + g1) / 2, PR * (sh >= 0.12 ? 0.6 : 0.78)); rotPizza.push({ p: pc(q.val, tt), x: lp[0], y: lp[1], cor: q.tx, op: op }); }
});
const pzMove = (e) => {
const el = e && e.currentTarget; if (!el || !el.getBoundingClientRect) return;
const rc = el.getBoundingClientRect(), esc = rc.width / 220 || 1, x = (e.clientX - rc.left) / esc - PC, y = (e.clientY - rc.top) / esc - PC;
let key = null;
if (Math.sqrt(x * x + y * y) <= PR) { let g = Math.atan2(x, -y); if (g < 0) g += 2 * Math.PI; const k = limites.find((q) => g >= q[0] && g < q[1]); key = k ? k[2] : null; }
if (key !== (S.hz || null)) this.setState({ hz: key });
};
const pzLeave = () => this.setState({ hz: null });
const pzCap = hq ? { t: hq.nome, s: pc(hq.val, tt) + ' · ' + f(hq.val) } : { t: f(tt), s: multi ? 'Disponibilidade no fim do período' : 'Disponibilidade total' };
const pizzaAlt = 'Gráfico de pizza da disponibilidade por conta: ' + fat.map((q) => q.nome + ' ' + pc(q.val, tt)).join(', ');
const lLeg = (key, nome, val, cr, sub) => ({ nome: nome, p: pc(val, tt), v: f(val), cor: cr, pad: sub ? 24 : 6, fz: sub ? 12 : 14, h: sub ? 24 : 30, tx: sub ? '#584F44' : '#050006', fw: sub ? 500 : 700, bg: hz && hz === key ? '#F4F3F0' : 'transparent', bd: sub ? 'transparent' : '#E4E2DD', enter: () => this.setState({ hz: key }), leave: pzLeave });
const leg = fat.filter((q) => q.key !== 'out').map((q) => lLeg(q.key, q.nome, q.val, q.cor, false));
if (resto.length) { leg.push(lLeg('out', 'Outras contas', vOut, '#584F44', false)); resto.forEach((c) => leg.push(lLeg('out', c.nome, c.val, 'transparent', true))); }
if (leg.length) leg[leg.length - 1].bd = 'transparent';
let c4;
if (box) { const apl = xb[6] + xb[7]; c4 = { tit: 'Aplicado e conta corrente', rows: [['Aplicado', apl], ['Em conta corrente', xb[5]]].map((q) => ({ nome: q[0], v: f(q[1]), p: pc(q[1], tt), w: (tt ? q[1] / tt * 100 : 0).toFixed(2), bar: '#050006', tx: '#050006', fw: 600 })) }; }
else c4 = { tit: 'Disponibilidade por empresa', rows: ['AC', 'LR', 'CF'].map((id) => { const y = X(b, id)[1], on = grupo || v === id; return { nome: nomes[id], v: f(y), p: pc(y, xg[1]), w: (xg[1] ? y / xg[1] * 100 : 0).toFixed(2), bar: on ? '#050006' : '#C9C5BC', tx: on ? '#050006' : '#584F44', fw: on ? (grupo ? 600 : 700) : 500 }; }) };
const INST = [['BRA', 'Bradesco', [14], [8]], ['CEF', 'Caixa Econômica', [15], [10]], ['BNB', 'BNB', [16], [11]], ['BB', 'Banco do Brasil', [19], [9]], ['FII', 'Fundo imobiliário', [18], []], ['CAP', 'Capitalização', [17], []], ['OUT', 'Stone e caixa interno', [], [12, 13]]];
const sm = (ids) => ids.reduce((s, j) => s + xb[j], 0), ex = S.ex || {}, deQuem = grupo ? 'do grupo' : box ? 'da Ciabox' : 'da unidade';
const tile = (label, val, tot) => ({ label: label, v: f(val), p: pc(val, tot), nota: 'do que está na instituição · ' + pc(val, tt) + ' da disponibilidade ' + deQuem });
const inst = INST.map((q) => { const apl = sm(q[2]), cc = sm(q[3]), tot = apl + cc, ab = !!ex[q[0]]; return { tot: tot, nome: q[1], disp: f(tot), pDisp: pc(tot, tt), w: (tt ? tot / tt * 100 : 0).toFixed(2), aberto: ab, rot: ab ? 180 : 0, toggle: () => this.setState({ ex: Object.assign({}, ex, { [q[0]]: !ab }) }), det: [tile('Valor aplicado', apl, tot), tile('Saldo em conta corrente', cc, tot)] }; }).filter((q) => Math.round(q.tot) !== 0).sort((x, y) => y.tot - x.tot);
const todasAbertas = inst.length > 0 && inst.every((q) => q.aberto);
const iTodas = todasAbertas ? { label: 'Retrair todas', rot: 180, fn: () => this.setState({ ex: {} }) } : { label: 'Expandir todas', rot: 0, fn: () => this.setState({ ex: INST.reduce((o, q) => Object.assign(o, { [q[0]]: true }), {}) }) };
const linha = (id) => { const y0 = X(a, id), y1 = X(b, id), rr = res(id); return { nome: nomes[id], sa: f(y0[0]), sf: f(y1[1]), pd: pc(y1[1], xg[1]), r: fs(rr), rc: cor(rr), cc: f(y1[5]), ap: f(y1[6]), ti: f(y1[7]), pcc: pc(y1[5], y1[1]), pap: pc(y1[6], y1[1]), pti: pc(y1[7], y1[1]), pick: () => this.setState({ v: id }) }; };
const mesesLin = [];
for (let i = a; i <= b; i++) { const y = X(i, v); mesesLin.push({ m: ML[i], sa: f(y[0]), sf: f(y[1]), r: fs(y[2]), rc: cor(y[2]), sit: parcial(i) ? 'Parcial' + (atu ? ' até ' + atu : '') : 'Fechado' }); }
const st = multi ? (parcial(b) ? MESL[D.mi[b][1] - 1] + ' parcial' + (atu ? ', até ' + atu : '') : len + ' meses fechados') : (parcial(a) ? 'Parcial' + (atu ? ' · atualizado em ' + atu : '') : 'Mês fechado');
return {
nav1: ['G', 'AC', 'LR', 'CF'].map(item), nav2: ['BX'].map(item),
tipos: tipos, setas: setas, periodo: periodo, multi: multi,
bloco: box ? 'Bloco 2 · B2F Negócios' : 'Bloco 1 · Cia Group',
nome: grupo ? 'Cia Group' : box ? 'Ciabox' : 'Cia ' + nomes[v],
sub: (grupo ? 'Caxangá, Espinheiro e Casa Forte somadas' : box ? 'Visão individual, fora da soma do Cia Group' : 'Visão individual da unidade') + ' · ' + periodo,
status: st,
titGraf: 'Geração de caixa mês a mês · ' + ML[0].toLowerCase() + ' a ' + ML[N - 1].toLowerCase(),
k: { resLabel: multi ? 'Geração de caixa do período' : 'Geração de caixa do mês', res: fs(rv), resAnt: resAnt,
saldoLabel: multi ? 'Disponibilidade no fim do período' : 'Disponibilidade', saldo: f(xb[1]), saldoAnt: (multi ? 'No início do período: ' : 'Anterior: ') + f(xa[0]),
extraLabel: box ? 'Resultado (caixa mínimo)' : 'Resultado sem retirada',
extra: box ? f(xb[4]) : vazios ? 'Não informado' : fs(semRet),
extraNota: box ? (xb[4] === null ? 'Não informado na planilha' : (multi ? 'Último mês do período, ' + ML[b] + ': saldo final menos o caixa mínimo de ' : 'Saldo final menos o caixa mínimo de ') + f(xb[1] - xb[4])) : vazios ? (multi ? 'Linha vazia na planilha em ' + vazios + ' de ' + len + ' meses' : 'Linha vazia na planilha neste mês') : 'Antes das retiradas de lucro' },
dTit: multi ? 'Disponibilidade por conta · fim do período' : 'Disponibilidade por conta',
fatias: fatias, seps: seps, rotPizza: rotPizza, pizzaAlt: pizzaAlt, pzCap: pzCap, pzMove: pzMove, pzLeave: pzLeave, leg: leg,
c4: c4, det: det,
bars: bars, maior: ML[iMax] + ' ' + fs(r[iMax]), menor: ML[iMin] + ' ' + fs(r[iMin]),
isGrupo: grupo, isUnidade: !grupo,
iTit: multi ? 'Disponibilidades por instituição · fim do período' : 'Disponibilidades por instituição', inst: inst, iTodas: iTodas,
iTot: { apl: f(xb[6] + xb[7]), pApl: pc(xb[6] + xb[7], tt), cc: f(xb[5]), pCc: pc(xb[5], tt), tot: f(tt) },
hIni: multi ? 'Saldo inicial' : 'Saldo anterior', hFim: multi ? 'Saldo final' : 'Saldo atual',
mesesLin: mesesLin,
linhas: ['AC', 'LR', 'CF'].map(linha), tot: linha(grupo ? 'G' : v)
};
}
};
