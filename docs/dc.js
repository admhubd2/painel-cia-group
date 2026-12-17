/*
 * Motor das telas do painel.
 *
 * Cada tela tem um modelo em HTML (pasta telas/) e uma lógica em JavaScript. O modelo usa:
 *   {{ caminho }}                         valor vindo da lógica (texto ou atributo)
 *   <sc-for list="{{ lista }}" as="x">     repete o conteúdo para cada item da lista
 *   <sc-if value="{{ condicao }}">         mostra o conteúdo só se a condição for verdadeira
 *   onClick="{{ funcao }}"                 liga um clique (também onMouseEnter, onMouseMove, onMouseLeave)
 * A lógica é uma classe com renderVals(), que devolve os valores, e setState(), que redesenha a tela.
 */
(function () {
  'use strict';

  class DCLogic {
    constructor(props) {
      this.props = props || {};
      this.state = {};
    }

    setState(parte) {
      const mudou = Object.keys(parte).some((k) => !igual(this.state[k], parte[k]));
      if (!mudou) return;
      this.state = Object.assign({}, this.state, parte);
      if (this.__agendar) this.__agendar();
    }
  }

  function igual(a, b) {
    if (a === b) return true;
    if (a && b && typeof a === 'object' && typeof b === 'object') return JSON.stringify(a) === JSON.stringify(b);
    return false;
  }

  // <sc-for> e <sc-if> viram <template>, o único elemento que o navegador aceita dentro de tabelas.
  function preparar(html) {
    const t = document.createElement('template');
    t.innerHTML = html
      .replace(/<sc-for\b([^>]*)>/g, (m, at) => {
        const lista = /list="\{\{\s*([\w.]+)\s*\}\}"/.exec(at), nome = /as="(\w+)"/.exec(at);
        if (!lista || !nome) throw new Error('sc-for sem list ou as: ' + m);
        return '<template data-sc="for" data-list="' + lista[1] + '" data-as="' + nome[1] + '">';
      })
      .replace(/<\/sc-for>/g, '</template>')
      .replace(/<sc-if\b([^>]*)>/g, (m, at) => {
        const valor = /value="\{\{\s*([\w.]+)\s*\}\}"/.exec(at);
        if (!valor) throw new Error('sc-if sem value: ' + m);
        return '<template data-sc="if" data-value="' + valor[1] + '">';
      })
      .replace(/<\/sc-if>/g, '</template>');
    return t.content;
  }

  const BURACO = /\{\{\s*([\w.]+)\s*\}\}/g;
  const EVENTOS = { onclick: 'click', onmouseenter: 'mouseenter', onmousemove: 'mousemove', onmouseleave: 'mouseleave',
    onchange: 'change', oninput: 'input', onkeydown: 'keydown', onfocus: 'focus', onblur: 'blur' };

  function busca(escopo, caminho) {
    const partes = caminho.split('.');
    let v = escopo[partes[0]];
    for (let i = 1; i < partes.length && v != null; i++) v = v[partes[i]];
    return v;
  }

  function preencher(texto, escopo) {
    return texto.replace(BURACO, (m, c) => {
      const v = busca(escopo, c);
      return v == null ? '' : String(v);
    });
  }

  function construir(no, escopo, destino) {
    if (no.nodeType === 3) {
      destino.appendChild(document.createTextNode(no.data.indexOf('{{') >= 0 ? preencher(no.data, escopo) : no.data));
      return;
    }
    if (no.nodeType !== 1) return;
    const filhos = no.localName === 'template' && no.content ? no.content.childNodes : no.childNodes;
    if (no.localName === 'template' && no.hasAttribute('data-sc')) {
      if (no.getAttribute('data-sc') === 'for') {
        const lista = busca(escopo, no.getAttribute('data-list')) || [];
        const nome = no.getAttribute('data-as');
        lista.forEach((item) => {
          const e = Object.create(escopo);
          e[nome] = item;
          for (const f of filhos) construir(f, e, destino);
        });
      } else if (busca(escopo, no.getAttribute('data-value'))) {
        for (const f of filhos) construir(f, escopo, destino);
      }
      return;
    }
    const el = document.createElementNS(no.namespaceURI, no.localName);
    for (const at of Array.from(no.attributes)) {
      if (at.name.indexOf('hint-') === 0) continue;
      const ev = EVENTOS[at.name.toLowerCase()];
      if (ev) {
        const m = /^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/.exec(at.value);
        const fn = m && busca(escopo, m[1]);
        if (typeof fn === 'function') el.addEventListener(ev, fn);
        continue;
      }
      const valor = at.value.indexOf('{{') >= 0 ? preencher(at.value, escopo) : at.value;
      if (at.namespaceURI) el.setAttributeNS(at.namespaceURI, at.name, valor);
      else el.setAttribute(at.name, valor);
    }
    for (const f of filhos) construir(f, escopo, el);
    destino.appendChild(el);
  }

  // Guarda onde estava o foco do teclado para devolvê-lo depois de redesenhar.
  function caminhoDoFoco(raiz) {
    const a = document.activeElement;
    if (!a || a === raiz || !raiz.contains(a)) return null;
    const p = [];
    for (let n = a; n && n !== raiz; n = n.parentNode) p.unshift(Array.prototype.indexOf.call(n.parentNode.childNodes, n));
    return p;
  }

  function devolverFoco(raiz, p) {
    if (!p) return;
    let n = raiz;
    for (const i of p) n = n && n.childNodes[i];
    if (n && typeof n.focus === 'function') n.focus({ preventScroll: true });
  }

  // Monta uma tela dentro de "raiz" e devolve a lógica (para ler o estado ou redesenhar).
  function montar(raiz, modelo, Logica, props) {
    const frag = typeof modelo === 'string' ? preparar(modelo) : modelo;
    const logica = new Logica(props);
    let pendente = false;
    const desenhar = () => {
      pendente = false;
      const foco = caminhoDoFoco(raiz);
      const vals = logica.renderVals();
      const novo = document.createDocumentFragment();
      for (const f of frag.childNodes) construir(f, vals, novo);
      raiz.replaceChildren(novo);
      devolverFoco(raiz, foco);
    };
    logica.__agendar = () => {
      if (!pendente) {
        pendente = true;
        queueMicrotask(desenhar);
      }
    };
    logica.__desenhar = desenhar;
    desenhar();
    return logica;
  }

  window.DCLogic = DCLogic;
  window.DC = { montar, preparar };
})();
