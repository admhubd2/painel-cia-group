/**
 * Painel Cia Group · servidor do aplicativo (Google Apps Script)
 *
 * O que este arquivo faz:
 *   1. confere o usuário e a senha da diretoria (a senha fica só nas Propriedades do script);
 *   2. lê, SEM ALTERAR, a planilha do fluxo de caixa e a planilha do demonstrativo do Pacto;
 *   3. devolve os números ao aplicativo, com avisos quando a planilha tem algo fora do padrão.
 *
 * O projeto só tem permissão de LEITURA nas planilhas (veja appsscript.json): ele não consegue
 * gravar nada nelas, nem por engano. Por isso a leitura usa o serviço "Google Sheets API" (Sheets),
 * que funciona com permissão só de leitura; ele já vem ligado pelo appsscript.json.
 *
 * Propriedades do script (Configurações do projeto → Propriedades do script):
 *   USUARIO     nome de usuário único da diretoria, por exemplo: diretoria
 *   SENHA_NOVA  escreva aqui a senha nova. No próximo acesso (ou ao rodar a função configurarSenha)
 *               o servidor guarda só um código da senha e APAGA esta propriedade.
 *               Trocar a senha desconecta todo mundo.
 *   O servidor cria sozinho: SENHA_HASH, SENHA_SAL e SEGREDO_SESSAO. Não mexa nessas três.
 *
 * Bloqueio por senha errada (ajustável sem mexer no código nem publicar de novo: basta criar a
 * propriedade com o número desejado; sem a propriedade, vale o número de CONFIG abaixo):
 *   TENTATIVAS_POR_APARELHO  erros seguidos num aparelho antes de bloquear SÓ aquele aparelho
 *   MINUTOS_BLOQUEIO         quanto tempo o aparelho fica bloqueado depois do último erro
 *   LIMITE_GERAL_POR_HORA    total de erros de todos os aparelhos numa hora antes de bloquear novas
 *                            entradas até a hora seguinte (proteção contra quem tenta adivinhar a senha)
 *   DIAS_SESSAO              depois de quantos dias o aplicativo pede a senha de novo
 * Quem já entrou continua usando normalmente durante qualquer bloqueio: o bloqueio vale só para entrar.
 */

const VERSAO = '1.1.0';

const CONFIG = {
  // Identificadores das planilhas (o pedaço entre /d/ e /edit no endereço da planilha).
  PLANILHA_FLUXO: '1LMr5_OacpU5JoRIRIYrLwDExwae-3xqa3vKC6sNXksI',
  PLANILHA_DEMONSTRATIVO: '1UUVsRtlwSJagorCYjQ1W8A_XsPRHkofJUB2WVta_yaM',
  FUSO: 'America/Recife',
  DIAS_SESSAO: 7,                // depois disso o aplicativo pede a senha de novo
  TENTATIVAS_POR_APARELHO: 5,    // erros seguidos num aparelho antes de bloquear só aquele aparelho
  MINUTOS_BLOQUEIO: 15,          // tempo de bloqueio do aparelho, contado do último erro
  LIMITE_GERAL_POR_HORA: 40,     // erros somando todos os aparelhos numa hora; passou disso, ninguém novo entra até a hora seguinte
  MINUTOS_CACHE: 360       // os números ficam guardados até a planilha mudar (ou por 6 horas)
};

// Colunas da planilha do fluxo, procuradas pelo nome (não pela posição).
const UNIDADES_FLUXO = { G: 'Grupo Cia', AC: 'Cia Caxangá', LR: 'Cia Espinheiro', CF: 'Cia Casa Forte', BX: 'Ciabox' };
// Abas da planilha do demonstrativo.
const ABAS_DEMONSTRATIVO = { AC: 'Caxangá', LR: 'Espinheiro', CF: 'Casa Forte', BX: 'Ciabox' };
const ABA_CLASSIFICACOES = 'Classificações';
const NOME_UNIDADE = { G: 'Cia Group', AC: 'Caxangá', LR: 'Espinheiro', CF: 'Casa Forte', BX: 'Ciabox' };
const UNIDADES = ['AC', 'LR', 'CF', 'BX'];

// Contas por instituição, na ordem que o aplicativo usa (posições 8 a 19 de cada mês).
const CONTAS = ['cc_bradesco', 'cc_bb', 'cc_cef', 'cc_bnb', 'cc_adm', 'cc_stone', 'ap_bradesco', 'ap_cef',
  'ti_bnb', 'ti_capitalizacao', 'ti_fundo_imob', 'ti_bb'];
// Nomes das linhas de banco dentro de cada bloco (C/C e Caixa, Aplicação, Título e Garantia).
const BANCOS = {
  'bradesco': 'bradesco', 'banco do brasil': 'bb', 'bb': 'bb', 'cef': 'cef', 'c.e.f': 'cef', 'c.e.f.': 'cef',
  'caixa economica': 'cef', 'bnb': 'bnb', 'itau': 'itau', 'adm': 'adm', 'conta stone': 'stone', 'stone': 'stone',
  'conta ifood': 'ifood', 'ifood': 'ifood', 'capitalizacao': 'capitalizacao', 'fundo imobiliario': 'fundo_imob'
};
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// Nomes das contas do Pacto como aparecem no aplicativo.
const NOMES_CONTA = {
  'atividades aquaticas': 'Atividades aquáticas', 'atividades terrestres': 'Atividades terrestres',
  'planos especiais': 'Planos especiais', 'natação mgb': 'Natação', 'quitação de cancelamento': 'Quitação de cancelamento',
  'alugueis': 'Aluguéis', 'servico tomado': 'Serviço tomado', 'avaliação física': 'Avaliação física',
  'taxa personal': 'Taxa personal', 'avaliação nutricional': 'Avaliação nutricional',
  'rendimento tributáveis': 'Rendimentos tributáveis', 'rendimento não tributáveis': 'Rendimentos não tributáveis',
  'venda de imobilizado': 'Venda de imobilizado', 'apórtes sócios': 'Aporte de sócios',
  'não informado plano de conta': 'Sem plano de contas no Pacto', 'receitas operacionais': 'Receitas operacionais',
  'conta transitoria (embolso)': 'Conta transitória (embolso)', 'conta transitoria (desembolso)': 'Conta transitória (desembolso)',
  'emprestimos bancários': 'Empréstimos bancários', 'parcela emprestimo': 'Parcela de empréstimo',
  'emprestimos bancários-amortização (juros)': 'Empréstimos bancários: juros', 'distribuição de lucros': 'Distribuição de lucros',
  'aquisição máquinas e equipamentos - àrea técnica': 'Aquisição de máquinas e equipamentos (área técnica)',
  'aquisição móveis, utensílios, eletro': 'Aquisição de móveis, utensílios e eletros',
  'aquisição edifícios e instalações': 'Aquisição de edifícios e instalações', 'reforma/ampliação': 'Reforma e ampliação',
  'implantação e consultoria empresarial': 'Implantação e consultoria empresarial',
  'investimento em nova(s) unidade(s)': 'Investimento em nova unidade', 'emprestimos a terceiros': 'Empréstimos a terceiros',
  'emprestimo a socios': 'Empréstimo a sócios', 'emprestimo terceiros': 'Empréstimo de terceiros',
  'emprestimos terceiros': 'Empréstimos de terceiros', 'doação (fundo apoia-se)': 'Doação (fundo apoia-se)',
  'aporte socios': 'Aporte de sócios (devolução)', 'parcela': 'Parcela', 'energia solar': 'Energia solar'
};


/* ───────────────────────────── Entrada do aplicativo ───────────────────────────── */

function doGet() {
  return json_({ ok: true, servico: 'Painel Cia Group', versao: VERSAO });
}

function doPost(e) {
  let pedido;
  try {
    pedido = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, erro: 'Pedido inválido.' });
  }
  try {
    if (pedido.acao === 'entrar') return json_(entrar_(pedido.usuario, pedido.senha, pedido.aparelho));
    if (pedido.acao === 'dados') return json_(dados_(pedido.token, pedido.recarregar === true));
    return json_({ ok: false, erro: 'Ação desconhecida.' });
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, erro: 'O servidor não conseguiu ler as planilhas agora. Tente de novo em alguns minutos.' });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}


/* ───────────────────────────── Usuário, senha e sessão ───────────────────────────── */

// Um erro bloqueia só o aparelho de quem errou. Um limite geral por hora protege contra quem
// tenta adivinhar a senha trocando de aparelho.
function entrar_(usuario, senha, aparelho) {
  const props = PropertiesService.getScriptProperties();
  aplicarSenhaNova_(props);
  const p = props.getProperties();
  if (!p.USUARIO || !p.SENHA_HASH || !p.SENHA_SAL || !p.SEGREDO_SESSAO) {
    return { ok: false, erro: 'O acesso ainda não foi configurado. Fale com o responsável pelo aplicativo.' };
  }
  const limAparelho = ajuste_(p, 'TENTATIVAS_POR_APARELHO'), minutos = ajuste_(p, 'MINUTOS_BLOQUEIO');
  const limGeral = ajuste_(p, 'LIMITE_GERAL_POR_HORA');
  const cache = CacheService.getScriptCache();
  const idAparelho = String(aparelho || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'sem-identificacao';
  const chaveAparelho = 'falhas_ap_' + idAparelho;
  const hora = Math.floor(Date.now() / 3600000), chaveGeral = 'falhas_geral_' + hora;
  const falhasAparelho = Number(cache.get(chaveAparelho) || 0), falhasGeral = Number(cache.get(chaveGeral) || 0);
  if (falhasGeral >= limGeral) {
    const faltam = Math.max(1, Math.ceil(((hora + 1) * 3600000 - Date.now()) / 60000));
    return { ok: false, erro: 'Houve muitas tentativas erradas no painel na última hora. A entrada volta em até ' + faltam +
      ' minutos. Quem já está conectado continua usando normalmente.' };
  }
  if (falhasAparelho >= limAparelho) {
    return { ok: false, erro: 'Muitas tentativas erradas neste aparelho. Espere ' + minutos + ' minutos e tente de novo.' };
  }
  const usuarioOk = iguais_(simples_(usuario), simples_(p.USUARIO));
  const senhaOk = iguais_(hashSenha_(String(senha == null ? '' : senha).trim(), p.SENHA_SAL), p.SENHA_HASH);
  if (!usuarioOk || !senhaOk) {
    cache.put(chaveAparelho, String(falhasAparelho + 1), minutos * 60);
    cache.put(chaveGeral, String(falhasGeral + 1), 7200);
    Utilities.sleep(800);
    const restam = limAparelho - falhasAparelho - 1;
    return { ok: false, erro: 'Usuário ou senha incorretos.' + (restam > 0 && restam <= 2 ? ' Restam ' + restam + (restam === 1 ? ' tentativa' : ' tentativas') + ' neste aparelho.' : '') };
  }
  cache.remove(chaveAparelho);
  const dias = ajuste_(p, 'DIAS_SESSAO');
  return { ok: true, token: criarToken_(p.SEGREDO_SESSAO, dias), dias: dias };
}

// Número ajustável: a propriedade do script com esse nome, se for um número inteiro maior que zero; senão, o de CONFIG.
function ajuste_(props, nome) {
  const v = Number(String(props[nome] == null ? '' : props[nome]).trim());
  return Number.isInteger(v) && v > 0 ? v : CONFIG[nome];
}

// Se a propriedade SENHA_NOVA existir, guarda o código dela e apaga a senha escrita.
function aplicarSenhaNova_(props) {
  if (!props.getProperty('SENHA_NOVA')) return false;
  const trava = LockService.getScriptLock();
  trava.waitLock(15000);
  try {
    const nova = props.getProperty('SENHA_NOVA');
    if (!nova) return false;
    const sal = Utilities.getUuid();
    props.setProperties({
      SENHA_SAL: sal,
      SENHA_HASH: hashSenha_(String(nova).trim(), sal),
      SEGREDO_SESSAO: Utilities.getUuid() + Utilities.getUuid()   // segredo novo: todas as sessões antigas caem
    });
    props.deleteProperty('SENHA_NOVA');
    return true;
  } finally {
    trava.releaseLock();
  }
}

function hashSenha_(senha, sal) {
  let h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + '|' + senha, Utilities.Charset.UTF_8);
  for (let i = 0; i < 1000; i++) h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h);
  return h.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function criarToken_(segredo, dias) {
  const corpo = Utilities.base64EncodeWebSafe(JSON.stringify({ exp: Date.now() + (dias || CONFIG.DIAS_SESSAO) * 86400000 }));
  return corpo + '.' + assinar_(corpo, segredo);
}

function assinar_(corpo, segredo) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(corpo, segredo));
}

function tokenValido_(token) {
  if (typeof token !== 'string' || token.split('.').length !== 2) return false;
  const segredo = PropertiesService.getScriptProperties().getProperty('SEGREDO_SESSAO');
  if (!segredo) return false;
  const partes = token.split('.');
  if (!iguais_(assinar_(partes[0], segredo), partes[1])) return false;
  try {
    const d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(partes[0])).getDataAsString());
    return typeof d.exp === 'number' && d.exp > Date.now();
  } catch (err) {
    return false;
  }
}

// Comparação que leva o mesmo tempo acerte ou erre (não entrega pistas da senha).
function iguais_(a, b) {
  a = String(a); b = String(b);
  let dif = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) dif |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return dif === 0;
}


/* ───────────────────────────── Dados ───────────────────────────── */

function dados_(token, recarregar) {
  if (!tokenValido_(token)) return { ok: false, sessao: false, erro: 'Sua sessão terminou. Entre de novo.' };
  return Object.assign({ ok: true }, lerComCache_(recarregar));
}

// Os números ficam guardados enquanto as duas planilhas não mudam.
function lerComCache_(recarregar) {
  const t1 = DriveApp.getFileById(CONFIG.PLANILHA_FLUXO).getLastUpdated();
  const t2 = DriveApp.getFileById(CONFIG.PLANILHA_DEMONSTRATIVO).getLastUpdated();
  const chave = 'dados_' + VERSAO + '_' + t1.getTime() + '_' + t2.getTime();
  const cache = CacheService.getScriptCache();
  if (!recarregar) {
    const guardado = cacheLer_(cache, chave);
    if (guardado) return JSON.parse(guardado);
  }
  const d = lerTudo_();
  d.leitura = { fluxo: dataHora_(t1), demonstrativo: dataHora_(t2), em: dataHora_(new Date()) };
  try {
    cacheGravar_(cache, chave, JSON.stringify(d));
  } catch (err) {
    console.warn('cache não gravado: ' + err);
  }
  return d;
}

function lerTudo_() {
  const avisos = [];
  const fluxo = lerFluxo_(avisos);
  const dem = lerDemonstrativo_(fluxo.mi, avisos);
  return { ml: fluxo.ml, mi: fluxo.mi, mes: fluxo.mes, fech: dem.fech, demo: dem.demo, avisos: avisos.slice(0, 80) };
}

// O cache do Apps Script guarda no máximo 100 KB por item: o texto vai em pedaços.
function cacheGravar_(cache, chave, texto) {
  const tam = 50000, itens = {}, n = Math.ceil(texto.length / tam);
  for (let i = 0; i < n; i++) itens[chave + '_' + i] = texto.substr(i * tam, tam);
  itens[chave] = String(n);
  cache.putAll(itens, CONFIG.MINUTOS_CACHE * 60);
}

function cacheLer_(cache, chave) {
  const n = Number(cache.get(chave) || 0);
  if (!n) return null;
  const chaves = [];
  for (let i = 0; i < n; i++) chaves.push(chave + '_' + i);
  const partes = cache.getAll(chaves);
  let texto = '';
  for (let i = 0; i < chaves.length; i++) {
    if (partes[chaves[i]] == null) return null;
    texto += partes[chaves[i]];
  }
  return texto;
}


/* ───────────────────────────── Planilha do fluxo de caixa ───────────────────────────── */

function lerFluxo_(avisos) {
  let abas = [];
  nomesDasAbas_(CONFIG.PLANILHA_FLUXO).forEach(function (titulo) {
    const m = /^fluxo\s+(\d{2})(\d{4})$/i.exec(titulo.trim());
    if (m && +m[1] >= 1 && +m[1] <= 12) abas.push({ titulo: titulo, nome: titulo.trim(), mes: +m[1], ano: +m[2], seq: +m[2] * 12 + +m[1] - 1 });
  });
  if (!abas.length) throw new Error('Nenhuma aba "Fluxo MMAAAA" na planilha do fluxo.');
  abas.sort(function (x, y) { return x.seq - y.seq; });
  abas = abas.filter(function (a, i) {
    if (i > 0 && abas[i - 1].seq === a.seq) {
      avisos.push('Fluxo: há duas abas para o mesmo mês (' + abas[i - 1].titulo + ' e ' + a.titulo + '). O painel usou a primeira.');
      return false;
    }
    return true;
  });
  // Usa a sequência de meses seguidos que termina no mês mais recente.
  let ini = abas.length - 1;
  while (ini > 0 && abas[ini].seq - abas[ini - 1].seq === 1) ini--;
  if (ini > 0) {
    avisos.push('Fluxo: falta a aba do mês anterior a ' + abas[ini].nome + '. O painel mostra só a partir de ' +
      MESES[abas[ini].mes - 1] + '/' + String(abas[ini].ano).slice(2) + '.');
  }
  const ml = [], mi = [], mes = [];
  const usadas = abas.slice(ini);
  const grades = lerIntervalos_(CONFIG.PLANILHA_FLUXO, usadas.map(function (a) { return intervalo_(a.titulo, 'A1:AN150'); }));
  usadas.forEach(function (a, i) {
    ml.push(MESES[a.mes - 1] + '/' + String(a.ano).slice(2));
    mi.push([a.ano, a.mes]);
    mes.push(montarMes_(lerAbaFluxo_(grades[i] || [], a.nome, avisos), a.nome, avisos));
  });
  for (let i = 1; i < mes.length; i++) {
    UNIDADES.forEach(function (u) {
      const ant = mes[i - 1][u][1], agora = mes[i][u][0];
      if (Math.abs(agora - ant) > 0.02) {
        avisos.push(ml[i] + ' · ' + NOME_UNIDADE[u] + ': o saldo anterior (' + brl_(agora) + ') não é igual ao saldo atual de ' +
          ml[i - 1] + ' (' + brl_(ant) + ').');
      }
    });
  }
  return { ml: ml, mi: mi, mes: mes };
}

// Lê uma aba "Fluxo MMAAAA": acha a linha com os nomes das unidades e cada linha pelo rótulo da coluna A.
function lerAbaFluxo_(v, nome, avisos) {
  const nl = v.length;
  if (nl < 2) {
    avisos.push(nome + ': aba vazia.');
    return {};
  }
  let cab = -1;
  for (let r = 0; r < Math.min(nl, 25) && cab < 0; r++) {
    if ((v[r] || []).some(function (c) { return simples_(c) === 'grupo cia'; })) cab = r;
  }
  if (cab < 0) {
    avisos.push(nome + ': não achei a linha com os nomes das unidades (Grupo Cia, Cia Caxangá...).');
    return {};
  }
  const col = {};
  v[cab].forEach(function (c, j) {
    const n = simples_(c);
    Object.keys(UNIDADES_FLUXO).forEach(function (u) {
      if (col[u] == null && n === simples_(UNIDADES_FLUXO[u])) col[u] = j;
    });
  });
  Object.keys(UNIDADES_FLUXO).forEach(function (u) {
    if (col[u] == null) avisos.push(nome + ': não achei a coluna "' + UNIDADES_FLUXO[u] + '".');
  });
  const linhas = {};
  let bloco = '';
  for (let r = cab + 1; r < nl; r++) {
    const linha = v[r] || [];
    const rot = simples_(linha[0]);
    if (!rot) continue;
    if (rot.indexOf('projecao') === 0) break;
    let k = null;
    if (rot === 'saldo anterior') k = 'saldo_anterior';
    else if (rot === 'saldo atual') k = 'saldo_atual';
    else if (rot === 'resultado') k = 'resultado';
    else if (rot.indexOf('previsto') === 0) k = 'previsto';
    else if (rot.indexOf('resultado s/') === 0 || rot.indexOf('resultado sem') === 0) k = 'res_sem_retirada';
    else if (rot.indexOf('c/c') === 0 || rot.indexOf('conta corrente') === 0) { bloco = 'cc'; k = 'cc'; }
    else if (rot.indexOf('aplicac') === 0) { bloco = 'ap'; k = 'aplic'; }
    else if (rot.indexOf('titulo') === 0) { bloco = 'ti'; k = 'titulos'; }
    else if (bloco && BANCOS[rot]) k = bloco + '_' + BANCOS[rot];
    if (!k || linhas[k]) continue;
    linhas[k] = {};
    Object.keys(col).forEach(function (u) {
      const x = numero_(linha[col[u]]);
      if (x.erro) avisos.push(nome + ' · ' + String(linha[0]).trim() + ' · ' + UNIDADES_FLUXO[u] + ': ' + x.erro + '.');
      linhas[k][u] = x.v;
    });
  }
  return linhas;
}

// Monta o mês no formato do aplicativo: para cada unidade, uma lista com
// [0] saldo anterior, [1] saldo atual, [2] resultado, [3] resultado sem retirada, [4] previsto (só Ciabox),
// [5] C/C e caixa, [6] aplicação, [7] título e garantia, [8..19] contas na ordem de CONTAS.
function montarMes_(L, nome, avisos) {
  const val = function (k, u) {
    const x = L[k] && L[k][u];
    return typeof x === 'number' && isFinite(x) ? x : null;
  };
  const obrig = function (k, u, rot) {
    const x = val(k, u);
    if (x === null) {
      avisos.push(nome + ' · ' + NOME_UNIDADE[u] + ': a linha "' + rot + '" está vazia ou com erro; o painel usou zero.');
      return 0;
    }
    return x;
  };
  const mes = {};
  UNIDADES.forEach(function (u) {
    let rsr = val('res_sem_retirada', u);
    rsr = rsr === null || Math.abs(rsr) < 0.005 ? null : r2_(rsr);
    const prev = u === 'BX' && val('previsto', u) !== null ? r2_(val('previsto', u)) : null;
    mes[u] = [r2_(obrig('saldo_anterior', u, 'Saldo Anterior')), r2_(obrig('saldo_atual', u, 'Saldo Atual')),
      r2_(obrig('resultado', u, 'Resultado')), rsr, prev,
      r2_(val('cc', u) || 0), r2_(val('aplic', u) || 0), r2_(val('titulos', u) || 0)]
      .concat(CONTAS.map(function (k) { return r2_(val(k, u) || 0); }));
  });
  // O total do grupo é a soma das três unidades (a planilha às vezes traz o total incompleto).
  const soma = function (i) { return r2_(mes.AC[i] + mes.LR[i] + mes.CF[i]); };
  let grsr = val('res_sem_retirada', 'G');
  grsr = grsr === null || Math.abs(grsr) < 0.005 ? null : r2_(grsr);
  const g = [soma(0), soma(1), soma(2), grsr, null];
  for (let i = 5; i < 20; i++) g.push(soma(i));
  mes.G = g;
  [['saldo_anterior', 0, 'Saldo Anterior'], ['saldo_atual', 1, 'Saldo Atual'], ['resultado', 2, 'Resultado'],
    ['cc', 5, 'C/C e Caixa'], ['aplic', 6, 'Aplicação'], ['titulos', 7, 'Título e Garantia']].forEach(function (q) {
    const pg = val(q[0], 'G');
    if (pg !== null && Math.abs(pg - g[q[1]]) > 0.02) {
      avisos.push(nome + ': o total "' + q[2] + '" do Grupo Cia na planilha (' + brl_(pg) + ') é diferente da soma de Caxangá, Espinheiro e Casa Forte (' +
        brl_(g[q[1]]) + '). O painel usa a soma.');
    }
  });
  UNIDADES.forEach(function (u) {
    const x = mes[u];
    if (Math.abs(x[1] - x[0] - x[2]) > 0.02) {
      avisos.push(nome + ' · ' + NOME_UNIDADE[u] + ': saldo atual menos saldo anterior não dá o resultado (diferença de ' + brl_(x[1] - x[0] - x[2]) + ').');
    }
    if (Math.abs(x[5] + x[6] + x[7] - x[1]) > 0.02) {
      avisos.push(nome + ' · ' + NOME_UNIDADE[u] + ': C/C, aplicação e títulos somados não dão o saldo atual (diferença de ' + brl_(x[5] + x[6] + x[7] - x[1]) + ').');
    }
    const contas = x.slice(8).reduce(function (s, q) { return s + q; }, 0);
    if (Math.abs(contas - x[1]) > 0.02) {
      avisos.push(nome + ' · ' + NOME_UNIDADE[u] + ': as contas por banco somam ' + brl_(contas) + ' e o saldo atual é ' + brl_(x[1]) +
        '. Pode haver uma conta nova na planilha que o painel ainda não mostra por instituição.');
    }
  });
  return mes;
}


/* ───────────────────────────── Planilha do demonstrativo (Pacto) ───────────────────────────── */

function lerDemonstrativo_(mi, avisos) {
  const id = CONFIG.PLANILHA_DEMONSTRATIVO;
  const existentes = nomesDasAbas_(id);
  const indice = {};
  mi.forEach(function (m, i) { indice[m[0] * 100 + m[1]] = i; });
  const unidades = UNIDADES.filter(function (u) {
    if (existentes.indexOf(ABAS_DEMONSTRATIVO[u]) >= 0) return true;
    avisos.push('Demonstrativo: não achei a aba "' + ABAS_DEMONSTRATIVO[u] + '".');
    return false;
  });
  const temClasses = existentes.indexOf(ABA_CLASSIFICACOES) >= 0;
  const grades = lerIntervalos_(id, unidades.map(function (u) { return intervalo_(ABAS_DEMONSTRATIVO[u], 'A2:D'); })
    .concat(temClasses ? [intervalo_(ABA_CLASSIFICACOES, 'A2:D')] : []));
  const classes = lerClassificacoes_(temClasses ? grades[unidades.length] || [] : null, avisos);
  const F = {}, demo = { nomes: {}, un: {} }, N = mi.length, mesDoNome = {};
  unidades.forEach(function (u, iu) {
    const nomeAba = ABAS_DEMONSTRATIVO[u];
    const v = grades[iu] || [];
    const porMes = {};
    // Tela Demonstrativo: o valor de cada conta como no relatório do Pacto (a conta-mãe já soma as filhas).
    const du = { meses: [], v: {}, te: zeros_(N), ts: zeros_(N), res: zeros_(N) };
    v.forEach(function (r, j) {
      if (r.every(function (c) { return c === '' || c == null; })) return;
      const m = mesDaCelula_(r[0]);
      if (!m) {
        avisos.push('Demonstrativo · ' + nomeAba + ', linha ' + (j + 2) + ': o mês da coluna A não foi reconhecido.');
        return;
      }
      const x = numero_(r[3]);
      if (x.erro) avisos.push('Demonstrativo · ' + nomeAba + ', linha ' + (j + 2) + ': ' + x.erro + '.');
      (porMes[m] = porMes[m] || []).push([texto_(r[1]), texto_(r[2]), x.v]);
    });
    Object.keys(porMes).forEach(function (m) {
      const rot = 'Demonstrativo · ' + nomeAba + ' · ' + MESES[m % 100 - 1] + '/' + String(Math.floor(m / 100)).slice(2);
      const i = indice[m];
      if (i === undefined) {
        avisos.push(rot + ': o mês não existe na planilha do fluxo e ficou de fora.');
        return;
      }
      const x = contasDoMes_(porMes[m], classes, rot, avisos);
      if (!x) return;
      (F[String(i)] = F[String(i)] || {})[u] = x;
      du.meses.push(i);
      porMes[m].forEach(function (l) {
        const cod = l[0], nome = l[1], val = l[2];
        if (val === null) return;
        if (cod) {
          if (!(cod in mesDoNome) || i >= mesDoNome[cod]) { demo.nomes[cod] = nome; mesDoNome[cod] = i; } // vale o nome do mês mais recente
          const arr = du.v[cod] || (du.v[cod] = zeros_(N));
          arr[i] = r2_(arr[i] + val);
        } else if (/^total entrada/i.test(nome)) du.te[i] = r2_(val);
        else if (/^total sa/i.test(nome)) du.ts[i] = r2_(val);
        else if (/^resultado/i.test(nome)) du.res[i] = r2_(val);
      });
    });
    du.meses.sort(function (p, q) { return p - q; });
    Object.keys(du.v).forEach(function (c) {
      if (du.v[c].every(function (q) { return Math.abs(q) < 0.005; })) delete du.v[c];
    });
    demo.un[u] = du;
  });
  return { fech: F, demo: demo };
}

function zeros_(n) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(0);
  return a;
}

function lerClassificacoes_(v, avisos) {
  const out = {};
  if (!v || !v.length) {
    avisos.push('Demonstrativo: não achei a aba "' + ABA_CLASSIFICACOES + '" (ou ela está vazia); as despesas aparecem sem grupo.');
    return out;
  }
  v.forEach(function (r) {
    const cod = texto_(r[0]);
    if (cod) out[cod] = { grupo: texto_(r[2]) || 'Sem grupo', natureza: texto_(r[3]) };
  });
  return out;
}

// Um mês de uma empresa: cada conta entra com o próprio valor (o relatório repete o valor das
// contas-filhas na conta-mãe). Natureza pelo código: 001 e 002 operacional, 003 e 004 investimento,
// 005 e 006 financiamento; retiradas de sócios (002.001.014.002) vão para financiamento;
// 010 (sem plano de contas) é operacional, entrada ou saída pelo sinal.
function contasDoMes_(linhas, classes, rot, avisos) {
  const vals = {}, nomes = {};
  let resultado = null;
  linhas.forEach(function (l) {
    const cod = l[0], nome = l[1], v = l[2];
    if (cod) {
      if (v === null) return;
      if (vals[cod] !== undefined) avisos.push(rot + ': o código ' + cod + ' aparece mais de uma vez; o painel somou as linhas. Confira se o relatório foi colado duas vezes.');
      vals[cod] = (vals[cod] || 0) + v;
      nomes[cod] = nome;
    } else if (/^resultado/i.test(nome)) {
      resultado = v;
    }
  });
  if (resultado === null) {
    avisos.push(rot + ': falta a linha "Resultado(=)" do relatório; o mês ficou de fora.');
    return null;
  }
  const cods = Object.keys(vals).sort();
  const filhas = {};
  cods.forEach(function (c) {
    const k = c.lastIndexOf('.');
    if (k > 0) (filhas[c.slice(0, k)] = filhas[c.slice(0, k)] || []).push(c);
  });
  const x = { ent: [], sai: [], inv_e: [], inv_s: [], fin_e: [], fin_s: [] };
  cods.forEach(function (c) {
    const proprio = r2_(vals[c] - (filhas[c] || []).reduce(function (s, k) { return s + vals[k]; }, 0));
    if (Math.abs(proprio) < 0.005) return;
    const temFilha = cods.some(function (k) { return k.indexOf(c + '.') === 0; });
    const nome = rotuloConta_(c, nomes[c], temFilha);
    let grupo = classes[c] ? classes[c].grupo : null;
    if (!grupo) {
      grupo = 'Sem grupo';
      avisos.push(rot + ': o código ' + c + ' (' + nomes[c] + ') não está na aba Classificações; entrou como "Sem grupo".');
    }
    const topo = c.slice(0, 3);
    if (c === '002.001.014.002') x.fin_s.push([c, nome, r2_(-proprio)]);
    else if (topo === '001' || topo === '008' || (topo === '010' && proprio > 0)) x.ent.push([c, nome, proprio]);
    else if (topo === '002' || topo === '009' || topo === '010') x.sai.push([c, nome, grupo, r2_(-proprio)]);
    else if (topo === '003') x.inv_e.push([c, nome, proprio]);
    else if (topo === '004') x.inv_s.push([c, nome, r2_(-proprio)]);
    else if (topo === '005') x.fin_e.push([c, nome, proprio]);
    else if (topo === '006') x.fin_s.push([c, nome, r2_(-proprio)]);
    else {
      avisos.push(rot + ': o código ' + c + ' está fora dos grupos conhecidos (001 a 010); entrou como saída operacional.');
      x.sai.push([c, nome, grupo, r2_(-proprio)]);
    }
  });
  const soma = function (k, i) { return x[k].reduce(function (s, l) { return s + l[i]; }, 0); };
  const calc = r2_(soma('ent', 2) - soma('sai', 3) + soma('inv_e', 2) - soma('inv_s', 2) + soma('fin_e', 2) - soma('fin_s', 2));
  if (Math.abs(calc - resultado) >= 0.02) {
    avisos.push(rot + ': a soma das contas (' + brl_(calc) + ') não fecha com o Resultado(=) do relatório (' + brl_(resultado) +
      '). Confira se o relatório foi colado inteiro.');
  }
  x.res = r2_(resultado);
  return x;
}

function rotuloConta_(cod, nome, temFilha) {
  let n = String(nome).split(/\s+/).filter(String).join(' ');
  if (n === n.toUpperCase() && n !== n.toLowerCase()) n = n.charAt(0) + n.slice(1).toLowerCase();
  n = (NOMES_CONTA[n.toLowerCase()] || n).replace('Àrea', 'Área');
  if (cod.indexOf('001.002.') === 0) n += ' (receita não operacional)';
  return temFilha ? n + ', sem detalhe' : n;
}

// Coluna A do demonstrativo: data (vem como número de série de data) ou texto "MM/AAAA".
function mesDaCelula_(c) {
  if (typeof c === 'number' && isFinite(c) && c > 20000 && c < 80000) {
    const d = new Date(Math.round((c - 25569) * 86400000));   // 25569 = 01/01/1970 em número de série
    return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1;
  }
  if (c instanceof Date && !isNaN(c.getTime())) {
    return Number(Utilities.formatDate(c, CONFIG.FUSO, 'yyyyMM'));
  }
  const s = String(c).trim();
  let m = /^(\d{1,2})\/(\d{4})$/.exec(s);
  if (m && +m[1] >= 1 && +m[1] <= 12) return +m[2] * 100 + +m[1];
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m && +m[2] >= 1 && +m[2] <= 12) return +m[3] * 100 + +m[2];
  m = /^(\d{4})-(\d{2})/.exec(s);
  if (m && +m[2] >= 1 && +m[2] <= 12) return +m[1] * 100 + +m[2];
  return null;
}


/* ───────────────────────────── Utilidades ───────────────────────────── */

// Leitura pelo serviço Sheets (Google Sheets API): funciona com a permissão só de leitura.
function nomesDasAbas_(id) {
  const r = Sheets.Spreadsheets.get(id, { fields: 'sheets.properties.title' });
  return (r.sheets || []).map(function (s) { return s.properties.title; });
}

function lerIntervalos_(id, intervalos) {
  if (!intervalos.length) return [];
  const r = Sheets.Spreadsheets.Values.batchGet(id, {
    ranges: intervalos, valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER'
  });
  return (r.valueRanges || []).map(function (x) { return x.values || []; });
}

function intervalo_(aba, celulas) {
  return "'" + String(aba).replace(/'/g, "''") + "'!" + celulas;
}

function texto_(c) {
  return String(c == null ? '' : c).trim();
}

// Número de uma célula: aceita número ou texto em reais ("R$ 1.234,56", "-R$ 10,00", "R$ -").
function numero_(c) {
  if (typeof c === 'number') return isFinite(c) ? { v: c } : { v: null, erro: 'número inválido' };
  if (c === '' || c === null || c === undefined) return { v: null };
  if (c instanceof Date) return { v: null, erro: 'data no lugar de valor' };
  let s = String(c).trim();
  if (!s) return { v: null };
  if (s.charAt(0) === '#') return { v: null, erro: 'célula com erro (' + s + ')' };
  const neg = /^-|^\(.*\)$|^R\$\s*-\s*\d/.test(s.replace(/\s+/g, ' '));
  s = s.replace(/R\$/g, '').replace(/[\s()]/g, '').replace(/^-/, '');
  if (s === '' || s === '-') return { v: 0 };
  if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s.replace(/^-/, ''));
  if (!isFinite(n)) return { v: null, erro: 'texto no lugar de valor ("' + String(c).trim().slice(0, 30) + '")' };
  return { v: neg ? -n : n };
}

function simples_(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function r2_(x) {
  return Math.round((x + 0) * 100) / 100;
}

function brl_(v) {
  const p = Math.abs(v).toFixed(2).split('.');
  return (v < -0.004 ? '−' : '') + 'R$ ' + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + p[1];
}

function dataHora_(d) {
  return Utilities.formatDate(d, CONFIG.FUSO, "dd/MM/yyyy 'às' HH:mm");
}


/* ───────────────────────────── Funções para rodar no editor ───────────────────────────── */

// Rode uma vez depois de colocar SENHA_NOVA nas Propriedades do script.
function configurarSenha() {
  const props = PropertiesService.getScriptProperties();
  const trocou = aplicarSenhaNova_(props);
  const p = props.getProperties();
  console.log(trocou ? 'Senha nova guardada. A propriedade SENHA_NOVA foi apagada e todas as sessões antigas caíram.'
    : 'Não há SENHA_NOVA nas Propriedades do script. Nada mudou.');
  console.log('USUARIO ' + (p.USUARIO ? 'configurado: ' + p.USUARIO : 'FALTANDO: crie a propriedade USUARIO.'));
  console.log('Senha ' + (p.SENHA_HASH ? 'configurada.' : 'FALTANDO: crie a propriedade SENHA_NOVA e rode esta função de novo.'));
  console.log('Bloqueio: ' + ajuste_(p, 'TENTATIVAS_POR_APARELHO') + ' erros seguidos bloqueiam o aparelho por ' + ajuste_(p, 'MINUTOS_BLOQUEIO') +
    ' minutos; com ' + ajuste_(p, 'LIMITE_GERAL_POR_HORA') + ' erros de todos os aparelhos na mesma hora, novas entradas param até a hora seguinte. Sessão: ' +
    ajuste_(p, 'DIAS_SESSAO') + ' dias.');
}

// Rode para conferir a leitura das planilhas (e para dar a permissão de leitura na primeira vez).
function testar() {
  const d = lerTudo_();
  console.log('Meses no fluxo: ' + d.ml[0] + ' a ' + d.ml[d.ml.length - 1] + ' (' + d.ml.length + ')');
  const ult = d.mes[d.mes.length - 1];
  console.log('Resultado de ' + d.ml[d.ml.length - 1] + ': Cia Group ' + brl_(ult.G[2]) + ' · Caxangá ' + brl_(ult.AC[2]) +
    ' · Espinheiro ' + brl_(ult.LR[2]) + ' · Casa Forte ' + brl_(ult.CF[2]) + ' · Ciabox ' + brl_(ult.BX[2]));
  Object.keys(d.fech).sort(function (a, b) { return a - b; }).forEach(function (i) {
    console.log('Demonstrativo ' + d.ml[i] + ': ' + Object.keys(d.fech[i]).map(function (u) {
      return NOME_UNIDADE[u] + ' ' + brl_(d.fech[i][u].res);
    }).join(' · '));
  });
  console.log(d.avisos.length ? 'Avisos:\n- ' + d.avisos.join('\n- ') : 'Sem avisos.');
}

// Opcional: um acionador de tempo pode rodar esta função a cada hora para deixar os números prontos.
function prepararDados() {
  lerComCache_(false);
}

// Para os testes fora do Google (no Node). O Apps Script ignora esta parte.
if (typeof module !== 'undefined') {
  module.exports = { doGet, doPost, lerTudo_, entrar_, dados_, tokenValido_, numero_, rotuloConta_, mesDaCelula_, configurarSenha, testar };
}
