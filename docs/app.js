/*
 * Painel Cia Group · aplicativo
 * Entrada com usuário e senha, leitura dos números no servidor, troca de telas, avisos,
 * instalação e uso sem internet (mostra os últimos números carregados, com a data).
 */
(function () {
  'use strict';

  const API = (window.CIA_CONFIG && window.CIA_CONFIG.API_URL) || '';
  const API_OK = /^https:\/\/script\.google(usercontent)?\.com\//.test(API) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(API);
  const K_SESSAO = 'cia.sessao', K_DADOS = 'cia.dados', K_APARELHO = 'cia.aparelho';
  const $ = (id) => document.getElementById(id);
  const MN = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  let logica = null;          // tela desenhada agora
  let nomeTela = null;        // 'resultado' (tela Caixa), 'fechamento' (tela Resultado) ou 'demonstrativo'
  let extraDemo = null;       // contas abertas e percentual da tela Demonstrativo, guardados ao trocar de tela
  let comum = null;           // visão e período compartilhados entre as telas
  let instalador = null;      // pedido de instalação do navegador (Android e computador)
  let ultimaCarga = 0;
  const modelos = {};

  /* ── Períodos (mês, trimestre, semestre, ano) calculados pelos meses que existem na planilha ── */
  window.CIA_PERIODOS = function (mi) {
    const PER = { M: mi.map((q, i) => [i, i]), T: [], S: [], A: [] }, LBL = { T: [], S: [], A: [] };
    const juntar = (chave) => {
      const g = [];
      mi.forEach((m, i) => {
        const k = chave(m), u = g[g.length - 1];
        if (u && u.k === k) u.b = i; else g.push({ k: k, a: i, b: i });
      });
      return g;
    };
    const faixa = (g) => MN[mi[g.a][1] - 1] + (g.a === g.b ? '' : ' a ' + MN[mi[g.b][1] - 1]);
    const aa = (i) => String(mi[i][0]).slice(2);
    juntar((m) => m[0] * 4 + Math.floor((m[1] - 1) / 3)).forEach((g) => {
      PER.T.push([g.a, g.b]);
      LBL.T.push((Math.floor((mi[g.a][1] - 1) / 3) + 1) + 'º tri/' + aa(g.a) + (g.b - g.a === 2 ? '' : ' (' + faixa(g) + ')'));
    });
    juntar((m) => m[0] * 2 + (m[1] > 6 ? 1 : 0)).forEach((g) => {
      PER.S.push([g.a, g.b]);
      LBL.S.push((mi[g.a][1] > 6 ? 2 : 1) + 'º sem/' + aa(g.a) + (g.b - g.a === 5 ? '' : ' (' + faixa(g) + ')'));
    });
    juntar((m) => m[0]).forEach((g) => {
      PER.A.push([g.a, g.b]);
      LBL.A.push(String(mi[g.a][0]) + (g.b - g.a === 11 ? '' : ' (' + faixa(g) + ')'));
    });
    return { PER: PER, LBL: LBL };
  };

  /* ── Servidor ── */
  async function chamar(corpo) {
    const ctrl = new AbortController();
    const prazo = setTimeout(() => ctrl.abort(), 90000);
    try {
      // Sem cabeçalhos extras: o Apps Script aceita o pedido direto, sem consulta prévia do navegador.
      const r = await fetch(API, { method: 'POST', body: JSON.stringify(corpo), redirect: 'follow', cache: 'no-store', signal: ctrl.signal });
      if (!r.ok) throw new Error('O servidor respondeu com erro ' + r.status + '.');
      return await r.json();
    } finally {
      clearTimeout(prazo);
    }
  }

  const sessao = () => localStorage.getItem(K_SESSAO);

  // Identificação deste aparelho: uma senha errada bloqueia só o aparelho de quem errou.
  function aparelho() {
    let id = localStorage.getItem(K_APARELHO);
    if (!id) {
      id = window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
      localStorage.setItem(K_APARELHO, id);
    }
    return id;
  }

  function guardar(d) {
    try { localStorage.setItem(K_DADOS, JSON.stringify(d)); } catch (e) { /* sem espaço: segue só com a memória */ }
  }

  function guardado() {
    try { return JSON.parse(localStorage.getItem(K_DADOS) || 'null'); } catch (e) { return null; }
  }

  function limpar() {
    localStorage.removeItem(K_SESSAO);
    localStorage.removeItem(K_DADOS);
    window.CIA_DADOS = null;
    logica = null; nomeTela = null; comum = null; extraDemo = null;
    $('tela').replaceChildren();
  }

  /* ── Mostrar uma parte da página por vez ── */
  function so(id) {
    ['entrada', 'carregando', 'falha', 'tela', 'instalar'].forEach((x) => { $(x).hidden = x !== id; });
    document.body.className = 'em-' + id;
  }

  function mostrarEntrada(msg) {
    so('entrada');
    document.title = 'Cia Group · Entrar';
    erroEntrada(msg || (API_OK ? '' : 'Falta configurar o endereço do servidor no arquivo config.js.'));
  }

  function erroEntrada(msg) {
    $('entrada-erro').textContent = msg || '';
    $('entrada-erro').hidden = !msg;
  }

  function mostrarInstalar() {
    so('instalar');
    document.title = 'Cia Group · Instalar';
    $('instalar-agora').hidden = !instalador;
    $('instalar-voltar').textContent = sessao() ? 'Voltar ao painel' : 'Voltar para a entrada';
    window.scrollTo(0, 0);
  }

  function faixa(texto) {
    $('faixa').hidden = !texto;
    $('faixa-texto').textContent = texto || '';
  }

  /* ── Telas do painel ── */
  const TELAS_APP = {
    resultado: { titulo: 'Caixa', padrao: (k) => ({ v: 'G', t: 'M', k: k, a: k, b: k, ex: { BRA: true }, hz: null }) },
    fechamento: { titulo: 'Resultado', padrao: (k) => ({ v: 'G', t: 'M', k: k, a: k, b: k, fe: {}, cp: null }) },
    demonstrativo: { titulo: 'Demonstrativo', padrao: (k) => ({ v: 'G', t: 'M', k: k, a: k, b: k, ab: {}, pct: true }) }
  };

  // Abre no último mês já encerrado (o mês corrente ainda está sendo lançado).
  function mesPadrao(D) {
    const h = new Date(), atual = h.getFullYear() * 100 + h.getMonth() + 1;
    let k = D.mi.length - 1;
    while (k > 0 && D.mi[k][0] * 100 + D.mi[k][1] >= atual) k--;
    return k;
  }

  // Mantém visão e período válidos quando a quantidade de meses muda.
  function ajustar(c, D) {
    const N = D.mi.length, P = window.CIA_PERIODOS(D.mi).PER;
    const r = Object.assign({}, c);
    if (['G', 'AC', 'LR', 'CF', 'BX'].indexOf(r.v) < 0) r.v = 'G';
    if (['M', 'T', 'S', 'A', 'P'].indexOf(r.t) < 0) r.t = 'M';
    const lim = (x, max) => Math.max(0, Math.min(max, Number.isInteger(x) ? x : max));
    r.a = lim(r.a, N - 1); r.b = lim(r.b, N - 1);
    if (r.a > r.b) r.a = r.b;
    if (r.t !== 'P') r.k = lim(r.k, P[r.t].length - 1);
    return r;
  }

  function comExtras(Base) {
    return class extends Base {
      renderVals() {
        const D = window.CIA_DADOS, av = D.avisos || [];
        return Object.assign(super.renderVals(), { leitura: D.leitura || {}, temAvisos: !!(window.CIA_CONFIG && window.CIA_CONFIG.MOSTRAR_AVISOS) && av.length > 0, nAvisos: av.length });
      }
    };
  }

  async function modelo(nome) {
    if (!modelos[nome]) {
      const r = await fetch('telas/' + nome + '.html');
      if (!r.ok) throw new Error('Não achei a tela ' + nome + '.');
      modelos[nome] = window.DC.preparar(await r.text());
    }
    return modelos[nome];
  }

  async function mostrarTela(nome) {
    const D = window.CIA_DADOS;
    if (logica) {
      comum = { v: logica.state.v, t: logica.state.t, k: logica.state.k, a: logica.state.a, b: logica.state.b };
      if (nomeTela === 'demonstrativo') extraDemo = { ab: logica.state.ab, pct: logica.state.pct };
    }
    const k = mesPadrao(D);
    const base = comum || { v: 'G', t: 'M', k: k, a: k, b: k };
    const estado = Object.assign(TELAS_APP[nome].padrao(k), nome === 'demonstrativo' ? extraDemo : null, ajustar(base, D));
    const m = await modelo(nome);
    so('tela');
    logica = window.DC.montar($('tela'), m, comExtras(window.TELAS[nome]), { estado: estado });
    nomeTela = nome;
    document.title = 'Cia Group · ' + TELAS_APP[nome].titulo;
  }

  function rota() {
    const h = location.hash.replace('#', '');
    return h === 'fechamento' || h === 'demonstrativo' || h === 'instalar' ? h : 'resultado';
  }

  async function abrirRota() {
    const r = rota();
    if (r === 'instalar') return mostrarInstalar();
    if (!sessao()) return mostrarEntrada();
    if (!window.CIA_DADOS) return;  // os números ainda estão chegando
    const trocou = nomeTela !== r;
    await mostrarTela(r);
    if (trocou) window.scrollTo(0, 0);
  }

  function usarDados(d, antigo) {
    const mudouMeses = !window.CIA_DADOS || window.CIA_DADOS.ml.join() !== d.ml.join();
    window.CIA_DADOS = d;
    faixa(antigo ? 'Sem conexão com o servidor. Mostrando os números carregados em ' + ((d.leitura && d.leitura.em) || 'outra data') + '.' : '');
    const r = rota();
    if (r === 'instalar') return;
    if (logica && nomeTela === r && !mudouMeses) logica.__desenhar();
    else mostrarTela(r);
  }

  async function carregar() {
    if (!sessao()) return mostrarEntrada();
    const velho = window.CIA_DADOS || guardado();
    if (!window.CIA_DADOS && velho) usarDados(velho, false);
    if (!window.CIA_DADOS && rota() !== 'instalar') so('carregando');
    try {
      const r = await chamar({ acao: 'dados', token: sessao() });
      if (!r.ok) {
        if (r.sessao === false) {
          limpar();
          faixa('');
          return mostrarEntrada(r.erro);
        }
        throw new Error(r.erro || 'O servidor não devolveu os números.');
      }
      delete r.ok;
      ultimaCarga = Date.now();
      guardar(r);
      usarDados(r, false);
    } catch (err) {
      if (velho) {
        usarDados(velho, true);
      } else {
        so('falha');
        $('falha-texto').textContent = 'Não foi possível carregar os números. ' + (err && err.name === 'AbortError' ? 'O servidor demorou demais para responder.' : (err && err.message) || '');
      }
    }
  }

  function sair() {
    limpar();
    faixa('');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    mostrarEntrada();
  }

  function abrirAvisos() {
    const lista = $('avisos-lista');
    const av = (window.CIA_DADOS && window.CIA_DADOS.avisos) || [];
    lista.replaceChildren(...av.map((t) => { const li = document.createElement('li'); li.textContent = t; return li; }));
    const dlg = $('avisos');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }

  /* ── Eventos ── */
  $('form-entrada').addEventListener('submit', async (e) => {
    e.preventDefault();
    const usuario = $('usuario').value.trim(), senha = $('senha').value;
    if (!API_OK) return erroEntrada('Falta configurar o endereço do servidor no arquivo config.js.');
    if (!usuario || !senha) return erroEntrada('Preencha usuário e senha.');
    erroEntrada('');
    $('entrar').disabled = true;
    $('entrar').textContent = 'Entrando…';
    try {
      const r = await chamar({ acao: 'entrar', usuario: usuario, senha: senha, aparelho: aparelho() });
      if (!r.ok) return erroEntrada(r.erro || 'Não foi possível entrar.');
      localStorage.setItem(K_SESSAO, r.token);
      $('senha').value = '';
      if (rota() === 'instalar') history.replaceState(null, '', location.pathname + location.search);
      await carregar();
    } catch (err) {
      erroEntrada('Sem conexão com o servidor. Confira a internet e tente de novo.');
    } finally {
      $('entrar').disabled = false;
      $('entrar').textContent = 'Entrar';
    }
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const h = a.getAttribute('href');
    if (h === '#avisos') { e.preventDefault(); abrirAvisos(); }
    else if (h === '#sair') { e.preventDefault(); sair(); }
    else if (h === '#instalar' && instalador) {
      e.preventDefault();
      instalador.prompt();
      instalador.userChoice.finally(() => { instalador = null; });
    } else if (a.id === 'instalar-voltar' && !sessao()) {
      e.preventDefault();
      history.replaceState(null, '', location.pathname + location.search);
      mostrarEntrada();
    }
  });

  $('instalar-agora').addEventListener('click', () => {
    if (!instalador) return;
    instalador.prompt();
    instalador.userChoice.finally(() => { instalador = null; $('instalar-agora').hidden = true; });
  });
  $('avisos-fechar').addEventListener('click', () => $('avisos').close());
  $('avisos').addEventListener('click', (e) => { if (e.target === $('avisos')) $('avisos').close(); });
  $('falha-tentar').addEventListener('click', () => carregar());
  $('faixa-tentar').addEventListener('click', () => carregar());
  window.addEventListener('hashchange', abrirRota);
  // Esc fecha a janela de composição do fechamento.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && logica && logica.state.cp && !$('avisos').open) logica.setState({ cp: null });
  });
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    instalador = e;
    if (!$('instalar').hidden) $('instalar-agora').hidden = false;
  });
  window.addEventListener('online', () => { if (sessao()) carregar(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && sessao() && Date.now() - ultimaCarga > 10 * 60000) carregar();
  });

  if ('serviceWorker' in navigator && window.isSecureContext) {
    // Quando sai uma versão nova do site, o aparelho troca para ela e a página recarrega uma vez,
    // sozinha. Assim ninguém fica com o programa antigo misturado com telas novas.
    let temControlador = !!navigator.serviceWorker.controller, recarregando = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!temControlador) { temControlador = true; return; }   // primeira visita: só passou a guardar os arquivos
      if (recarregando) return;
      recarregando = true;
      location.reload();
    });
    navigator.serviceWorker.register('sw.js').then((reg) => {
      // Procura versão nova sempre que o aplicativo volta para a frente e, aberto, a cada hora.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      setInterval(() => reg.update().catch(() => {}), 3600000);
    }).catch(() => {});
  }

  /* ── Início ── */
  if (rota() === 'instalar') mostrarInstalar();
  if (sessao()) carregar();
  else if (rota() !== 'instalar') mostrarEntrada();
})();
