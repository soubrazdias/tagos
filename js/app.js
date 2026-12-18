// TAGOS — interface (roteamento por hash, telas e ações).
import * as C from './calc.js';
import * as S from './store.js';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

// ---------- formatação ----------
const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brl = (c) => fmtBRL.format((c || 0) / 100);
const brl0 = (c) => 'R$ ' + Math.round((c || 0) / 100).toLocaleString('pt-BR');
const num = (c) => ((c || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (x) => Math.round(x * 100) + '%';
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = (m) => { const [a, mm] = m.split('-').map(Number); return `${MESES[mm - 1][0].toUpperCase()}${MESES[mm - 1].slice(1)} ${a}`; };
const dataCurta = (d) => { const [a, m, dd] = d.split('-'); return `${dd}/${m}/${a}`; };

const ICONES = {
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  etiquetas: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  envelopes: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  checkup: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  voltar: '<path d="M15 18l-6-6 6-6"/>',
  ajuda: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  digital: '<path d="M12 11v3a7 7 0 0 1-1 3.5M8.5 7.5A5 5 0 0 1 17 11v1.5M7 11a5 5 0 0 1 .3-1.7M7 14a11 11 0 0 1-.8 3M15.5 15.5A12 12 0 0 1 14.3 20M12 7a4 4 0 0 0-4 4v2a9 9 0 0 1-1.2 4.5M4.5 9a8 8 0 0 1 14.6-1.5"/>'
};
const ic = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n]}</svg>`;

// ---------- roteamento ----------
function rota() {
  const [caminho, qs] = (location.hash.slice(1) || '/inicio').split('?');
  const partes = caminho.split('/').filter(Boolean);
  return { tela: partes[0] || 'inicio', arg: partes[1], params: new URLSearchParams(qs || '') };
}
function ir(hash) { if (location.hash === hash) render(); else location.hash = hash; }

let mesVisto = C.mesAtual();
// Modo Pro: orçamento mês a mês, lançamentos e conferência. Basic: plano + Repartir.
const pro = () => { const s = S.obter(); return !!(s && s.config.modo === 'pro'); };

function render() {
  const app = $('#app');
  const r = rota();
  fecharFolha();
  if (S.estaBloqueado()) { app.innerHTML = telaBloqueio(); return; }
  if (!S.iniciado() && !['boas-vindas', 'checkup'].includes(r.tela)) { app.innerHTML = telaBoasVindas(); return; }
  if (!S.iniciado() && r.tela === 'boas-vindas') { app.innerHTML = telaBoasVindas(); return; }
  const telas = {
    inicio: pro() ? telaInicio : telaInicioBasic, etiquetas: pro() ? telaEtiquetas : telaEtiquetasBasic, etiqueta: telaEtiqueta, lancar: telaLancar,
    lancamentos: pro() ? telaLancamentos : telaHistoricoBasic, envelopes: pro() ? telaEnvelopes : telaEnvelopesBasic, checkup: telaCheckUp,
    recalibrar: telaRecalibrar, config: telaConfig, configurar: telaConfigurarEnvelopes, contas: telaContas,
    repartir: telaRepartir, panorama: telaPanorama, plano: telaSeuPlano, primeiros: telaSeuPlano
  };
  garantirContas();
  garantirEntradas();
  const fn = telas[r.tela] || telaInicio;
  const semAbas = ['lancar', 'etiqueta', 'configurar'].includes(r.tela) || (r.tela === 'checkup' && r.arg === 'novo');
  app.innerHTML = `<main class="tela" id="conteudo">${fn(r)}</main>${semAbas ? '' : abas(r.tela)}`;
  window.scrollTo(0, 0);
  const foco = $('[data-autofoco]');
  if (foco) setTimeout(() => foco.focus(), 50);
  posRender(r);
}

function abas(atual) {
  const a = (id, rot, icone) => `<a href="#/${id}" class="aba ${atual === id ? 'ativa' : ''}" ${atual === id ? 'aria-current="page"' : ''}>${ic(icone)}<span>${rot}</span></a>`;
  return `<nav class="abas" aria-label="Navegação principal">
    ${a('inicio', 'Início', 'inicio')}${a('etiquetas', 'Etiquetas', 'etiquetas')}
    ${pro() ? `<a href="#/lancar" class="aba-mais" aria-label="Novo lançamento"><span>${ic('mais', 26)}</span></a>` : `<button class="aba-mais" data-acao="menu-mais" aria-label="Registrar o que aconteceu"><span>${ic('mais', 26)}</span></button>`}
    ${a('envelopes', 'Envelopes', 'envelopes')}${a('checkup', 'Check Up', 'checkup')}
  </nav>`;
}

function topo(titulo, { voltar, direita = '' } = {}) {
  return `<header class="topo">
    ${voltar ? `<a href="${voltar}" class="btn-icone" aria-label="Voltar">${ic('voltar')}</a>` : ''}
    <h1>${titulo}</h1><div class="topo-dir">${direita}</div></header>`;
}

// ---------- bloqueio ----------
let pinDigitado = '';
let tentativas = 0;
let esperaAte = 0;
function telaBloqueio() {
  const bio = S.biometria.ligada();
  const tecla = (n) => `<button class="tecla" data-acao="pin-num" data-n="${n}" aria-label="${n}">${n}</button>`;
  return `<main class="tela bloqueio">
    <div class="marca">TAGOS</div>
    <h1>Digite seu PIN</h1>
    <div class="pontos" aria-label="${pinDigitado.length} de 6 dígitos">${[0, 1, 2, 3, 4, 5].map((i) => `<span class="${i < pinDigitado.length ? 'cheio' : ''}"></span>`).join('')}</div>
    <p class="msg-pin" id="msg-pin" role="alert"></p>
    <div class="teclado">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(tecla).join('')}
      ${bio ? `<button class="tecla icone" data-acao="pin-bio" aria-label="Usar Face ID ou digital">${ic('digital', 28)}</button>` : '<span></span>'}
      ${tecla(0)}
      <button class="tecla icone" data-acao="pin-apagar" aria-label="Apagar dígito">⌫</button>
    </div>
    ${bio ? '<button class="btn largo" data-acao="pin-bio">Usar Face ID ou digital</button>' : ''}
    <button class="btn fantasma" data-acao="esqueci-pin">Esqueci o PIN</button>
  </main>`;
}

function atualizarPontos() {
  $$('.pontos span').forEach((el, i) => el.classList.toggle('cheio', i < pinDigitado.length));
}

async function tentarPin() {
  const msg = $('#msg-pin');
  if (Date.now() < esperaAte) { msg.textContent = `Aguarde ${Math.ceil((esperaAte - Date.now()) / 1000)} segundos.`; pinDigitado = ''; atualizarPontos(); return; }
  msg.textContent = 'Abrindo…';
  try {
    await S.desbloquearComPin(pinDigitado);
    pinDigitado = ''; tentativas = 0;
    render();
  } catch (e) {
    tentativas++;
    pinDigitado = '';
    atualizarPontos();
    if (tentativas >= 5) { esperaAte = Date.now() + 30000; msg.textContent = 'PIN incorreto. Aguarde 30 segundos.'; }
    else msg.textContent = 'PIN incorreto.';
  }
}

// ---------- boas-vindas ----------
function telaBoasVindas() {
  return `<main class="tela boas-vindas">
    <div class="marca">TAGOS</div>
    <h1>Cada real precisa ter um nome.</h1>
    <p>Organize seu dinheiro com o método do livro <em>Mude Seu Bolso, Mude Sua Vida</em>: Check Up Financeiro, etiquetas, Envelopes Digitais e a Rota do Investidor.</p>
    <p class="nota">Seus dados ficam só neste aparelho. Nada é enviado para a internet.</p>
    <div class="pilha">
      <button class="btn primario" data-acao="comecar">Começar pelo Check Up</button>
      <p class="mini">O Check Up é a sua auto-avaliação: em poucos minutos ele mostra para onde vai o seu dinheiro e monta o seu plano.</p>
      <button class="btn" data-acao="exemplo">Explorar com dados de exemplo</button>
      <button class="btn fantasma" data-acao="entrar">Entrar sem o Check Up</button>
      <label class="btn fantasma">Restaurar um backup<input type="file" accept=".json,application/json" data-acao-arquivo="importar" hidden></label>
    </div>
  </main>`;
}

// ---------- Início ----------
function telaInicio() {
  const s = S.obter();
  const mes = C.mesAtual();
  const livre = C.semNome(s);
  const saldo = C.saldosEnvelopes(s);
  const dist = C.planoDistribuicao(s, mes);
  const res = C.resumoMes(s, mes);
  const fatura = C.faturaAberta(s);
  const alertas = [];
  const estourados = s.etiquetas.filter((e) => !e.arquivada && C.disponivel(s, e.id, mes) < 0);
  if (estourados.length) alertas.push(`<a class="alerta perigo" href="#/etiquetas"><strong>${estourados.length === 1 ? `${h(estourados[0].nome)} passou do etiquetado` : `${estourados.length} etiquetas passaram do etiquetado`}.</strong> Mova dinheiro de outra etiqueta para cobrir.</a>`);
  if (livre < 0) alertas.push(`<a class="alerta perigo" href="#/etiquetas"><strong>Você etiquetou ${brl(-livre)} a mais do que tem.</strong> Tire de alguma etiqueta.</a>`);
  if (dist.plano.length) alertas.push(`<a class="alerta" href="#/envelopes"><strong>Há ${dist.plano.length} transferência${dist.plano.length > 1 ? 's' : ''} entre envelopes a fazer.</strong> Veja a Distribuição do mês.</a>`);
  const escolhas = s.etiquetas.filter((e) => e.tipo === 'escolha' && !e.arquivada).reduce((t, e) => t + Math.max(0, C.disponivel(s, e.id, mes)), 0);
  const dias = C.diasRestantesNoMes();
  if (s.etiquetas.some((e) => e.tipo === 'escolha')) alertas.push(`<div class="alerta suave"><strong>Escolhas: restam ${brl(escolhas)} para ${dias} dia${dias > 1 ? 's' : ''}.</strong> Dá ${brl(Math.floor(escolhas / dias))} por dia.</div>`);
  const ultimoBk = s.config.ultimoBackup ? (Date.now() - new Date(s.config.ultimoBackup)) / 864e5 : Infinity;
  if (s.lancamentos.length > 5 && ultimoBk > 30) alertas.push(`<a class="alerta" href="#/config"><strong>Faça um backup.</strong> Seus dados vivem só neste aparelho.</a>`);

  const rotaHtml = cartaoRota();
  const env = (k, cls) => `<a class="env-mini ${cls}" href="#/envelopes"><div class="rotulo">${C.ENVELOPES[k].nome}</div><div class="valor">${brl0(saldo[k])}</div></a>`;
  return telaInicioPro({ s, mes, livre, res, fatura, alertas, rotaHtml, env });
}

function cartaoRota() {
  const s = S.obter();
  const ck = s.checkups[s.checkups.length - 1];
  let rotaHtml = `<a class="cartao rota-mini" href="#/checkup/novo"><div class="rotulo">ROTA DO INVESTIDOR</div><p>Faça o Check Up Financeiro para descobrir em que etapa você está.</p></a>`;
  if (ck) {
    const an = C.analisarCheckUp({ ...ck, taxa: s.config.taxa });
    const i = C.ROTA.findIndex((x) => x.id === an.etapa);
    rotaHtml = `<a class="cartao rota-mini" href="#/checkup"><div class="linha-entre"><div class="rotulo">ROTA DO INVESTIDOR</div><span class="link">ver Check Up</span></div>
      <div class="degraus">${C.ROTA.map((_, j) => `<span class="${j <= i ? 'feito' : ''}"></span>`).join('')}</div>
      <p><strong>${C.ROTA[i].nome} Financeira.</strong> O total investido cobre ${an.mesesReserva.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} meses de despesas (meta da Reserva: ${an.mesesMeta}).</p></a>`;
  }
  return rotaHtml;
}

function telaInicioPro({ s, mes, livre, res, fatura, alertas, rotaHtml, env }) {
  return `${topo(nomeMes(mes), { direita: `<a href="#/lancamentos" class="btn-icone" aria-label="Lançamentos">${ic('lista')}</a><a href="#/config" class="btn-icone" aria-label="Ajustes">${ic('config')}</a>` })}
    ${(s.config.exemplo || s.config.nome === 'Exemplo') ? `<div class="alerta"><strong>Você está vendo dados de exemplo.</strong> Quando quiser usar com os seus números, saia do exemplo.<button class="btn primario largo" style="margin-top:10px" data-acao="sair-exemplo">Sair do exemplo e começar</button></div>` : ''}
    <a class="cartao escuro sem-nome" href="#/etiquetas">
      <div class="rotulo">DINHEIRO SEM NOME</div>
      <div class="grande ${livre < 0 ? 'neg' : ''}">${brl(livre)}</div>
      <div class="sub">${livre > 0 ? 'Cada real precisa ter um nome. Toque para etiquetar.' : livre === 0 ? 'Todo o dinheiro tem nome. Muito bem.' : 'Etiquetado a mais do que existe.'}</div>
    </a>
    ${s.etiquetas.length ? '' : `<section class="cartao"><div class="rotulo">COMECE POR AQUI</div>
      <a class="linha-entre" href="#/checkup/novo"><span><strong>1. Check Up Financeiro</strong><br><span class="mini">Mapeia entradas e despesas e já cria suas etiquetas.</span></span><span>›</span></a>
      <a class="linha-entre" href="#/configurar"><span><strong>2. Envelopes Digitais</strong><br><span class="mini">Diga quais contas são seus 4 envelopes e os saldos de hoje.</span></span><span>›</span></a>
      <a class="linha-entre" href="#/etiquetas"><span><strong>Ou crie as etiquetas à mão</strong><br><span class="mini">Sem Check Up, direto no orçamento.</span></span><span>›</span></a></section>`}
    ${receitasRapidas()}
    ${cartaoContas()}
    <div class="grade2">${env('recebimento', 'recebimento')}${env('aportes', 'aportes')}${env('pagamentos', 'pagamentos')}${env('corrente', 'corrente')}</div>
    ${fatura > 0 ? `<a class="alerta suave" href="#/envelopes">Cartão de crédito: <strong>${brl(fatura)}</strong> guardados em Pagamentos para a fatura.</a>` : ''}
    ${alertas.join('')}
    <section class="cartao">
      <div class="rotulo">CAPACIDADE FINANCEIRA DO MÊS</div>
      <div class="linha-entre"><span>Receitas recebidas</span><span>${brl(res.receitas)}</span></div>
      <div class="linha-entre"><span>Despesas etiquetadas</span><span>− ${brl(res.despPlan)}</span></div>
      <div class="linha-entre total"><span>Capacidade</span><span>${brl(res.capacidade)}${res.receitas > 0 ? ' · ' + pct(res.capacidade / res.receitas) : ''}</span></div>
      <div class="linha-entre mini"><span>Aportes etiquetados</span><span>${brl(res.aportePlan)}</span></div>
    </section>
    ${rotaHtml}`;
}

function receitasRapidas() {
  const s = S.obter();
  const ck = s.checkups[s.checkups.length - 1];
  const fontes = (ck && ck.fontes) || [];
  const mes = C.mesAtual();
  // No Basic, uma entrada lançada à mão no mês já conta como recebida.
  const algumaEntrada = !pro() && s.lancamentos.some((l) => l.tipo === 'entrada' && !l.origem && C.mesDe(l.data) === mes);
  const pendentes = algumaEntrada ? [] : fontes.filter((f) => f.valor > 0 && !s.lancamentos.some((l) => l.tipo === 'entrada' && l.fonteId === f.id && C.mesDe(l.data) === mes));
  if (!pendentes.length) return '';
  return `<div class="chips-linha"><span class="mini">Recebeu?</span>${pendentes.map((f) => `<button class="chip" data-acao="receber" data-fonte="${h(f.id)}">${h(f.nome)} · ${brl0(f.valor)}</button>`).join('')}</div>`;
}

// ---------- Etiquetas (orçamento) ----------
function telaEtiquetas(r) {
  const s = S.obter();
  if (r.params.get('mes')) mesVisto = r.params.get('mes');
  const mes = mesVisto;
  const livre = C.semNome(s);
  const grupos = C.ORDEM.map((tipo) => {
    const ets = s.etiquetas.filter((e) => e.tipo === tipo && !e.arquivada);
    const T = C.TIPOS[tipo];
    const totEt = ets.reduce((t, e) => t + C.etiquetadoNoMes(s, mes, e.id), 0);
    const linhas = ets.map((e) => {
      const et = C.etiquetadoNoMes(s, mes, e.id);
      const d = C.disponivel(s, e.id, mes);
      const sug = C.sugestaoMensal(s, e, mes);
      const tag = e.ritmo !== 'rotineira' ? `<span class="tag ${T.cor}">${C.RITMOS[e.ritmo].nome.toUpperCase()}</span>` : '';
      const extra = e.meta && e.meta.valor ? `<span class="mini">meta ${brl0(e.meta.valor)}</span>` : e.tipo === 'divida' && e.saldoDevedor ? `<span class="mini">deve ${brl0(e.saldoDevedor)}</span>` : '';
      return `<button class="linha-et" data-acao="editar-etiquetado" data-id="${e.id}">
        <span class="nome">${h(e.nome)} ${tag} ${extra}${sug > 0 && livre > 0 ? `<span class="mini falta">falta ${brl0(sug)}</span>` : ''}</span>
        <span class="num">${num(et)}</span>
        <span class="num disp ${d < 0 ? 'neg' : d === 0 ? 'zero' : T.cor}">${d === 0 && et > 0 ? 'usado' : num(d)}</span></button>`;
    }).join('');
    return `<section class="grupo">
      <div class="grupo-cab ${T.cor}"><span>${T.nome} <span class="mini">${T.desc}</span></span><span class="num">${num(totEt)}</span><span class="num env">${C.ENVELOPES[T.env].nome}</span></div>
      ${linhas || `<div class="vazio">Nenhuma etiqueta de ${T.nome.toLowerCase()} ainda.</div>`}
      <a class="nova-et" href="#/etiqueta/nova?tipo=${tipo}">+ Nova etiqueta</a>
    </section>`;
  }).join('');
  return `${topo('Etiquetas', { direita: `<div class="nav-mes"><a href="#/etiquetas?mes=${C.somaMes(mes, -1)}" class="btn-icone" aria-label="Mês anterior">‹</a><span>${nomeMes(mes).replace(/ (\d{4})/, ' $1')}</span><a href="#/etiquetas?mes=${C.somaMes(mes, 1)}" class="btn-icone" aria-label="Próximo mês">›</a></div>` })}
    <div class="cartao escuro linha-entre">
      <div><div class="rotulo">SEM NOME</div><div class="medio ${livre < 0 ? 'neg' : ''}">${brl(livre)}</div></div>
      ${livre > 0 ? '<button class="btn claro" data-acao="etiquetar-auto">Etiquetar</button>' : ''}
    </div>
    <div class="cab-colunas"><span>Ordem: pague-se primeiro</span><span>Etiquetado</span><span>Disponível</span></div>
    ${grupos}
    <a class="btn fantasma largo" href="#/recalibrar">Recalibrar orçamento</a>
    ${Object.keys(s.orcamento[mes] || {}).length ? `<button class="btn fantasma largo" data-acao="refazer-etiquetagem">Refazer a etiquetagem de ${nomeMes(mes)}</button>` : ''}`;
}

// Rotineira, ou Provisionada (Programada ou Eventual).
function opcoesRitmo(sel, comDesc = true) {
  if (comDesc && !pro()) {
    const b = { rotineira: 'Todo mês (Rotineira)', programada: 'Conta com data: IPVA, IPTU, Natal (Programada)', eventual: 'Imprevisto: mecânico, dentista (Eventual)' };
    const ob = (k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${b[k]}</option>`;
    return `${ob('rotineira')}<optgroup label="Provisões: guardar um pouco todo mês">${ob('programada')}${ob('eventual')}</optgroup>`;
  }
  const o = (k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${C.RITMOS[k].nome}${comDesc ? ' · ' + C.RITMOS[k].desc : ''}</option>`;
  return `${o('rotineira')}<optgroup label="Provisionadas (guardar todo mês)">${o('programada')}${o('eventual')}</optgroup>`;
}

// ---------- editar etiqueta ----------
function telaEtiqueta(r) {
  const s = S.obter();
  const nova = r.arg === 'nova';
  const e = nova ? { id: '', nome: '', tipo: r.params.get('tipo') || 'consumo', ritmo: 'rotineira', valor: 0 } : s.etiquetas.find((x) => x.id === r.arg);
  if (!e) return topo('Etiqueta', { voltar: '#/etiquetas' }) + '<p>Etiqueta não encontrada.</p>';
  const meta = e.meta || {};
  const opt = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v.nome} · ${v.desc}</option>`).join('');
  return `${topo(nova ? 'Nova etiqueta' : 'Editar etiqueta', { voltar: '#/etiquetas' })}
  <form class="form" data-form="etiqueta" data-id="${e.id}">
    <label>Nome<input name="nome" value="${h(e.nome)}" required maxlength="40" ${nova ? 'data-autofoco' : ''}></label>
    <label>Tipo<select name="tipo">${opt(C.TIPOS, e.tipo)}</select></label>
    <p class="ajuda" id="env-info">Mora no envelope <strong>${C.ENVELOPES[C.envelopeDaEtiqueta(e)].nome}</strong>.</p>
    <label>Ritmo<select name="ritmo">${opcoesRitmo(e.ritmo)}</select></label>
    <p class="ajuda">Provisionadas são as Programadas (data e valor conhecidos, como IPVA e Natal) e as Eventuais (imprevisíveis, mas inevitáveis, como mecânico e dentista). Para as duas, guarda-se um pouco todo mês.</p>
    <label data-mostra="normal">Valor por mês<input name="valor" inputmode="decimal" value="${e.valor ? num(e.valor) : ''}" placeholder="0,00"></label>
    <fieldset data-mostra="meta" class="caixa">
      <legend>Meta</legend>
      <label>Valor total<input name="metaValor" inputmode="decimal" value="${meta.valor ? num(meta.valor) : ''}" placeholder="0,00"></label>
      <label>Até (mês)<input name="metaMes" type="month" value="${h(meta.mes || '')}"></label>
      <label class="check"><input type="checkbox" name="metaAnual" ${meta.anual ? 'checked' : ''}> Repete todo ano (IPVA, IPTU, Natal)</label>
      <p class="ajuda">O app divide o que falta pelos meses até a data e sugere quanto etiquetar a cada mês.</p>
    </fieldset>
    <label data-mostra="alvo">Saldo-alvo do fundo (opcional)<input name="alvo" inputmode="decimal" value="${e.ritmo === 'eventual' && meta.valor ? num(meta.valor) : ''}" placeholder="ex.: 2.000,00"></label>
    <p class="ajuda" data-mostra="alvo">Quando o fundo chegar a esse valor, o app para de sugerir o depósito mensal.</p>
    <label data-mostra="divida">Saldo devedor<input name="saldoDevedor" inputmode="decimal" value="${e.saldoDevedor ? num(e.saldoDevedor) : ''}" placeholder="0,00"></label>
    <button class="btn primario largo" type="submit">Salvar</button>
    ${nova ? '' : `<button class="btn fantasma largo" type="button" data-acao="arquivar-etiqueta" data-id="${e.id}">Arquivar etiqueta</button>`}
  </form>`;
}

function ajustarFormEtiqueta() {
  const f = $('form[data-form="etiqueta"]');
  if (!f) return;
  const tipo = f.tipo.value, ritmo = f.ritmo.value;
  const temMeta = ritmo === 'programada' || (tipo === 'aporte' && ritmo !== 'eventual');
  $('[data-mostra="meta"]', f).hidden = !temMeta;
  $('[data-mostra="normal"]', f).hidden = ritmo === 'programada';
  $$('[data-mostra="alvo"]', f).forEach((el) => { el.hidden = ritmo !== 'eventual'; });
  $('[data-mostra="divida"]', f).hidden = tipo !== 'divida';
  $('#env-info').innerHTML = `Mora no envelope <strong>${C.ENVELOPES[C.envelopeDaEtiqueta({ tipo, ritmo })].nome}</strong>. ${C.TIPOS[tipo].recal ? `Na Recalibragem: ${C.TIPOS[tipo].recal}.` : ''}`;
}

// ---------- Lançar ----------
let lanc = null;
function telaLancar(r) {
  const s = S.obter();
  const editando = r.arg ? s.lancamentos.find((l) => l.id === r.arg) : null;
  if (!lanc || lanc._para !== (r.arg || 'novo')) {
    lanc = editando ? { ...editando } : { tipo: r.params.get('tipo') || (pro() ? 'saida' : 'entrada'), valor: 0, etiquetaId: r.params.get('etiqueta') || '', meio: 'debito', data: C.hoje(), descricao: '', envelope: '', de: 'recebimento', para: 'pagamentos' };
    lanc._para = r.arg || 'novo';
  }
  const L = lanc;
  const seg = (t, rot) => `<button type="button" class="seg ${L.tipo === t ? 'ativo' : ''}" data-acao="lanc-tipo" data-tipo="${t}">${rot}</button>`;
  const opcoesEt = (permitirVazio) => (permitirVazio ? `<option value="">Sem nome (receita)</option>` : '<option value="">Escolha uma etiqueta</option>') + C.ORDEM.map((tipo) => {
    const ets = s.etiquetas.filter((e) => e.tipo === tipo && !e.arquivada);
    if (!ets.length) return '';
    return `<optgroup label="${C.TIPOS[tipo].nome}">${ets.map((e) => `<option value="${e.id}" ${e.id === L.etiquetaId ? 'selected' : ''}>${h(e.nome)}</option>`).join('')}</optgroup>`;
  }).join('');
  const envOpts = (sel) => C.ORDEM_ENV.map((k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${C.ENVELOPES[k].nome}</option>`).join('');
  let campos = '';
  if (L.tipo === 'saida') {
    const meio = (m, rot) => `<button type="button" class="chip ${L.meio === m ? 'ativo' : ''}" data-acao="lanc-meio" data-meio="${m}">${rot}</button>`;
    campos = `<label>Etiqueta<select name="etiquetaId" data-campo="etiquetaId" required>${opcoesEt(false)}</select></label>
      <div id="info-et" class="ajuda"></div>
      ${pro() ? `<div class="campo"><span class="rot">Meio de pagamento</span><div class="chips">${meio('debito', 'Débito')}${meio('pix', 'Pix')}${meio('boleto', 'Boleto/débito automático')}${meio('credito', 'Cartão de crédito')}</div></div>` : '<p class="ajuda">Use só para uma conta grande ou inesperada. Os gastos do dia a dia na Conta Corrente não precisam ser anotados.</p>'}
      ${L.meio === 'credito' ? '<p class="ajuda">Cartão não é despesa, é meio de pagamento. A despesa entra na etiqueta e o mesmo valor fica guardado em Pagamentos para a fatura.</p>' : ''}
      <div id="voncap"></div>`;
  } else if (L.tipo === 'entrada' && !pro()) {
    campos = '<p class="ajuda">Toda entrada cai no envelope Recebimento. Depois de salvar, é só repartir entre os envelopes.</p>';
  } else if (L.tipo === 'entrada') {
    campos = `<label>Etiqueta<select name="etiquetaId" data-campo="etiquetaId">${opcoesEt(true)}</select></label>
      <p class="ajuda">Receitas ficam sem nome até você etiquetar. Use uma etiqueta só para reembolsos e estornos.</p>
      <label>Envelope onde o dinheiro caiu<select name="envelope" data-campo="envelope">${envOpts(L.envelope || 'recebimento')}</select></label>`;
  } else {
    campos = `<label>De<select name="de" data-campo="de">${envOpts(L.de)}</select></label>
      <label>Para<select name="para" data-campo="para">${envOpts(L.para)}</select></label>
      <p class="ajuda">Transferências mudam só o envelope onde o dinheiro está. As etiquetas continuam iguais.</p>`;
  }
  return `${topo(editando ? 'Editar lançamento' : 'Novo lançamento', { voltar: editando ? '#/lancamentos' : '#/inicio' })}
  <form class="form" data-form="lancamento">
    <div class="segmentos">${pro() ? `${seg('saida', 'Saída')}${seg('entrada', 'Entrada')}${seg('transferencia', 'Transferência')}` : `${seg('entrada', 'Entrada')}${seg('saida', 'Saída')}`}</div>
    <label class="valor-grande"><span class="sr">Valor</span><span class="moeda">R$</span><input name="valor" data-campo="valor" inputmode="decimal" placeholder="0,00" value="${L.valor ? num(L.valor) : ''}" ${editando ? '' : 'data-autofoco'} required></label>
    ${campos}
    <label>Data<input type="date" name="data" data-campo="data" value="${h(L.data)}" required></label>
    <label>Descrição<input name="descricao" data-campo="descricao" value="${h(L.descricao)}" maxlength="80" placeholder="opcional"></label>
    <button class="btn primario largo" type="submit">Salvar lançamento</button>
    ${editando ? `<button class="btn perigo-fantasma largo" type="button" data-acao="excluir-lancamento" data-id="${editando.id}">Excluir lançamento</button>` : ''}
  </form>`;
}

function atualizarInfoLancamento() {
  const s = S.obter();
  const f = $('form[data-form="lancamento"]');
  if (!f || !lanc || lanc.tipo !== 'saida') return;
  const et = s.etiquetas.find((e) => e.id === lanc.etiquetaId);
  const info = $('#info-et'), vc = $('#voncap');
  if (!et) { info.textContent = ''; vc.innerHTML = ''; return; }
  const T = C.TIPOS[et.tipo];
  const mes = C.mesDe(lanc.data || C.hoje());
  let d = C.disponivel(s, et.id, mes);
  const orig = s.lancamentos.find((l) => l.id === lanc.id);
  if (orig && orig.etiquetaId === et.id) d += orig.valor;
  const depois = d - (lanc.valor || 0);
  info.innerHTML = `<span class="tag ${T.cor}">${T.singular.toUpperCase()}</span> ${T.desc} · envelope <strong>${C.ENVELOPES[T.env].nome}</strong><br>Disponível ${brl(d)}${lanc.valor ? ` · depois deste lançamento: <strong class="${depois < 0 ? 'neg' : ''}">${brl(depois)}</strong>` : ''}`;
  if (et.tipo === 'escolha') {
    vc.innerHTML = `<fieldset class="caixa aviso"><legend>É uma Escolha. Passe pelo filtro VONCAP</legend>
      <div class="grade2 compacta">
        <label class="check"><input type="checkbox"> <span><strong>Vontade</strong><br><small>Eu quero mesmo isso?</small></span></label>
        <label class="check"><input type="checkbox"> <span><strong>Necessidade</strong><br><small>Preciso disso agora?</small></span></label>
        <label class="check"><input type="checkbox" ${depois >= 0 ? 'checked' : ''} disabled> <span><strong>Capacidade</strong><br><small>${depois >= 0 ? 'Cabe na etiqueta.' : 'Não cabe na etiqueta.'}</small></span></label>
        <label class="check"><input type="checkbox"> <span><strong>Prioridade</strong><br><small>Para o que estou dizendo não?</small></span></label>
      </div></fieldset>`;
  } else vc.innerHTML = '';
}

// ---------- Lançamentos ----------
function telaLancamentos(r) {
  const s = S.obter();
  const mes = r.params.get('mes') || C.mesAtual();
  const ets = Object.fromEntries(s.etiquetas.map((e) => [e.id, e]));
  const doMes = s.lancamentos.filter((l) => C.mesDe(l.data) === mes).sort((a, b) => (b.data + b.id).localeCompare(a.data + a.id));
  const porDia = {};
  for (const l of doMes) (porDia[l.data] = porDia[l.data] || []).push(l);
  const linha = (l) => {
    const et = ets[l.etiquetaId];
    let titulo, sub, valor, cls;
    if (l.tipo === 'transferencia') { titulo = l.descricao || 'Transferência'; sub = `${C.ENVELOPES[l.de].nome} → ${C.ENVELOPES[l.para].nome}`; valor = brl(l.valor); cls = 'neutro'; }
    else if (l.tipo === 'aplicacao') { titulo = l.descricao || 'Investi'; sub = `${et ? h(et.nome) + ' · ' : ''}saiu da conta de Aportes`; valor = '− ' + brl(l.valor); cls = 'neutro'; }
    else if (l.tipo === 'fatura') { titulo = l.descricao || 'Pagamento da fatura'; sub = 'Cartão de crédito · Pagamentos'; valor = '− ' + brl(l.valor); cls = 'neutro'; }
    else if (l.tipo === 'entrada') { titulo = l.descricao || 'Entrada'; sub = et ? `estorno · ${h(et.nome)}` : (l.origem === 'ajuste' ? 'ajuste de conferência' : l.origem === 'inicial' ? 'saldo inicial' : 'sem nome'); valor = brl(l.valor); cls = l.valor >= 0 ? 'pos' : 'neg'; }
    else { titulo = l.descricao || (et ? et.nome : 'Saída'); sub = `${et ? h(et.nome) + ' · ' + C.TIPOS[et.tipo].nome : 'sem etiqueta'}${l.meio === 'credito' ? ' · crédito' : ''}`; valor = '− ' + brl(l.valor); cls = ''; }
    return `<a class="linha-lanc" href="#/lancar/${l.id}"><span><span class="t">${h(titulo)}</span><span class="mini">${sub}</span></span><span class="num ${cls}">${valor}</span></a>`;
  };
  return `${topo('Lançamentos', { voltar: '#/inicio', direita: `<div class="nav-mes"><a href="#/lancamentos?mes=${C.somaMes(mes, -1)}" class="btn-icone" aria-label="Mês anterior">‹</a><span>${nomeMes(mes)}</span><a href="#/lancamentos?mes=${C.somaMes(mes, 1)}" class="btn-icone" aria-label="Próximo mês">›</a></div>` })}
    ${Object.keys(porDia).length ? Object.entries(porDia).map(([d, ls]) => `<div class="dia">${dataCurta(d)}</div><div class="cartao lista">${ls.map(linha).join('')}</div>`).join('') : '<p class="vazio">Nenhum lançamento neste mês.</p>'}`;
}

// ---------- Contas do mês ----------
function garantirContas() {
  const s = S.obter();
  if (!s || !s.contas) return;
  if (C.garantirMeses(s.contas, C.mesAtual(), () => S.novoId('c'))) S.salvar();
}

let mesContas = null;
function cartaoContas(compacto) {
  const s = S.obter();
  const mes = C.mesAtual();
  const itens = (s.contas && s.contas.meses[mes]) || [];
  if (!itens.length) {
    return compacto ? '' : `<a class="cartao contas-mini" href="#/contas"><div class="linha-entre"><div class="rotulo">CONTAS DO MÊS</div><span class="link">configurar</span></div><p class="mini">Monte sua lista de contas a pagar e marque cada uma como paga.</p></a>`;
  }
  const sit = C.situacaoContas(itens, mes, C.hoje());
  const pagas = sit.filter((x) => x.pago).length;
  const vencidas = sit.filter((x) => x.sit === 'vencida');
  const prox = sit.find((x) => x.sit === 'hoje' || x.sit === 'proxima' || x.sit === 'aberta');
  const pctPagas = Math.round((pagas / sit.length) * 100);
  return `<a class="cartao contas-mini" href="#/contas"><div class="linha-entre"><div class="rotulo">CONTAS DE ${MESES[Number(mes.slice(5)) - 1].toUpperCase()}</div><span class="link">${pagas} de ${sit.length} pagas</span></div>
    <div class="progresso"><span style="width:${pctPagas}%"></span></div>
    ${vencidas.length ? `<p class="mini neg"><strong>${vencidas.length} vencida${vencidas.length > 1 ? 's' : ''}:</strong> ${vencidas.slice(0, 3).map((x) => h(x.nome)).join(', ')}${vencidas.length > 3 ? '…' : ''}</p>` : ''}
    ${prox ? `<p class="mini">${prox.sit === 'hoje' ? '<strong>Vence hoje:</strong>' : 'Próxima:'} dia ${prox.diaEf}, ${h(prox.nome)}</p>` : pagas === sit.length ? '<p class="mini">Todas as contas do mês estão pagas.</p>' : ''}
  </a>`;
}

function telaContas(r) {
  const s = S.obter();
  const atual = C.mesAtual();
  mesContas = r.params.get('mes') || atual;
  const mes = mesContas;
  const itens = s.contas.meses[mes];
  const ult = C.ultimoMesCriado(s.contas);
  const primeiroMes = Object.keys(s.contas.meses).sort()[0] || atual;
  const nav = `<div class="nav-mes">${mes > primeiroMes ? `<a href="#/contas?mes=${C.somaMes(mes, -1)}" class="btn-icone" aria-label="Mês anterior">‹</a>` : '<span class="btn-icone"></span>'}<span>${nomeMes(mes)}</span>${ult && mes < ult ? `<a href="#/contas?mes=${C.somaMes(mes, 1)}" class="btn-icone" aria-label="Próximo mês">›</a>` : '<span class="btn-icone"></span>'}</div>`;
  if (!s.contas.modelo.length && !itens) {
    return `${topo('Contas do mês', { voltar: '#/inicio' })}
      <section class="cartao"><p>Monte a lista das contas que você paga todo mês, com o dia de vencimento. O app cria a lista de cada mês sozinho, sempre com 3 meses abertos, e guarda o histórico.</p>
      <button class="btn primario largo" data-acao="conta-nova">+ Adicionar conta</button>
      <button class="btn largo" data-acao="contas-importar">Colar lista de Contas</button></section>`;
  }
  const ets = Object.fromEntries(s.etiquetas.map((e) => [e.id, e]));
  const sit = C.situacaoContas(itens || [], mes, C.hoje());
  const pagas = sit.filter((x) => x.pago).length;
  const linhas = sit.map((it) => {
    const et = it.etiquetaId && ets[it.etiquetaId];
    const rotEt = it.etiqueta || (et && et.nome) || '';
    const rot = { paga: it.pagoEm ? `paga em ${dataCurta(it.pagoEm).slice(0, 5)}` : 'paga', vencida: 'vencida', hoje: 'vence hoje', proxima: 'próxima', aberta: '' }[it.sit];
    return `<div class="conta ${it.sit}">
      <button class="conta-check" data-acao="conta-marcar" data-id="${it.id}" aria-pressed="${it.pago}" aria-label="${it.pago ? 'Desmarcar' : 'Marcar como paga'}: ${h(it.nome)}">${it.pago ? ic('check', 18) : ''}</button>
      <button class="conta-txt" data-acao="conta-editar" data-id="${it.id}">
        <span class="conta-dia">${String(it.diaEf).padStart(2, '0')}</span>
        <span class="conta-nome"><span>${h(it.nome)}</span><span class="mini">${[rotEt ? `<span class="tag ${et ? C.TIPOS[et.tipo].cor : 'neutra'}">${h(rotEt)}</span>` : '', it.fatura ? '<span class="tag fundamental">FATURA</span>' : '', rot ? `<span class="conta-sit">${rot}</span>` : ''].join(' ')}</span></span>
      </button></div>`;
  }).join('');
  const proximo = ult && ult >= atual ? C.somaMes(ult, 1) : atual;
  return `${topo('Contas', { voltar: '#/inicio', direita: nav })}
    <div class="cartao"><div class="linha-entre"><span><strong>${pagas} de ${sit.length}</strong> pagas</span>${mes < atual ? '<span class="mini">histórico</span>' : mes > atual ? '<span class="mini">mês futuro</span>' : ''}</div>
      <div class="progresso"><span style="width:${sit.length ? Math.round((pagas / sit.length) * 100) : 0}%"></span></div></div>
    <div class="cartao lista">${linhas || '<p class="vazio">Nenhuma conta neste mês.</p>'}</div>
    <button class="btn largo" data-acao="conta-nova">+ Adicionar conta</button>
    <div class="grade2"><button class="btn fantasma" data-acao="contas-importar">Colar lista de Contas</button><button class="btn fantasma" data-acao="conta-proximo-mes">Criar ${nomeMes(proximo).split(' ')[0].toLowerCase()} de ${proximo.slice(0, 4)}</button></div>
    <p class="ajuda">O app mantém sempre o mês atual e os 2 seguintes abertos, para você marcar o que paga adiantado. Os meses passados ficam guardados como histórico.</p>`;
}

function folhaConta(item, mes) {
  const s = S.obter();
  const doModelo = item && item.modeloId && s.contas.modelo.some((m) => m.id === item.modeloId);
  const etAtual = item ? item.etiqueta || ((s.etiquetas.find((e) => e.id === item.etiquetaId) || {}).nome || '') : '';
  abrirFolha(`<h2>${item ? 'Editar conta' : 'Nova conta'}</h2>
    <form class="form" data-form="conta" data-id="${item ? item.id : ''}" data-mes="${mes}">
      <label>Nome<input name="nome" value="${h(item ? item.nome : '')}" maxlength="40" required ${item ? '' : 'data-autofoco'}></label>
      <label>Dia do vencimento<input name="dia" type="number" inputmode="numeric" min="1" max="31" value="${item ? item.dia : ''}" required></label>
      <label>Etiqueta (opcional)<input name="etiqueta" value="${h(etAtual)}" maxlength="30" autocomplete="off"></label>
      <label class="check"><input type="checkbox" name="fatura" ${item && item.fatura ? 'checked' : ''}> É fatura de cartão de crédito</label>
      <fieldset class="caixa"><legend>Vale para</legend>
        <label class="check"><input type="radio" name="escopo" value="todos" ${!item || doModelo ? 'checked' : ''}> Todo mês, a partir de ${nomeMes(mes)}</label>
        <label class="check"><input type="radio" name="escopo" value="mes" ${item && !doModelo ? 'checked' : ''}> Só ${nomeMes(mes)}</label>
      </fieldset>
      <button class="btn primario largo" type="submit">Salvar</button>
      ${item ? `<button class="btn perigo-fantasma largo" type="button" data-acao="conta-excluir" data-id="${item.id}">Excluir conta</button>` : ''}
    </form>`);
}

// ---------- Envelopes ----------
function telaEnvelopes() {
  const s = S.obter();
  const mes = C.mesAtual();
  const dist = C.planoDistribuicao(s, mes);
  const fatura = C.faturaAberta(s);
  const ult = s.conferencias[s.conferencias.length - 1];
  const diasConf = ult ? Math.floor((Date.now() - new Date(ult.data)) / 864e5) : null;
  const plano = dist.plano.length ? dist.plano.map((p, i) => `<div class="passo ${p.para}">
      <span class="bolinha">${i + 1}</span>
      <span class="txt"><strong>${C.ENVELOPES[p.de].nome} → ${C.ENVELOPES[p.para].nome}</strong><span class="mini">${p.para === 'aportes' ? 'Pague-se primeiro' : C.ENVELOPES[p.para].desc}</span></span>
      <span class="num">${brl(p.valor)}</span>
      <button class="btn pequeno" data-acao="fiz-transferencia" data-de="${p.de}" data-para="${p.para}" data-valor="${p.valor}">Fiz</button></div>`).join('')
    : `<p class="ok">${ic('check', 18)} Os envelopes estão em ordem com as etiquetas.</p>`;
  const cartoes = C.ORDEM_ENV.map((k) => `<div class="env-cartao ${k}">
      <div class="linha-entre"><div><div class="rotulo">${C.ENVELOPES[k].nome}</div><div class="mini">${h(s.bancos[k] || 'conta não definida')}</div></div><div class="medio">${brl(dist.saldo[k])}</div></div>
      <div class="mini">${C.ENVELOPES[k].desc}${dist.necessario[k] !== dist.saldo[k] ? ` Deveria ter ${brl(dist.necessario[k])}.` : ''}</div></div>`).join('');
  return `${topo('Envelopes Digitais', { direita: `<a href="#/configurar" class="btn-icone" aria-label="Configurar envelopes">${ic('config')}</a>` })}
    ${cartaoContas(true)}
    <section class="cartao">
      <div class="rotulo">DISTRIBUIÇÃO DO MÊS</div>
      <p class="mini">Faça estas transferências no seu banco e toque em "Fiz".</p>
      ${plano}
      ${dist.descoberto > 0 ? `<p class="alerta perigo">Faltam ${brl(dist.descoberto)} nas contas para cobrir o que foi etiquetado. Confira os saldos ou tire de alguma etiqueta.</p>` : ''}
    </section>
    ${cartoes}
    ${fatura > 0 ? `<section class="cartao"><div class="linha-entre"><div><div class="rotulo">CARTÃO DE CRÉDITO</div><div class="mini">Guardado em Pagamentos para a fatura</div></div><div class="medio">${brl(fatura)}</div></div><button class="btn largo" data-acao="pagar-fatura">Paguei a fatura</button></section>` : ''}
    <form class="cartao" data-form="conferir">
      <div class="linha-entre"><div class="rotulo">CONFERIR COM O BANCO</div><span class="mini">${ult ? (diasConf === 0 ? 'última: hoje' : `última: há ${diasConf} dia${diasConf > 1 ? 's' : ''}`) : 'nunca conferido'}</span></div>
      <div class="conf-cab"><span>Envelope</span><span>No app</span><span>No banco</span></div>
      ${C.ORDEM_ENV.map((k) => `<div class="conf-linha"><span>${C.ENVELOPES[k].nome}</span><span class="num">${num(dist.saldo[k])}</span><input name="${k}" inputmode="decimal" aria-label="Saldo no banco, ${C.ENVELOPES[k].nome}" placeholder="${num(dist.saldo[k])}"></div>`).join('')}
      <p class="ajuda">Digite o saldo real de cada conta. Se houver diferença, o app cria um ajuste no dinheiro sem nome. Dinheiro gosta de atenção.</p>
      <button class="btn largo" type="submit">Conferir</button>
    </form>`;
}

function telaConfigurarEnvelopes() {
  const s = S.obter();
  const temInicial = s.lancamentos.some((l) => l.origem === 'inicial') || !pro();
  return `${topo('Seus envelopes', { voltar: '#/envelopes' })}
  <form class="form" data-form="configurar">
    <p>Cada envelope é uma conta ou caixinha de verdade no seu banco. Dê o nome de cada uma${temInicial ? '' : ' e informe o saldo de hoje'}.</p>
    ${C.ORDEM_ENV.map((k) => `<fieldset class="caixa ${k}"><legend>${C.ENVELOPES[k].nome}</legend>
      <p class="ajuda">${C.ENVELOPES[k].desc}</p>
      <label>Conta ou caixinha<input name="banco_${k}" value="${h(s.bancos[k])}" placeholder="Nome do Banco" maxlength="40"></label>
      ${temInicial ? '' : `<label>Saldo hoje<input name="saldo_${k}" inputmode="decimal" placeholder="0,00"></label>`}
    </fieldset>`).join('')}
    ${temInicial ? '' : '<p class="ajuda">Os saldos de hoje entram como dinheiro sem nome. Depois é só etiquetar, inclusive o que você já guardou para IPVA, férias ou reserva.</p>'}
    <button class="btn primario largo" type="submit">Salvar envelopes</button>
  </form>`;
}

// ---------- Check Up ----------
let wiz = null;
const DESPESAS_PADRAO = {
  fundamental: ['Aluguel', 'Condomínio', 'Plano de saúde', 'Escola'],
  acordo: ['Celular', 'Academia', 'Assinaturas', 'Cursos'],
  consumo: ['Mercado', 'Luz', 'Água', 'Gás', 'Combustível', 'Farmácia'],
  escolha: ['Restaurantes', 'Lazer', 'Compras pessoais'],
  divida: []
};

function novoWizard() {
  const s = S.obter() || S.estadoVazio();
  const ck = s.checkups[s.checkups.length - 1];
  const linhas = {};
  for (const tipo of C.TIPOS_DESPESA) {
    const ets = s.etiquetas.filter((e) => e.tipo === tipo && !e.arquivada);
    linhas[tipo] = ets.length
      ? ets.map((e) => ({ id: e.id, nome: e.nome, ritmo: e.ritmo, valor: e.valor || 0, meta: e.meta ? { ...e.meta } : null, saldoDevedor: e.saldoDevedor || 0 }))
      : (s.etiquetas.length ? [] : DESPESAS_PADRAO[tipo].map((n) => ({ id: '', nome: n, ritmo: 'rotineira', valor: 0 })));
  }
  return {
    passo: 1,
    fontes: ck && ck.fontes ? ck.fontes.map((f) => ({ ...f })) : [{ id: S.novoId('f'), nome: 'Salário', valor: 0 }],
    linhas,
    mesesMeta: ck && ck.mesesMeta ? ck.mesesMeta : 6,
    totalInvestido: ck ? C.totalInvestido(ck) : 0,
    dividasAtrasadas: ck ? !!ck.dividasAtrasadas : false,
    rendasVitalicias: ck ? ck.rendasVitalicias || 0 : 0,
    custoSonhos: ck ? ck.custoSonhos || 0 : 0
  };
}

function wizCheckUp() {
  const w = wiz;
  const despTipo = {};
  for (const t of C.TIPOS_DESPESA) despTipo[t] = w.linhas[t].reduce((s, l) => s + C.equivalenteMensal({ ...l, valor: l.valor }), 0);
  const dividasSaldo = w.linhas.divida.reduce((s, l) => s + (l.saldoDevedor || 0), 0);
  return {
    fontes: w.fontes, entradas: w.fontes.reduce((s, f) => s + (f.valor || 0), 0), despesasPorTipo: despTipo,
    mesesMeta: w.mesesMeta, totalInvestido: w.totalInvestido, dividasSaldo,
    dividasAtrasadas: w.dividasAtrasadas, rendasVitalicias: w.rendasVitalicias, custoSonhos: w.custoSonhos
  };
}

function telaCheckUp(r) {
  if (r.arg === 'novo') return telaWizard();
  const s = S.obter();
  const ck = s.checkups[s.checkups.length - 1];
  if (!ck) return `${topo('Check Up Financeiro')}<section class="cartao"><p>O Check Up mostra o ponto de partida: Entradas, Despesas, Investimentos e Capacidade de Poupança.</p><a class="btn primario largo" href="#/checkup/novo">Fazer meu Check Up</a></section>`;
  return `${topo('Check Up Financeiro', { direita: `<span class="mini">feito em ${dataCurta(ck.data)}</span>` })}
    ${painelCheckUp(ck, s.config.taxa, true)}
    <div class="grade2"><a class="btn" href="#/checkup/novo">Novo Check Up</a><a class="btn escuro" href="#/recalibrar">Recalibrar (4 R)</a></div>
    ${s.checkups.length > 1 ? `<section class="cartao"><div class="rotulo">HISTÓRICO</div>${s.checkups.slice().reverse().map((c) => { const a = C.analisarCheckUp({ ...c, taxa: s.config.taxa }); return `<div class="linha-entre"><span>${dataCurta(c.data)}</span><span>${pct(a.capacidadePct)} de capacidade · ${C.ROTA.find((x) => x.id === a.etapa).nome}</span></div>`; }).join('')}</section>` : ''}`;
}

function painelCheckUp(ck, taxa, comTaxa) {
  const an = C.analisarCheckUp({ ...ck, taxa });
  const iEtapa = C.ROTA.findIndex((x) => x.id === an.etapa);
  const cores = { fundamental: 'fundamental', acordo: 'acordo', consumo: 'consumo', escolha: 'escolha', divida: 'divida' };
  const barra = C.TIPOS_DESPESA.map((t) => `<span class="${cores[t]}" style="flex:${ck.despesasPorTipo[t] || 0}"></span>`).join('');
  const legenda = C.TIPOS_DESPESA.map((t) => `<div class="linha-entre"><span><i class="ponto ${cores[t]}"></i>${C.TIPOS[t].nome}</span><span>${brl0(ck.despesasPorTipo[t])}${an.despesas ? ` · ${pct((ck.despesasPorTipo[t] || 0) / an.despesas)}` : ''}</span></div>`).join('');
  const passos = C.ROTA.map((e, i) => {
    const cls = i < iEtapa ? 'feito' : i === iEtapa ? 'atual' : '';
    let extra = '';
    if (e.id === 'liberdade') extra = `<div class="progresso"><span style="width:${Math.round(an.progressoLiberdade * 100)}%"></span></div><div class="mini">Capital de Liberdade: ${C.fmtCurto(an.capitalLiberdade)} · ${pct(an.progressoLiberdade)} do caminho</div>`;
    if (e.id === 'abundancia') extra = `<div class="mini">Para um padrão de vida de ${brl0(an.custoSonhos)} por mês: ${C.fmtCurto(an.capitalAbundancia)}</div>`;
    return `<div class="rota-passo ${cls}"><span class="bolinha">${i < iEtapa ? '✓' : i + 1}</span><div><strong>${e.nome}${i === iEtapa ? ' · você está aqui' : ''}</strong><div class="mini">${e.desc}</div>${extra}</div></div>`;
  }).join('');
  const taxas = C.TAXAS.map((t) => `<button type="button" class="chip ${taxa === t.valor ? 'ativo' : ''}" data-acao="taxa" data-taxa="${t.valor}">${t.nome} ${t.valor}%</button>`).join('');
  return `<div class="grade2">
      <div class="kpi"><div class="rotulo">ENTRADAS</div><div class="medio">${brl0(ck.entradas)}</div></div>
      <div class="kpi"><div class="rotulo">DESPESAS</div><div class="medio">${brl0(an.despesas)}</div></div>
      <div class="kpi"><div class="rotulo">INVESTIMENTOS</div><div class="medio">${brl0(an.reservas)}</div></div>
      <div class="kpi destaque ${an.capacidade < 0 ? 'ruim' : ''}"><div class="rotulo">CAPACIDADE DE POUPANÇA</div><div class="medio">${brl0(an.capacidade)} · ${pct(an.capacidadePct)}</div></div>
    </div>
    <p class="ajuda">Capacidade Financeira = Receitas − Despesas. É o valor que pode virar Aportes.</p>
    <section class="cartao"><div class="rotulo">PARA ONDE VÃO AS DESPESAS</div><div class="barra" role="img" aria-label="Despesas por tipo">${barra}</div>${legenda}</section>
    <section class="cartao"><div class="rotulo">INVESTIMENTOS</div>
      <div class="linha-entre"><span>Total investido hoje</span><span>${brl0(an.patrimonio)} · ${an.mesesReserva.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} meses</span></div>
      <div class="linha-entre"><span>Meta da Reserva de Segurança</span><span>${an.mesesMeta} meses × ${brl0(an.despesas)} = ${brl0(an.metaReserva)}</span></div>
      <div class="progresso"><span style="width:${Math.round(an.progressoReserva * 100)}%"></span></div>
      <div class="mini">${an.progressoReserva >= 1 ? 'Reserva de Segurança completa.' : `Faltam ${brl0(an.metaReserva - an.patrimonio)} para completar a Reserva de Segurança.`}</div>
    </section>
    ${ck.dividasSaldo ? `<section class="cartao"><div class="rotulo">DÍVIDAS</div><div class="linha-entre neg"><span>Saldo devedor</span><span>${brl0(ck.dividasSaldo)}</span></div></section>` : ''}
    ${ck.dividasAtrasadas ? `<div class="alerta perigo"><strong>Você marcou dívidas em atraso, rotativo do cartão ou cheque especial.</strong> São os juros mais caros do mercado: quite essas dívidas o mais rápido possível.<button type="button" class="btn largo" style="margin-top:10px" data-acao="metodos-dividas">Como quitar: Avalanche ou Bola de Neve</button></div>` : ''}
    <section class="cartao"><div class="rotulo">ROTA DO INVESTIDOR</div>${passos}
      <p class="proximo"><strong>Próximo passo:</strong> ${C.proximoPasso(an, ck)}</p>
      ${comTaxa ? `<div class="campo"><span class="rot">Taxa de retirada anual</span><div class="chips">${taxas}</div></div>
      <p class="aviso-legal">É a porcentagem do patrimônio que você retira por ano para pagar as contas. Quanto menor, mais segura (e maior o patrimônio exigido). <strong>Não é a taxa academicamente recomendada</strong>, mas pode ser usada com cautela. É uma estimativa simplificada, em valores de hoje, que não considera impostos, custos nem variações do mercado. Não é recomendação de investimento. Investimentos envolvem riscos e podem resultar em perdas.</p>` : ''}
    </section>`;
}

function telaWizard() {
  if (!wiz) wiz = novoWizard();
  const w = wiz;
  const passos = ['Entradas', 'Despesas', 'Reservas', 'Resultado'];
  const cab = `<div class="wiz-passos">${passos.map((p, i) => `<span class="${i + 1 === w.passo ? 'atual' : i + 1 < w.passo ? 'feito' : ''}">${i + 1}. ${p}</span>`).join('')}</div>`;
  let corpo = '';
  const inp = (path, v, extra = '') => `<input inputmode="decimal" data-wiz="${path}" value="${v ? num(v) : ''}" placeholder="0,00" ${extra}>`;
  if (w.passo === 1) {
    corpo = `<p>Quanto entra por mês? Liste todas as fontes de receita, em valor líquido.</p>
      ${w.fontes.map((f, i) => `<div class="wiz-linha"><input data-wiz="fontes.${i}.nome" value="${h(f.nome)}" aria-label="Nome da receita" maxlength="40">${inp(`fontes.${i}.valor`, f.valor, 'aria-label="Valor mensal"')}<button type="button" class="btn-icone" data-acao="wiz-rem" data-lista="fontes" data-i="${i}" aria-label="Remover">×</button></div>`).join('')}
      <button type="button" class="btn fantasma" data-acao="wiz-add-fonte">+ Outra receita</button>
      <div class="wiz-total">Entradas: <strong data-total="entradas"></strong></div>`;
  } else if (w.passo === 2) {
    corpo = `<p>Para onde vai o dinheiro? Classifique cada despesa pelo tipo e informe o valor mensal. Despesas Programadas (IPVA, IPTU, Natal) recebem o valor total e o mês. Eventuais (mecânico, dentista) recebem quanto guardar por mês.</p>
      ${C.TIPOS_DESPESA.map((tipo) => `<section class="wiz-grupo"><div class="grupo-cab ${C.TIPOS[tipo].cor}"><span>${C.TIPOS[tipo].nome} <span class="mini">${C.TIPOS[tipo].desc}</span></span><strong data-total="${tipo}"></strong></div>
        ${w.linhas[tipo].map((l, i) => `<div class="wiz-desp">
          <div class="wiz-linha"><input data-wiz="linhas.${tipo}.${i}.nome" value="${h(l.nome)}" aria-label="Nome da despesa" maxlength="40">${l.ritmo === 'programada' ? inp(`linhas.${tipo}.${i}.meta.valor`, l.meta && l.meta.valor, 'aria-label="Valor total"') : inp(`linhas.${tipo}.${i}.valor`, l.valor, 'aria-label="Valor mensal"')}<button type="button" class="btn-icone" data-acao="wiz-rem" data-lista="linhas.${tipo}" data-i="${i}" aria-label="Remover">×</button></div>
          <div class="wiz-sub"><select data-wiz="linhas.${tipo}.${i}.ritmo" aria-label="Ritmo">${opcoesRitmo(l.ritmo, false)}</select>
          ${l.ritmo === 'programada' ? `<input type="month" data-wiz="linhas.${tipo}.${i}.meta.mes" value="${h((l.meta && l.meta.mes) || '')}" aria-label="Mês da despesa"><label class="check"><input type="checkbox" data-wiz="linhas.${tipo}.${i}.meta.anual" ${l.meta && l.meta.anual ? 'checked' : ''}> todo ano</label>` : ''}
          ${tipo === 'divida' ? `<label class="mini-campo">saldo devedor ${inp(`linhas.${tipo}.${i}.saldoDevedor`, l.saldoDevedor, 'aria-label="Saldo devedor"')}</label>` : ''}</div>
        </div>`).join('')}
        <button type="button" class="btn fantasma pequeno" data-acao="wiz-add-desp" data-tipo="${tipo}">+ ${C.TIPOS[tipo].singular}</button></section>`).join('')}
      <div class="wiz-total">Despesas por mês: <strong data-total="despesas"></strong></div>`;
  } else if (w.passo === 3) {
    corpo = `<p>A Reserva de Segurança protege você dos imprevistos. Quantos meses de despesas você quer ter guardados?</p>
      <label>Meses de despesas na Reserva de Segurança<select data-wiz="mesesMeta">${[3, 6, 9, 12, 18, 24].map((m) => `<option value="${m}" ${m === w.mesesMeta ? 'selected' : ''}>${m} meses${m === 6 ? ' (mínimo recomendado)' : ''}</option>`).join('')}</select></label>
      <p class="ajuda">A Rota do Investidor sugere de 6 a 18 meses, conforme a estabilidade da sua renda.</p>
      <label>Quanto você tem investido hoje, no total?${inp('totalInvestido', w.totalInvestido)}</label>
      <p class="ajuda">Some só o seu patrimônio: poupança, CDB, Tesouro, fundos, ações, previdência. Não inclua o dinheiro já guardado para despesas Provisionadas (IPVA, férias, manutenção, possível desemprego): ele tem destino e não conta para a Rota. O app compara esse total com a meta da Reserva para ver se você está em Sobrevivência ou em Segurança Financeira.</p>
      <label class="check"><input type="checkbox" data-wiz="dividasAtrasadas" ${w.dividasAtrasadas ? 'checked' : ''}> Tenho dívidas em atraso, rotativo do cartão ou cheque especial</label>
      <details><summary>Para a Rota do Investidor (opcional)</summary>
        <label>Rendas vitalícias por mês (INSS, previdência vitalícia, pensão)${inp('rendasVitalicias', w.rendasVitalicias)}</label>
        <label>Padrão de vida dos sonhos por mês (para a Abundância)${inp('custoSonhos', w.custoSonhos)}</label>
      </details>`;
  } else {
    const ck = { ...wizCheckUp(), data: C.hoje() };
    corpo = painelCheckUp(ck, S.obter() ? S.obter().config.taxa : 4, true);
  }
  return `${topo('Check Up Financeiro', { voltar: '#/checkup' })}${cab}
    <form class="form wiz" data-form="wizard">${corpo}
      <div class="grade2">${w.passo > 1 ? '<button type="button" class="btn" data-acao="wiz-voltar">Voltar</button>' : '<span></span>'}
      ${w.passo < 4 ? '<button type="submit" class="btn primario">Continuar</button>' : '<button type="submit" class="btn primario">Salvar Check Up</button>'}</div>
    </form>`;
}

function definirCaminho(obj, caminho, valor) {
  const p = caminho.split('.');
  let o = obj;
  for (let i = 0; i < p.length - 1; i++) {
    if (o[p[i]] == null) o[p[i]] = {};
    o = o[p[i]];
  }
  o[p[p.length - 1]] = valor;
}

function atualizarTotaisWizard() {
  if (!wiz) return;
  const ck = wizCheckUp();
  const set = (k, v) => { const el = $(`[data-total="${k}"]`); if (el) el.textContent = brl(v); };
  set('entradas', ck.entradas);
  let tot = 0;
  for (const t of C.TIPOS_DESPESA) { set(t, ck.despesasPorTipo[t]); tot += ck.despesasPorTipo[t]; }
  set('despesas', tot);
}

function salvarWizard() {
  const ck = { id: S.novoId('ck'), data: C.hoje(), ...wizCheckUp() };
  const primeiro = !S.iniciado() || !S.obter().etiquetas.length;
  S.alterar((s) => {
    const vistos = new Set();
    for (const tipo of C.TIPOS_DESPESA) {
      for (const l of wiz.linhas[tipo]) {
        if (!l.nome.trim()) continue;
        const temValor = (l.valor || 0) > 0 || (l.meta && l.meta.valor > 0) || l.id;
        if (!temValor) continue;
        const dados = { nome: l.nome.trim(), tipo, ritmo: l.ritmo, valor: l.ritmo === 'programada' ? 0 : l.valor || 0, meta: l.ritmo === 'eventual' && l.meta && l.meta.valor && !l.meta.mes ? { valor: l.meta.valor } : l.ritmo === 'programada' ? { valor: (l.meta && l.meta.valor) || 0, mes: (l.meta && l.meta.mes) || C.somaMes(C.mesAtual(), 11), anual: !!(l.meta && l.meta.anual) } : undefined };
        if (tipo === 'divida') dados.saldoDevedor = l.saldoDevedor || 0;
        const ex = l.id && s.etiquetas.find((e) => e.id === l.id);
        if (ex) { Object.assign(ex, dados); if (!dados.meta) delete ex.meta; vistos.add(ex.id); }
        else { const id = S.novoId('et'); s.etiquetas.push({ id, ...dados }); vistos.add(id); }
      }
    }
    for (const e of s.etiquetas) if (e.tipo !== 'aporte' && !vistos.has(e.id)) e.arquivada = true;
    if (!s.etiquetas.some((e) => e.tipo === 'aporte')) {
      const an = C.analisarCheckUp({ ...ck, taxa: s.config.taxa });
      const cap = Math.max(0, an.capacidade);
      s.etiquetas.unshift({ id: S.novoId('et'), nome: 'Investimentos', tipo: 'aporte', ritmo: 'rotineira', valor: Math.round(cap / 100) * 100 });
    }
    s.checkups.push(ck);
    // As fontes de receita do Check Up alimentam as Entradas do plano.
    s.entradas = s.entradas || [];
    for (const fo of ck.fontes || []) {
      if (!fo.nome || !(fo.valor > 0)) continue;
      const e = s.entradas.find((x) => x.id === fo.id);
      if (e) Object.assign(e, { nome: fo.nome, valor: fo.valor }); else s.entradas.push({ id: fo.id, nome: fo.nome, valor: fo.valor });
    }
    s.config.entradasIniciadas = true;
  });
  wiz = null;
  S.pedirPersistencia();
  if (primeiro && !pro()) { ir('#/plano'); toast('Check Up salvo. Seu plano está pronto.'); return; }
  ir(primeiro ? '#/configurar' : '#/checkup');
  if (primeiro) toast('Check Up salvo. Agora configure seus Envelopes Digitais.');
  else toast('Check Up salvo.');
}

// ---------- Recalibrar ----------
function telaRecalibrar() {
  const s = S.obter();
  const ck = s.checkups[s.checkups.length - 1];
  const entradas = ck ? ck.entradas : 0;
  const secoes = ['fundamental', 'acordo', 'consumo', 'escolha'].map((tipo) => {
    const T = C.TIPOS[tipo];
    const ets = s.etiquetas.filter((e) => e.tipo === tipo && !e.arquivada).sort((a, b) => C.equivalenteMensal(b) - C.equivalenteMensal(a));
    return `<section class="cartao"><div class="grupo-cab cab-unica ${T.cor}"><span>${T.recal} ${T.nome}</span></div>
      <p class="mini">${{ fundamental: 'Mudanças estruturais: moradia, escola, plano de saúde. Demoram, mas liberam muito.', acordo: 'Ligue, negocie, troque de plano. Acordos existem para ser revistos.', consumo: 'Mesmas necessidades, menos gasto: marcas, quantidades, desperdício.', escolha: 'O que não passa no VONCAP sai do orçamento por enquanto.' }[tipo]}</p>
      ${ets.map((e) => e.ritmo === 'programada' && e.meta
        ? `<label class="recal-linha"><span>${h(e.nome)}<span class="mini" style="display:block">${e.meta.anual ? 'valor por ano' : 'valor total da meta'} · <span data-recal-eq="${e.id}">${num(C.equivalenteMensal(e))}</span>/mês</span></span><input inputmode="decimal" data-recal-meta="${e.id}" value="${num(e.meta.valor)}" aria-label="Valor da meta de ${h(e.nome)}"></label>`
        : `<label class="recal-linha"><span>${h(e.nome)}</span><input inputmode="decimal" data-recal="${e.id}" value="${num(e.valor)}" aria-label="Valor mensal de ${h(e.nome)}"></label>`).join('') || '<p class="vazio">Nenhuma etiqueta.</p>'}
    </section>`;
  }).join('');
  return `${topo('Recalibragem', { voltar: '#/etiquetas' })}
    <p>Nem sempre o orçamento vai funcionar 100%, e isso é normal. Ajuste os valores mensais na ordem dos 4 R.</p>
    <div class="cartao escuro"><div class="linha-entre"><span>Entradas (último Check Up)</span><span>${brl(entradas)}</span></div><div class="linha-entre"><span>Despesas planejadas</span><span data-recal-total></span></div><div class="linha-entre total"><span>Capacidade de Poupança</span><span data-recal-cap></span></div></div>
    ${secoes}
    <button class="btn primario largo" data-acao="salvar-recal">Salvar novos valores</button>`;
}

function atualizarRecal() {
  const el = $('[data-recal-total]');
  if (!el) return;
  const s = S.obter();
  const ck = s.checkups[s.checkups.length - 1];
  let tot = 0;
  for (const e of s.etiquetas) {
    if (e.arquivada || e.tipo === 'aporte') continue;
    const inp = $(`[data-recal="${e.id}"]`);
    const inpMeta = $(`[data-recal-meta="${e.id}"]`);
    if (inpMeta) {
      const eq = C.equivalenteMensal({ ...e, meta: { ...e.meta, valor: C.paraCentavos(inpMeta.value) } });
      const sp = $(`[data-recal-eq="${e.id}"]`); if (sp) sp.textContent = num(eq);
      tot += eq;
    } else tot += inp ? C.paraCentavos(inp.value) : C.equivalenteMensal(e);
  }
  el.textContent = brl(tot);
  const cap = (ck ? ck.entradas : 0) - tot;
  const c = $('[data-recal-cap]');
  c.textContent = brl(cap);
  c.classList.toggle('neg', cap < 0);
}

// ---------- Modo Basic ----------
// Planejado (aba Etiquetas) x realizado (Recebi, Repartir, Paguei, Provisionar, Corrigir saldo).
const ENVS_REP = ['aportes', 'pagamentos', 'corrente'];
const DESC_BASIC = {
  recebimento: 'Onde caem todas as entradas, até você repartir.',
  aportes: 'Investimentos e metas. Pague-se primeiro.',
  pagamentos: 'Contas do mês e provisões (IPVA, IPTU, Natal).',
  corrente: 'Livre para gastar: as Escolhas do dia a dia, sem culpa.'
};
const btnAjuda = `<button class="btn-icone" data-acao="ajuda" aria-label="Como o TAGOS funciona">${ic('ajuda')}</button>`;
const mesCurto = (m) => { const [a, mm] = m.split('-').map(Number); return `${MESES[mm - 1].slice(0, 3)}/${String(a).slice(2)}`; };
const nomeDoMes = (mes) => MESES[Number(mes.slice(5)) - 1];

function dica(id, texto) {
  const s = S.obter();
  if (s.config.dicas && s.config.dicas[id]) return '';
  return `<div class="alerta suave dica"><p>${texto}</p><button class="btn pequeno" data-acao="dica-ok" data-id="${id}">Entendi</button></div>`;
}

// Confirmação antes de qualquer registro: mostra o resumo e só grava no "Confirmar".
let aConfirmar = null;
function confirmar(titulo, corpo, botao, fn) {
  aConfirmar = fn;
  abrirFolha(`<h2>${titulo}</h2>${corpo}
    <div class="grade2"><button class="btn" data-acao="fechar-folha">Cancelar</button><button class="btn primario" data-acao="confirmar-ok">${botao}</button></div>`);
}

// Entradas recorrentes: vêm das fontes do Check Up na primeira vez.
function garantirEntradas() {
  const s = S.obter();
  if (!s || (s.entradas && s.entradas.length) || s.config.entradasIniciadas) return;
  const ck = s.checkups[s.checkups.length - 1];
  if (!ck || !ck.fontes) return;
  s.entradas = ck.fontes.filter((f) => f.nome && f.valor > 0).map((f) => ({ id: f.id, nome: f.nome, valor: f.valor }));
  s.config.entradasIniciadas = true;
  S.salvar();
}

function cartaoProvisoes(limite = 4) {
  const s = S.obter();
  const pv = C.provisoes(s, C.mesAtual());
  if (!pv.length) return '';
  return `<section class="cartao"><div class="linha-entre"><div class="rotulo">PROVISÕES</div><a class="link" href="#/panorama">próximos 12 meses</a></div>
    ${pv.slice(0, limite).map((p) => `<button class="prov-linha" data-acao="provisao" data-id="${p.id}">
      <span class="linha-entre"><span>${h(p.nome)} <span class="mini">· ${C.ENVELOPES[C.envelopeDaEtiqueta(p)].nome}${p.venc ? ` · ${mesCurto(p.venc)}` : ''}</span></span><span class="mini">${brl0(p.guardado)}${p.alvo ? ` de ${brl0(p.alvo)}` : ''}</span></span>
      ${p.alvo ? `<span class="progresso"><span style="width:${Math.round(p.progresso * 100)}%"></span></span>` : ''}</button>`).join('')}
    ${pv.length > limite ? `<a class="link" href="#/panorama">e mais ${pv.length - limite}</a>` : ''}
  </section>`;
}

function cartaoEntradas() {
  const s = S.obter();
  const mes = C.mesAtual();
  const ents = C.entradasAtivas(s);
  const linhas = ents.map((e) => {
    const rec = C.recebidoNoMes(s, e.id, mes);
    return `<div class="linha-acao"><span>${h(e.nome)}<span class="mini">${rec ? `recebido ${brl(rec)}${rec < e.valor ? ` de ${brl(e.valor)}` : ''}` : `a receber · ${brl(e.valor)}`}</span></span>
      ${rec < e.valor ? '<span class="tag neutra">A RECEBER</span>' : '<span class="tag ok">RECEBIDA</span>'}</div>`;
  }).join('');
  return `<section class="cartao"><div class="linha-entre"><div class="rotulo">ENTRADAS DE ${nomeDoMes(mes).toUpperCase()}</div><a class="link" href="#/etiquetas">cadastrar</a></div>
    ${linhas || '<p class="mini">Cadastre suas entradas (salário, pró-labore, aluguéis) na aba Etiquetas.</p>'}
    <p class="mini">Quando o dinheiro cair, registre no botão + (Recebi dinheiro).</p></section>`;
}

function telaInicioBasic() {
  const s = S.obter();
  const mes = C.mesAtual();
  const saldo = C.saldosEnvelopes(s);
  const livre = C.livreParaGastar(s, mes);
  const provCorr = C.provisionadoNoEnvelope(s, 'corrente', mes);
  const plano = C.planoMensal(s, mes);
  const exemplo = s.config.exemplo || s.config.nome === 'Exemplo';
  const ultimoBk = s.config.ultimoBackup ? (Date.now() - new Date(s.config.ultimoBackup)) / 864e5 : Infinity;
  let alerta = '';
  if (plano.corrente < 0) alerta = `<a class="alerta perigo" href="#/etiquetas"><strong>Seu plano passa das entradas em ${brl(-plano.corrente)}.</strong> Ajuste as etiquetas.</a>`;
  else if (!exemplo && (s.reparticoes.length > 1 || s.lancamentos.length > 5) && ultimoBk > 30) alerta = `<a class="alerta" href="#/config"><strong>Faça um backup.</strong> Seus dados vivem só neste aparelho.</a>`;
  return `${topo(nomeMes(mes), { direita: `${btnAjuda}<a href="#/config" class="btn-icone" aria-label="Ajustes">${ic('config')}</a>` })}
    ${exemplo ? `<div class="alerta"><strong>Você está vendo dados de exemplo.</strong> Quando quiser usar com os seus números, saia do exemplo.<button class="btn primario largo" style="margin-top:10px" data-acao="sair-exemplo">Sair do exemplo e começar</button></div>` : ''}
    ${dica('inicio', 'O caminho do dinheiro, sempre pelo botão +: 1) quando ele cair, toque em Recebi dinheiro; 2) toque em Repartir para mandar a cada envelope; 3) ao pagar uma conta, toque em Paguei. O que sobrar livre na Conta Corrente é seu para gastar sem culpa.')}
    ${s.etiquetas.length ? `<section class="cartao escuro livre">
      <div class="rotulo">LIVRE PARA GASTAR</div>
      <div class="grande ${livre < 0 ? 'neg' : ''}">${brl(livre)}</div>
      <div class="sub">Saldo da Conta Corrente (${brl(saldo.corrente)})${provCorr ? ` menos ${brl(provCorr)} provisionados nela` : ''}. Suas contas e provisões ficam em outros envelopes.</div>
      <button class="link-claro" data-acao="corrigir">Corrigir pelo saldo do banco</button></section>`
    : `<section class="cartao"><div class="rotulo">COMECE POR AQUI</div>
      <a class="linha-entre" href="#/checkup/novo"><span><strong>Check Up Financeiro</strong><br><span class="mini">Sua auto-avaliação: mostra para onde vai o dinheiro e já monta o seu plano.</span></span><span>›</span></a>
      <a class="linha-entre" href="#/etiquetas"><span><strong>Ou monte o plano à mão</strong><br><span class="mini">Direto nas etiquetas.</span></span><span>›</span></a></section>`}
    ${saldo.recebimento > 0 ? `<a class="cartao recebimento-cartao" href="#/repartir"><div class="linha-entre"><div><div class="rotulo">NO RECEBIMENTO</div><div class="medio">${brl(saldo.recebimento)}</div></div><span class="btn primario pequeno">Repartir</span></div><div class="mini">Dinheiro que entrou e ainda não foi para os envelopes.</div></a>` : ''}
    ${alerta}
    ${cartaoEntradas()}
    ${cartaoContas()}
    ${cartaoProvisoes()}
    ${cartaoRota()}`;
}

function telaEtiquetasBasic() {
  const s = S.obter();
  const mes = C.mesAtual();
  const p = C.planoMensal(s, mes);
  const ents = C.entradasAtivas(s);
  const grupoEntradas = `<section class="grupo">
      <div class="grupo-cab cab-plano entrada"><span>Entradas <span class="mini">o que você recebe por mês · Recebimento</span></span><span class="num">${num(p.renda)}</span></div>
      ${ents.map((e) => `<button class="linha-plano" data-acao="editar-entrada" data-id="${e.id}"><span class="nome">${h(e.nome)}<span class="mini">todo mês</span></span><span class="num">${num(e.valor)}</span></button>`).join('') || '<div class="vazio">Nenhuma entrada cadastrada ainda.</div>'}
      <button class="nova-et" data-acao="editar-entrada" data-id="">+ Nova entrada</button></section>`;
  const grupos = C.ORDEM.map((tipo) => {
    const T = C.TIPOS[tipo];
    const ets = s.etiquetas.filter((e) => e.tipo === tipo && !e.arquivada && !e.sistema);
    const tot = ets.reduce((t, e) => t + C.necessarioNoMes(s, e, mes), 0);
    const linhas = ets.map((e) => {
      const nec = C.necessarioNoMes(s, e, mes);
      const disp = C.disponivel(s, e.id, mes);
      let sub = 'todo mês';
      if (e.ritmo === 'programada' && e.meta && e.meta.valor) sub = `provisão · ${brl0(e.meta.valor)} em ${mesCurto(C.vencimentoEfetivo(e.meta, mes))}${e.meta.anual ? ', todo ano' : ''} · guardado ${brl0(disp)}`;
      else if (e.ritmo === 'eventual') sub = `provisão para imprevisto · guardado ${brl0(disp)}${e.meta && e.meta.valor ? ` de ${brl0(e.meta.valor)}` : ''}`;
      else if (e.tipo === 'aporte' && e.meta && e.meta.valor) sub = `meta ${brl0(e.meta.valor)} · guardado ${brl0(disp)}`;
      else if (e.tipo === 'divida' && e.saldoDevedor) sub = `todo mês · deve ${brl0(e.saldoDevedor)}`;
      return `<a class="linha-plano" href="#/etiqueta/${e.id}"><span class="nome">${h(e.nome)}<span class="mini">${sub}</span></span><span class="num">${num(nec)}</span></a>`;
    }).join('');
    return `<section class="grupo">
      <div class="grupo-cab cab-plano ${T.cor}"><span>${T.nome} <span class="mini">${T.desc} · ${C.ENVELOPES[T.env].nome}</span></span><span class="num">${num(tot)}</span></div>
      ${linhas || `<div class="vazio">Nenhuma etiqueta de ${T.nome.toLowerCase()} ainda.</div>`}
      <a class="nova-et" href="#/etiqueta/nova?tipo=${tipo}">+ Nova etiqueta</a></section>`;
  }).join('');
  return `${topo('Etiquetas', { direita: btnAjuda })}
    ${dica('etiquetas', 'Esta aba é o PLANO: o que você espera receber (Entradas) e para onde cada real deve ir (Saídas). Nada aqui mexe em saldo. O que acontece de verdade você registra no botão +.')}
    <section class="cartao escuro">
      <div class="rotulo">SEU PLANO PARA ${nomeDoMes(mes).toUpperCase()}</div>
      <div class="linha-entre"><span>Entradas</span><span>${brl(p.renda)}</span></div>
      <div class="linha-entre"><span>Aportes</span><span>− ${brl(p.aportes)}</span></div>
      <div class="linha-entre"><span>Pagamentos</span><span>− ${brl(p.pagamentos)}</span></div>
      <div class="linha-entre total"><span>Conta Corrente</span><span class="${p.corrente < 0 ? 'neg' : ''}">${brl(p.corrente)}</span></div>
      ${p.escolhas > 0 ? `<div class="mini">Inclui ${brl(p.escolhas)} das suas Escolhas.</div>` : ''}
    </section>
    ${p.corrente < 0 ? `<p class="alerta perigo">O plano passa das entradas em ${brl(-p.corrente)}. Diminua alguma etiqueta ou use a Recalibragem, na aba Check Up.</p>` : ''}
    <p class="mini">Valores deste mês, na ordem pague-se primeiro. Provisões mostram a parcela do mês e quanto já foi guardado.</p>
    ${grupoEntradas}
    ${grupos}
    <a class="btn fantasma largo" href="#/panorama">Ver os próximos 12 meses</a>`;
}

function folhaEntrada(id) {
  const s = S.obter();
  const e = id ? C.entradasAtivas(s).find((x) => x.id === id) : null;
  abrirFolha(`<h2>${e ? 'Editar entrada' : 'Nova entrada'}</h2>
    <p class="mini">Entradas que se repetem todo mês. Isto é plano: o saldo só muda quando você toca em Recebi.</p>
    <form class="form" data-form="entrada" data-id="${e ? e.id : ''}">
      <label>Nome<input name="nome" value="${h(e ? e.nome : '')}" maxlength="40" placeholder="Salário, pró-labore, aluguel" required ${e ? '' : 'data-autofoco'}></label>
      <label>Valor por mês (líquido)<input name="valor" inputmode="decimal" value="${e ? num(e.valor) : ''}" placeholder="0,00"></label>
      <button class="btn primario largo" type="submit">Salvar</button>
      ${e ? `<button class="btn perigo-fantasma largo" type="button" data-acao="excluir-entrada" data-id="${e.id}">Excluir entrada</button>` : ''}
    </form>`);
}

// Recebi: valor cadastrado sugerido, editável, e confirmação.
function folhaRecebi(id) {
  const s = S.obter();
  const mes = C.mesAtual();
  const e = id ? C.entradasAtivas(s).find((x) => x.id === id) : null;
  if (id === undefined) {
    const ents = C.entradasAtivas(s);
    abrirFolha(`<h2>Recebi dinheiro</h2><p class="mini">Qual entrada caiu na conta?</p>
      <div class="lista">${ents.map((x) => { const r = C.recebidoNoMes(s, x.id, mes); return `<button class="linha-acao botao" data-acao="recebi" data-id="${x.id}"><span>${h(x.nome)}<span class="mini">${r ? `já recebido ${brl(r)} este mês` : `previsto ${brl(x.valor)}`}</span></span><span>›</span></button>`; }).join('')}
      <button class="linha-acao botao" data-acao="recebi" data-id=""><span>Outra entrada (avulsa)<span class="mini">um valor que não se repete</span></span><span>›</span></button></div>`);
    return;
  }
  const sug = e ? Math.max(0, e.valor - C.recebidoNoMes(s, e.id, mes)) || e.valor : 0;
  abrirFolha(`<h2>${e ? `Recebi: ${h(e.nome)}` : 'Recebi outra entrada'}</h2>
    <form class="form" data-form="recebi" data-id="${e ? e.id : ''}">
      ${e ? '' : '<label>Descrição<input name="descricao" maxlength="40" placeholder="ex.: venda, reembolso, bônus" data-autofoco></label>'}
      <label>Valor que caiu na conta<input name="valor" inputmode="decimal" value="${sug ? num(sug) : ''}" placeholder="0,00" ${e ? 'data-autofoco' : ''}></label>
      <label>Data<input name="data" type="date" value="${C.hoje()}"></label>
      <p class="mini">O valor entra no envelope Recebimento. Depois é só Repartir.</p>
      <button class="btn primario largo" type="submit">Continuar</button>
    </form>`);
}

// Paguei: contas do mês (Pagamentos) e provisões com saldo guardado.
function folhaPagar() {
  const s = S.obter();
  const mes = C.mesAtual();
  const contas = C.contasAPagar(s, mes);
  const prov = C.provisoes(s, mes).filter((p) => C.envelopeDaEtiqueta(p) === 'pagamentos' || p.guardado > 0);
  abrirFolha(`<h2>Paguei uma conta</h2>
    <div class="rotulo">CONTAS DE ${nomeDoMes(mes).toUpperCase()} · PAGAMENTOS</div>
    <div class="lista">${contas.map((c) => `<button class="linha-acao botao" data-acao="pagar" data-id="${c.id}"><span>${h(c.nome)}<span class="mini">${c.pago ? `pago ${brl(c.pago)} de ${brl(c.plano)}` : `previsto ${brl(c.plano)}`}</span></span><span>›</span></button>`).join('') || '<p class="mini">Nenhuma conta mensal no plano.</p>'}</div>
    ${prov.length ? `<div class="rotulo">PROVISÕES</div><div class="lista">${prov.map((p) => `<button class="linha-acao botao" data-acao="pagar" data-id="${p.id}"><span>${h(p.nome)}<span class="mini">guardado ${brl(p.guardado)}${p.alvo ? ` de ${brl(p.alvo)}` : ''} · ${C.ENVELOPES[C.envelopeDaEtiqueta(p)].nome}</span></span><span>›</span></button>`).join('')}</div>` : ''}`);
}

function folhaPagarEtiqueta(id) {
  const s = S.obter();
  const mes = C.mesAtual();
  const e = s.etiquetas.find((x) => x.id === id);
  if (!e) return;
  const prov = C.provisoes(s, mes).find((p) => p.id === id);
  const conta = C.contasAPagar(s, mes).find((c) => c.id === id);
  const sug = prov ? Math.max(0, prov.alvo ? Math.min(prov.guardado, prov.alvo) : prov.guardado) : conta ? conta.falta || conta.plano : 0;
  const env = C.envelopeDaEtiqueta(e);
  abrirFolha(`<h2>Paguei: ${h(e.nome)}</h2>
    <p class="mini">${prov ? `Provisão com ${brl(prov.guardado)} guardados.` : conta ? `Previsto ${brl(conta.plano)} no mês${conta.pago ? `, já pago ${brl(conta.pago)}` : ''}.` : ''}</p>
    <form class="form" data-form="pagar" data-id="${e.id}">
      <label>Valor pago<input name="valor" inputmode="decimal" value="${sug ? num(sug) : ''}" placeholder="0,00" data-autofoco></label>
      <label>Data<input name="data" type="date" value="${C.hoje()}"></label>
      <p class="mini">Sai do envelope ${C.ENVELOPES[env].nome}.</p>
      <button class="btn primario largo" type="submit">Continuar</button>
    </form>`);
}

// Conta da lista "Contas do mês" que corresponde à etiqueta paga (para sugerir a marcação).
function contaCorrespondente(s, et, mes) {
  const itens = (s.contas && s.contas.meses[mes]) || [];
  const nome = et.nome.toLowerCase();
  return itens.find((it) => !it.pago && (it.etiquetaId === et.id || (it.etiqueta || '').toLowerCase() === nome || it.nome.toLowerCase() === nome));
}

// Provisionar: separa parte do dinheiro de um envelope numa provisão.
function folhaProvisionar() {
  const s = S.obter();
  const mes = C.mesAtual();
  const pv = C.provisoes(s, mes);
  if (!pv.length) { abrirFolha('<h2>Provisionar</h2><p>Você ainda não tem provisões. Crie uma na aba Etiquetas: escolha o ritmo "Conta com data" ou "Imprevisto". Sonhos e investimentos ficam em Aportes; as demais provisões ficam em Pagamentos.</p><a class="btn primario largo" href="#/etiquetas">Ir para Etiquetas</a>'); return; }
  const saldo = C.saldosEnvelopes(s);
  const opcoes = ENVS_REP.map((env) => {
    const doEnv = pv.filter((p) => C.envelopeDaEtiqueta(p) === env);
    return doEnv.length ? `<optgroup label="${C.ENVELOPES[env].nome}">${doEnv.map((p) => `<option value="${p.id}">${h(p.nome)} · guardado ${brl0(p.guardado)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  abrirFolha(`<h2>Provisionar</h2>
    <p class="mini">Separe um valor que já está num envelope para uma provisão. O dinheiro não sai do envelope: só deixa de estar livre.</p>
    <form class="form" data-form="provisionar">
      <label>Provisão<select name="id">${opcoes}</select></label>
      <label>Valor<input name="valor" inputmode="decimal" placeholder="0,00"></label>
      <p class="mini">Livre hoje: Aportes ${brl(saldo.aportes - C.provisionadoNoEnvelope(s, 'aportes', mes))} · Pagamentos ${brl(saldo.pagamentos - C.provisionadoNoEnvelope(s, 'pagamentos', mes))} · Conta Corrente ${brl(C.livreParaGastar(s, mes))}</p>
      <button class="btn primario largo" type="submit">Continuar</button>
    </form>`);
}

// Corrigir o Livre para gastar pelo saldo real da Conta Corrente.
function folhaCorrigir() {
  const s = S.obter();
  const mes = C.mesAtual();
  const saldo = C.saldosEnvelopes(s).corrente;
  const prov = C.provisionadoNoEnvelope(s, 'corrente', mes);
  abrirFolha(`<h2>Corrigir pelo saldo do banco</h2>
    <p class="mini">Você não precisa anotar cada gasto do dia a dia. De vez em quando, olhe o saldo da Conta Corrente no banco e informe aqui.</p>
    <form class="form" data-form="corrigir">
      <label>Saldo da Conta Corrente no banco hoje<input name="valor" inputmode="decimal" value="${num(saldo)}" data-autofoco></label>
      <p class="mini">No app: ${brl(saldo)}${prov ? `, dos quais ${brl(prov)} estão provisionados` : ''}.</p>
      <button class="btn primario largo" type="submit">Continuar</button>
    </form>`);
}

function folhaSeparacao() {
  const s = S.obter();
  const mes = C.mesAtual();
  const sep = C.separacaoCorrente(s, mes);
  abrirFolha(`<h2>Como está separado</h2>
    <p class="mini">Quanto você ainda tem para cada tipo de gasto na Conta Corrente. O que não for separado fica como Livre.</p>
    <form class="form" data-form="separacao" data-saldo="${sep.saldo}">
      ${sep.itens.map((i) => `<label>${h(i.nome)}<input name="${i.id}" data-sep inputmode="decimal" value="${num(i.repartido)}"></label>`).join('')}
      <div class="linha-entre"><span>Livre (sem destino)</span><strong data-sep-livre>${brl(sep.livre)}</strong></div>
      <p class="mini">Saldo da Conta Corrente: ${brl(sep.saldo)}.</p>
      <button class="btn primario largo" type="submit">Salvar</button>
    </form>`);
}

function atualizarSeparacao() {
  const f = $('form[data-form="separacao"]');
  if (!f) return;
  const soma = $$('[data-sep]').reduce((t, el) => t + Math.max(0, C.paraCentavos(el.value)), 0);
  const livre = Number(f.dataset.saldo) - soma;
  const el = $('[data-sep-livre]');
  el.textContent = brl(livre);
  el.classList.toggle('neg', livre < 0);
}

function folhaAplicarLista() {
  const s = S.obter();
  const aps = C.aportesNaConta(s, C.mesAtual());
  abrirFolha(`<h2>Investi ou guardei</h2><p class="mini">Dinheiro que saiu da conta de Aportes: para a corretora (Investi) ou para a caixinha de um sonho ou meta (Guardei).</p>
    <div class="lista">${aps.map((x) => `<button class="linha-acao botao" data-acao="aplicar" data-id="${x.id}"><span>${h(x.nome)}<span class="mini">${x.naConta ? `na conta ${brl(x.naConta)}` : 'nada parado na conta'}</span></span><span>${x.meta ? 'Guardei' : 'Investi'} ›</span></button>`).join('') || '<p class="mini">Nenhuma etiqueta de Aportes.</p>'}</div>`);
}

function folhaAplicar(id) {
  const s = S.obter();
  const x = C.aportesNaConta(s, C.mesAtual()).find((a) => a.id === id);
  if (!x) return;
  abrirFolha(`<h2>${x.meta ? 'Guardei' : 'Investi'}: ${h(x.nome)}</h2>
    <form class="form" data-form="aplicar" data-id="${x.id}">
      <label>Valor<input name="valor" inputmode="decimal" value="${x.naConta ? num(x.naConta) : ''}" placeholder="0,00" data-autofoco></label>
      <label>Data<input name="data" type="date" value="${C.hoje()}"></label>
      <p class="mini">Sai da conta de Aportes.${x.meta ? ' O sonho continua contando como guardado.' : ''}</p>
      <button class="btn primario largo" type="submit">Continuar</button>
    </form>`);
}

function folhaMais() {
  abrirFolha(`<h2>O que aconteceu?</h2>
    <p class="mini">Registre aqui o que aconteceu de verdade. O planejado fica na aba Etiquetas.</p>
    <div class="menu-mais">
      <button class="btn largo" data-acao="recebi">Recebi dinheiro</button>
      <a class="btn largo" href="#/repartir">Repartir entre os envelopes</a>
      <button class="btn largo" data-acao="menu-pagar">Paguei uma conta</button>
      <button class="btn largo" data-acao="menu-aplicar">Investi ou guardei (Aportes)</button>
      <button class="btn largo" data-acao="menu-provisionar">Provisionar</button>
      <button class="btn largo" data-acao="corrigir">Corrigir o saldo da Conta Corrente</button>
    </div>`);
}

function telaRepartir() {
  const s = S.obter();
  const mes = C.mesAtual();
  const total = Math.max(0, C.saldosEnvelopes(s).recebimento);
  const p = C.planoMensal(s, mes);
  const rep = C.repartidoNoMes(s, mes);
  const feito = rep.aportes + rep.pagamentos + rep.corrente > 0 ? `<section class="cartao"><div class="rotulo">JÁ REPARTIDO EM ${nomeDoMes(mes).toUpperCase()}</div>
      ${ENVS_REP.map((k) => `<div class="linha-entre"><span>${C.ENVELOPES[k].nome}</span><span>${brl(rep[k])} <span class="mini">de ${brl(Math.max(0, p[k]))}</span></span></div>`).join('')}</section>` : '';
  if (total <= 0) {
    return `${topo('Repartir', { voltar: '#/inicio' })}
      <section class="cartao"><p><strong>O Recebimento está vazio.</strong></p><p class="mini">Quando o dinheiro cair na conta, registre no botão + (Recebi dinheiro) e volte aqui.</p>
      </section>${feito}`;
  }
  const sug = C.sugestaoRepartir(s, mes, total);
  const falta = ENVS_REP.reduce((t, k) => t + Math.max(0, p[k] - rep[k]), 0);
  const aviso = total > falta && falta > 0 ? `<p class="mini">O plano do mês pede ${brl(falta)}. A sugestão reparte só isso; os outros ${brl(total - falta)} ficam no Recebimento. Se quiser, aumente algum valor (por exemplo, Aportes).</p>`
    : total < falta ? `<p class="mini"><strong>Faltam ${brl(falta - total)} para o plano do mês.</strong> A sugestão cobre primeiro Aportes, depois Pagamentos, e o que faltar sai da Conta Corrente. Quando entrar mais dinheiro, reparta de novo: o app completa o que faltou.</p>`
    : falta === 0 ? '<p class="mini">O plano deste mês já foi todo repartido. Decida para onde vai este dinheiro.</p>' : '';
  const linha = (k) => `<label class="rep-linha ${k}"><span><strong>${C.ENVELOPES[k].nome}</strong><span class="mini">${s.bancos[k] ? h(s.bancos[k]) + ' · ' : ''}${DESC_BASIC[k]}</span><span class="mini">sugestão: ${brl(sug[k])}</span></span>
      <input inputmode="decimal" name="${k}" data-rep="${k}" value="${num(sug[k])}" aria-label="Valor para ${C.ENVELOPES[k].nome}"></label>`;
  return `${topo('Repartir', { voltar: '#/inicio', direita: btnAjuda })}
    ${dica('repartir', 'Repartir é mandar o dinheiro do Recebimento para os envelopes. Os valores já vêm sugeridos pelo seu plano. Faça as transferências no banco, ajuste aqui se fez diferente e toque em Repartir.')}
    <section class="cartao escuro"><div class="rotulo">NO RECEBIMENTO</div><div class="grande" data-rep-para="${total}">${brl(total)}</div>
      <div class="sub">${s.bancos.recebimento ? h(s.bancos.recebimento) : 'Dinheiro que entrou e ainda não tem destino.'}</div></section>
    <form class="cartao form" data-form="repartir">
      <div class="rotulo">PARA ONDE VAI</div>
      <p class="mini">Na ordem pague-se primeiro.</p>
      ${aviso}
      ${ENVS_REP.map(linha).join('')}
      <div class="linha-entre total"><span>Total</span><span data-rep-total></span></div>
      <p class="mini" data-rep-fica></p>
      <button class="btn primario largo" type="submit">Repartir</button>
    </form>
    ${feito}`;
}

function atualizarRepartir() {
  const tot = $('[data-rep-total]');
  if (!tot) return;
  const para = Number($('[data-rep-para]').dataset.repPara);
  const soma = $$('[data-rep]').reduce((t, el) => t + Math.max(0, C.paraCentavos(el.value)), 0);
  tot.textContent = brl(soma);
  const fica = $('[data-rep-fica]');
  fica.classList.toggle('neg', soma > para);
  fica.textContent = soma > para ? `Passa ${brl(soma - para)} do que há no Recebimento.` : soma < para ? `Ficam ${brl(para - soma)} no Recebimento para repartir depois.` : 'Todo o dinheiro ganha um destino.';
}

// Registra a repartição: transferências entre envelopes e o valor de cada etiqueta.
function executarRepartir(vals) {
  const mes = C.mesAtual();
  S.alterar((st) => {
    st.reparticoes = st.reparticoes || [];
    const repId = S.novoId('r');
    const alloc = {};
    const o = (st.orcamento[mes] = st.orcamento[mes] || {});
    for (const k of ENVS_REP) {
      const v = vals[k];
      if (!(v > 0)) continue;
      const { dado, resto } = C.alocarRepartir(st, mes, k, v);
      if (resto > 0) { const et = etiquetaPadrao(st, k); dado[et.id] = (dado[et.id] || 0) + resto; }
      for (const [id, x] of Object.entries(dado)) { o[id] = (o[id] || 0) + x; alloc[id] = (alloc[id] || 0) + x; }
      st.lancamentos.push({ id: S.novoId('l'), tipo: 'transferencia', data: C.hoje(), valor: v, de: 'recebimento', para: k, descricao: 'Repartir', origem: 'repartir', repId });
    }
    st.reparticoes.push({ id: repId, data: C.hoje(), mes, aportes: vals.aportes || 0, pagamentos: vals.pagamentos || 0, corrente: vals.corrente || 0, alloc });
  });
  ir('#/inicio');
  render();
  toast('Repartido. Os saldos dos envelopes foram atualizados.');
}

// Etiqueta que recebe o que sobra de um envelope depois do plano.
function etiquetaPadrao(st, env) {
  const ativa = (e) => !e.arquivada;
  if (env === 'aportes') {
    const e = st.etiquetas.find((x) => ativa(x) && !x.sistema && x.tipo === 'aporte' && x.ritmo === 'rotineira') || st.etiquetas.find((x) => ativa(x) && x.tipo === 'aporte');
    if (e) return e;
    const novo = { id: S.novoId('et'), nome: 'Investimentos', tipo: 'aporte', ritmo: 'rotineira', valor: 0 };
    st.etiquetas.unshift(novo);
    return novo;
  }
  const sis = env === 'corrente' ? 'livre' : 'folga';
  let e = st.etiquetas.find((x) => x.sistema === sis && ativa(x));
  if (!e) {
    e = env === 'corrente'
      ? { id: S.novoId('et'), nome: 'Livre para gastar', tipo: 'escolha', ritmo: 'rotineira', valor: 0, sistema: 'livre' }
      : { id: S.novoId('et'), nome: 'Folga de Pagamentos', tipo: 'consumo', ritmo: 'eventual', valor: 0, sistema: 'folga' };
    st.etiquetas.push(e);
  }
  return e;
}

function telaEnvelopesBasic() {
  const s = S.obter();
  const mes = C.mesAtual();
  const p = C.planoMensal(s, mes);
  const rep = C.repartidoNoMes(s, mes);
  const saldo = C.saldosEnvelopes(s);
  const contas = C.contasAPagar(s, mes);
  const cartao = (k, extra = '') => {
    const prov = C.provisionadoNoEnvelope(s, k, mes);
    const alvo = Math.max(0, p[k]);
    return `<div class="env-cartao ${k}">
      <div class="linha-entre"><div><div class="rotulo">${C.ENVELOPES[k].nome}</div><div class="mini">${h(s.bancos[k] || 'conta não definida')}</div></div><div class="medio">${brl(saldo[k])}</div></div>
      <div class="mini">${DESC_BASIC[k]}</div>
      ${prov ? `<div class="linha-entre mini"><span>Provisionado</span><span>${brl(prov)}</span></div><div class="linha-entre mini"><span>${k === 'corrente' ? 'Livre para gastar' : 'Livre'}</span><span>${brl(saldo[k] - prov)}</span></div>` : ''}
      <div class="linha-entre mini"><span>Repartido em ${nomeDoMes(mes)}</span><span>${brl(rep[k])} de ${brl(alvo)}</span></div>
      <div class="progresso"><span style="width:${alvo > 0 ? Math.min(100, Math.round((rep[k] / alvo) * 100)) : 0}%"></span></div>
      ${extra}</div>`;
  };
  const aPagar = contas.length ? `<div class="rotulo" style="margin-top:6px">A PAGAR EM ${nomeDoMes(mes).toUpperCase()}</div>
    ${contas.map((c) => `<div class="linha-acao"><span>${h(c.nome)}<span class="mini">${c.falta ? `${c.pago ? `pago ${brl(c.pago)} · ` : ''}falta ${brl(c.falta)}` : `pago ${brl(c.pago)}`}</span></span>${c.falta ? `<button class="btn pequeno" data-acao="pagar" data-id="${c.id}">Paguei</button>` : '<span class="tag ok">PAGO</span>'}</div>`).join('')}` : '';
  const aps = C.aportesNaConta(s, mes);
  const aAplicar = aps.length ? `<div class="rotulo" style="margin-top:6px">INVESTIR E GUARDAR</div>
    ${aps.map((x) => `<div class="linha-acao"><span>${h(x.nome)}<span class="mini">${x.naConta ? `na conta ${brl(x.naConta)}` : 'nada parado na conta'}${x.meta ? ` · guardado ${brl(x.guardado)}${x.alvo ? ` de ${brl(x.alvo)}` : ''}` : x.aplicado ? ` · investido ${brl(x.aplicado)}` : ''}</span></span>${x.naConta ? `<button class="btn pequeno" data-acao="aplicar" data-id="${x.id}">${x.meta ? 'Guardei' : 'Investi'}</button>` : ''}</div>`).join('')}` : '';
  const sep = C.separacaoCorrente(s, mes);
  const separado = sep.itens.length ? `<div class="rotulo" style="margin-top:6px">COMO FICOU SEPARADO EM ${nomeDoMes(mes).toUpperCase()}</div>
    ${sep.itens.map((i) => `<div class="linha-entre mini"><span>${h(i.nome)}</span><span>${brl(i.repartido)}${i.plano && i.repartido < i.plano ? ` de ${brl(i.plano)}` : ''}</span></div>`).join('')}
    <div class="linha-entre mini"><span>Livre (sem destino)</span><span class="${sep.livre < 0 ? 'neg' : ''}">${brl(sep.livre)}</span></div>
    <p class="mini">Uma referência de quanto você tem para cada tipo de gasto. Não precisa anotar os gastos; se quiser, ajuste os valores.</p>
    <button class="btn pequeno" data-acao="ajustar-separacao">Ajustar valores</button>` : '';
  return `${topo('Envelopes Digitais', { direita: `${btnAjuda}<a href="#/configurar" class="btn-icone" aria-label="Configurar envelopes">${ic('config')}</a>` })}
    ${dica('envelopes', 'Aqui estão os saldos de verdade de cada envelope. Eles mudam quando você Recebe, Reparte, Paga, Provisiona ou corrige um saldo. Toque na engrenagem para dizer quais são as suas contas no banco.')}
    <div class="env-cartao recebimento"><div class="linha-entre"><div><div class="rotulo">Recebimento</div><div class="mini">${h(s.bancos.recebimento || 'conta não definida')}</div></div><div class="medio">${brl(saldo.recebimento)}</div></div>
      <div class="mini">${DESC_BASIC.recebimento}</div>
      ${saldo.recebimento > 0 ? '<a class="btn primario pequeno" href="#/repartir">Repartir</a>' : ''}</div>
    ${cartao('aportes', aAplicar)}
    ${cartao('pagamentos', aPagar)}
    ${cartao('corrente', `${separado}<button class="btn pequeno" data-acao="corrigir">Corrigir pelo saldo do banco</button>`)}
    <button class="btn largo" data-acao="menu-provisionar">Provisionar</button>
    ${cartaoProvisoes(8)}
    ${cartaoContas(true)}
    <a class="btn fantasma largo" href="#/lancamentos">Histórico do que aconteceu</a>`;
}

function telaHistoricoBasic(r) {
  const s = S.obter();
  const mes = r.params.get('mes') || C.mesAtual();
  const ets = Object.fromEntries(s.etiquetas.map((e) => [e.id, e]));
  const itens = [];
  const reps = (s.reparticoes || []).filter((x) => x.mes === mes || C.mesDe(x.data) === mes);
  const repIds = new Set(reps.map((x) => x.id));
  for (const x of reps) {
    const partes = ENVS_REP.filter((k) => x[k] > 0).map((k) => `${C.ENVELOPES[k].nome} ${brl(x[k])}`).join(' · ');
    itens.push({ data: x.data, ord: x.id, titulo: 'Repartir', sub: partes, valor: brl(ENVS_REP.reduce((t, k) => t + (x[k] || 0), 0)), cls: 'neutro', tipo: 'rep', id: x.id });
  }
  for (const x of (s.provisionamentos || []).filter((p) => p.mes === mes)) {
    const et = ets[x.etiquetaId];
    itens.push({ data: x.data, ord: x.id, titulo: `Provisão: ${et ? et.nome : 'etiqueta'}`, sub: `no envelope ${C.ENVELOPES[C.envelopeDaEtiqueta(et)].nome}`, valor: brl(x.valor), cls: 'neutro', tipo: 'prov', id: x.id });
  }
  for (const l of s.lancamentos.filter((l) => C.mesDe(l.data) === mes && !(l.repId && repIds.has(l.repId)))) {
    const et = ets[l.etiquetaId];
    let titulo, sub, valor, cls = '';
    if (l.tipo === 'transferencia') { titulo = l.descricao || 'Transferência'; sub = `${C.ENVELOPES[l.de].nome} → ${C.ENVELOPES[l.para].nome}`; valor = brl(l.valor); cls = 'neutro'; }
    else if (l.tipo === 'aplicacao') { titulo = l.descricao || 'Investi'; sub = 'saiu da conta de Aportes'; valor = '− ' + brl(l.valor); }
    else if (l.tipo === 'entrada') { titulo = l.descricao || 'Entrada'; sub = l.origem === 'ajuste' ? 'correção de saldo' : `no envelope ${C.ENVELOPES[l.envelope || 'recebimento'].nome}`; valor = brl(l.valor); cls = 'pos'; }
    else if (l.tipo === 'fatura') { titulo = l.descricao || 'Pagamento da fatura'; sub = 'Pagamentos'; valor = '− ' + brl(l.valor); }
    else { titulo = l.descricao || (et ? et.nome : 'Saída'); sub = l.envelope === 'fora' ? 'do que já estava guardado' : (et ? `${h(et.nome)} · ${C.ENVELOPES[C.envelopeDaEtiqueta(et)].nome}` : 'sem etiqueta'); valor = '− ' + brl(l.valor); }
    itens.push({ data: l.data, ord: l.id, titulo, sub, valor, cls, tipo: 'lanc', id: l.id });
  }
  itens.sort((a, b) => (b.data + b.ord).localeCompare(a.data + a.ord));
  const porDia = {};
  for (const i of itens) (porDia[i.data] = porDia[i.data] || []).push(i);
  const linha = (i) => `<div class="linha-lanc"><span><span class="t">${h(i.titulo)}</span><span class="mini">${i.sub}</span></span><span class="hist-dir"><span class="num ${i.cls}">${i.valor}</span><button class="link-btn" data-acao="cancelar-hist" data-tipo="${i.tipo}" data-id="${i.id}">Cancelar</button></span></div>`;
  return `${topo('Histórico', { voltar: '#/envelopes', direita: `<div class="nav-mes"><a href="#/lancamentos?mes=${C.somaMes(mes, -1)}" class="btn-icone" aria-label="Mês anterior">‹</a><span>${nomeMes(mes)}</span><a href="#/lancamentos?mes=${C.somaMes(mes, 1)}" class="btn-icone" aria-label="Próximo mês">›</a></div>` })}
    ${dica('historico', 'Tudo o que você registrou pelo botão +. Se algo foi lançado por engano, toque em Cancelar: os saldos voltam a ser como antes.')}
    ${itens.length ? Object.entries(porDia).map(([d, ls]) => `<div class="dia">${dataCurta(d)}</div><div class="cartao lista">${ls.map(linha).join('')}</div>`).join('') : '<p class="vazio">Nada registrado neste mês.</p>'}`;
}

function cancelarHistorico(tipo, id) {
  const s = S.obter();
  if (tipo === 'rep') {
    const x = (s.reparticoes || []).find((r) => r.id === id);
    if (!x) return;
    confirmar('Cancelar repartição?', `<p>Os ${brl(ENVS_REP.reduce((t, k) => t + (x[k] || 0), 0))} voltam para o Recebimento e saem das etiquetas para onde foram.</p><p class="mini">Se você já fez as transferências no banco, desfaça lá também.</p>`, 'Cancelar repartição', () => {
      S.alterar((st) => {
        st.lancamentos = st.lancamentos.filter((l) => l.repId !== id);
        const o = st.orcamento[x.mes] || {};
        for (const [eid, v] of Object.entries(x.alloc || {})) { o[eid] = (o[eid] || 0) - v; if (!o[eid]) delete o[eid]; }
        st.reparticoes = st.reparticoes.filter((r) => r.id !== id);
      });
      render(); toast('Repartição cancelada.');
    });
  } else if (tipo === 'prov') {
    const x = (s.provisionamentos || []).find((p) => p.id === id);
    if (!x) return;
    const et = s.etiquetas.find((e) => e.id === x.etiquetaId);
    confirmar('Cancelar provisão?', `<p>Os ${brl(x.valor)} de "${h(et ? et.nome : 'etiqueta')}" voltam a ficar livres no envelope.</p>`, 'Cancelar provisão', () => {
      S.alterar((st) => {
        const o = (st.orcamento[x.mes] = st.orcamento[x.mes] || {});
        o[x.etiquetaId] = (o[x.etiquetaId] || 0) - x.valor;
        o[x.padraoId] = (o[x.padraoId] || 0) + x.valor;
        for (const k of [x.etiquetaId, x.padraoId]) if (!o[k]) delete o[k];
        st.provisionamentos = st.provisionamentos.filter((p) => p.id !== id);
      });
      render(); toast('Provisão cancelada.');
    });
  } else {
    const l = s.lancamentos.find((x) => x.id === id);
    if (!l) return;
    confirmar('Cancelar lançamento?', `<p>"${h(l.descricao || 'Lançamento')}" de ${brl(l.valor)} sai do histórico e os saldos voltam a ser como antes.</p>`, 'Cancelar lançamento', () => {
      S.alterar((st) => { st.lancamentos = st.lancamentos.filter((x) => x.id !== id); });
      render(); toast('Lançamento cancelado.');
    });
  }
}

function telaPanorama() {
  const s = S.obter();
  const mes = C.mesAtual();
  const pan = C.panorama(s, mes);
  const p = C.planoMensal(s, mes);
  const evs = C.provisoes(s, mes).filter((x) => !x.venc);
  const blocos = pan.map((m) => {
    const soma = m.itens.reduce((t, i) => t + i.valor, 0);
    if (!m.itens.length) return `<div class="pan-vazio"><span>${nomeMes(m.mes)}</span><span class="mini">só o plano de todo mês</span></div>`;
    return `<section class="cartao"><div class="linha-entre"><div class="rotulo">${nomeMes(m.mes).toUpperCase()}</div>${soma ? `<span class="mini">${brl0(soma)}</span>` : ''}</div>
      ${m.itens.map((i) => `<button class="prov-linha" data-acao="provisao" data-id="${i.id}"><span class="linha-entre"><span>${h(i.nome)}</span><span class="tag ${i.pronta ? 'ok' : 'neutra'}">${i.pronta ? 'COBERTA' : 'GUARDANDO'}</span></span>
        <span class="mini">${i.pronta ? `${brl0(i.guardado)} já guardados` : `guardado ${brl0(i.guardado)} de ${brl0(i.valor)} · cerca de ${brl0(i.porMes)} por mês até lá`}</span></button>`).join('')}</section>`;
  }).join('');
  return `${topo('Próximos 12 meses', { voltar: '#/etiquetas' })}
    <section class="cartao escuro"><p>Todo mês o seu plano manda <strong>${brl(p.pagamentos)}</strong> para Pagamentos e <strong>${brl(p.aportes)}</strong> para Aportes.</p>
      <p class="sub">Assim as contas que não vêm todo mês já estão sendo guardadas. Quando uma delas chegar, toque nela e em "Paguei".</p></section>
    ${evs.length ? `<section class="cartao"><div class="rotulo">IMPREVISTOS (SEM DATA)</div>${evs.map((x) => `<button class="prov-linha" data-acao="provisao" data-id="${x.id}"><span class="linha-entre"><span>${h(x.nome)}</span><span class="mini">${brl0(x.guardado)}${x.alvo ? ` de ${brl0(x.alvo)}` : ''}</span></span>${x.alvo ? `<span class="progresso"><span style="width:${Math.round(x.progresso * 100)}%"></span></span>` : ''}</button>`).join('')}</section>` : ''}
    ${blocos}`;
}

// ---------- Seu plano (logo depois do Check Up) ----------
function telaSeuPlano() {
  const s = S.obter();
  const plano = C.planoMensal(s, C.mesAtual());
  const ents = C.entradasAtivas(s);
  const provs = s.etiquetas.filter((e) => !e.arquivada && !e.sistema && C.provisionada(e));
  return `${topo('Seu plano', { voltar: '#/inicio' })}
    <p><strong>Seu plano está pronto</strong>, montado com o que você informou no Check Up. Quando o dinheiro cair, toque em + e em Recebi dinheiro. Depois, em Repartir, mande assim:</p>
    <section class="cartao escuro">
      <div class="linha-entre"><span>Entradas</span><span>${brl(plano.renda)}</span></div>
      <div class="linha-entre"><span>Aportes</span><span>${brl(plano.aportes)}</span></div>
      <div class="linha-entre"><span>Pagamentos</span><span>${brl(plano.pagamentos)}</span></div>
      <div class="linha-entre total"><span>Conta Corrente: livre para gastar</span><span class="${plano.corrente < 0 ? 'neg' : ''}">${brl(plano.corrente)}</span></div></section>
    ${ents.length ? '' : '<p class="mini neg">Nenhuma entrada no plano. Cadastre as suas na aba Etiquetas.</p>'}
    ${provs.length ? `<p class="mini">Pagamentos já inclui a parcela das contas que não vêm todo mês: ${provs.map((e) => h(e.nome)).join(', ')}.</p>` : ''}
    <p class="ajuda">Para mudar valores, use a aba Etiquetas ou refaça o Check Up. O que estiver livre na Conta Corrente é seu para gastar sem anotar.</p>
    <a class="btn largo" href="#/configurar">Dizer quais são as contas dos envelopes (opcional)</a>
    <a class="btn primario largo" href="#/inicio">Ir para o início</a>`;
}

function folhaAjuda() {
  abrirFolha(`<h2>Como o TAGOS funciona</h2>
    <p><strong>Planejado x realizado.</strong> A aba Etiquetas é o plano: o que você espera receber e para onde cada real deve ir. Ela não mexe em saldo. O que acontece de verdade você registra no botão +, e sempre confirma antes de gravar.</p>
    <p><strong>1. Check Up Financeiro.</strong> Sua auto-avaliação: mostra quanto entra, para onde vai e em que etapa da Rota do Investidor você está. Ele já monta o seu plano.</p>
    <p><strong>2. Recebi.</strong> Quando o dinheiro cair, toque em Recebi. O valor cadastrado vem sugerido. O saldo do envelope Recebimento sobe.</p>
    <p><strong>3. Repartir.</strong> O app sugere quanto mandar do Recebimento para Aportes, Pagamentos e Conta Corrente. Faça as transferências no banco, ajuste se fez diferente e confirme.</p>
    <p><strong>4. Paguei.</strong> Ao pagar uma conta, registre o pagamento: o saldo do envelope desce. O app sugere marcar a conta na lista de Contas do mês.</p>
    <p><strong>5. Provisões.</strong> Dinheiro separado para contas que não vêm todo mês (IPVA, IPTU, Natal, viagem). Elas crescem com o que você reparte. Sonhos e investimentos ficam em Aportes; as outras (IPVA, IPTU, imprevistos) ficam em Pagamentos. Errou? Cancele no Histórico.</p>
    <p><strong>6. Livre para gastar.</strong> É o saldo da Conta Corrente menos as provisões dela. Gaste sem anotar e, de vez em quando, corrija pelo saldo do banco.</p>
    <button class="btn primario largo" data-acao="fechar-folha">Entendi</button>`);
}

// ---------- Ajustes ----------
function telaConfig() {
  const s = S.obter();
  return `${topo('Ajustes', { voltar: '#/inicio' })}
  <form class="form" data-form="config">
    <label>Seu nome<input name="nome" value="${h(s.config.nome)}" maxlength="40"></label>
    <button class="btn largo" type="submit">Salvar</button>
  </form>
  <section class="cartao"><div class="rotulo">MODO DO APP</div>
    <div class="chips"><button class="chip ${pro() ? '' : 'ativo'}" data-acao="modo" data-modo="basic">Basic</button><button class="chip ${pro() ? 'ativo' : ''}" data-acao="modo" data-modo="pro">Pro</button></div>
    <p class="mini">${pro() ? 'Pro: orçamento mês a mês, lançamento de cada gasto, conferência com o banco e Recalibragem.' : 'Basic: monte o plano uma vez, reparta o que receber e gaste o resto sem culpa.'}</p>
  </section>
  ${pro() ? '' : '<a class="btn fantasma largo" href="#/plano">Ver o resumo do meu plano</a>'}
  <button class="btn fantasma largo" data-acao="ajuda">Como o TAGOS funciona</button>
  <section class="cartao"><div class="rotulo">PROTEÇÃO</div>
    ${S.temPin() ? `<p class="mini"><strong>PIN ligado.</strong> Seus dados estão cifrados neste aparelho. O app pede o PIN ao abrir e depois de 1 minuto fora dele.</p>
      <div id="bio-opcao"></div>
      <div class="grade2"><button class="btn" data-acao="criar-pin">Trocar PIN</button><button class="btn" data-acao="remover-pin">Desligar PIN</button></div>
      <button class="btn fantasma largo" data-acao="bloquear-agora">Bloquear agora</button>`
    : `<p class="mini">Crie um PIN de 6 dígitos para cifrar seus dados e pedir senha ao abrir o app. Depois você pode usar Face ID ou digital.</p>
      <button class="btn largo" data-acao="criar-pin">Criar PIN</button>`}
  </section>
  <section class="cartao"><div class="rotulo">BACKUP</div>
    <p class="mini">Seus dados ficam só neste aparelho. Guarde um backup de vez em quando (no Drive, no e-mail ou no computador).${s.config.ultimoBackup ? ` Último: ${dataCurta(s.config.ultimoBackup.slice(0, 10))}.` : ''}</p>
    <button class="btn largo" data-acao="exportar">Baixar backup</button>
    <label class="btn fantasma largo">Restaurar backup<input type="file" accept=".json,application/json" data-acao-arquivo="importar" hidden></label>
  </section>
  <section class="cartao"><div class="rotulo">SOBRE</div>
    <p class="mini">TAGOS é uma ferramenta de educação financeira baseada no método do livro <em>Mude Seu Bolso, Mude Sua Vida</em>, de Braz Dias (Investindo Fácil). Não é recomendação de investimento.</p>
    <p class="mini">Versão ${window.TAGOS_VERSAO || ''}</p>
  </section>
  <button class="btn perigo-fantasma largo" data-acao="apagar">Apagar todos os dados deste aparelho</button>`;
}

// ---------- folha (modal) e toast ----------
function abrirFolha(html) {
  const f = $('#folha');
  f.innerHTML = `<div class="folha-fundo" data-acao="fechar-folha"></div><div class="folha-corpo" role="dialog" aria-modal="true">${html}</div>`;
  f.hidden = false;
  const corpo = $('.folha-corpo', f);
  corpo.scrollTop = 0;
  const foco = $('[data-autofoco]', f) || $('input,select,textarea', f);
  setTimeout(() => { if (foco) foco.focus({ preventScroll: true }); corpo.scrollTop = 0; }, 50);
}
function fecharFolha() { const f = $('#folha'); if (f) { f.hidden = true; f.innerHTML = ''; } }
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}

function baixar(nome, texto) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------- ações ----------
const acoes = {
  comecar() { S.comecarVazio(); wiz = null; ir('#/checkup/novo'); },
  entrar() { S.comecarVazio(); ir('#/inicio'); },
  exemplo() { S.carregarExemplo(); ir('#/inicio'); toast('Dados de exemplo carregados. Apague em Ajustes quando quiser começar.'); },
  'fechar-folha': fecharFolha,
  'dica-ok'(el) { S.alterar((s) => { s.config.dicas = { ...(s.config.dicas || {}), [el.dataset.id]: true }; }); render(); },
  ajuda() { folhaAjuda(); },
  'confirmar-ok'() { const fn = aConfirmar; aConfirmar = null; if (fn) fn(); fecharFolha(); },
  modo(el) {
    const m = el.dataset.modo;
    if (m === 'pro' && !S.obter().config.proLiberado) {
      abrirFolha(`<h2>Modo Pro</h2>
        <p class="alerta"><strong>MODO PRO DISPONÍVEL APENAS PARA USUÁRIO AVANÇADO</strong></p>
        <button type="button" class="link-btn" data-acao="pro-senha">É usuário avançado?</button>
        <form class="form" data-form="pro-senha" hidden>
          <label>Senha<input name="senha" type="password" autocomplete="off"></label>
          <button class="btn primario largo" type="submit">Liberar o Modo Pro</button>
        </form>`);
      return;
    }
    S.alterar((s) => { s.config.modo = m; });
    render();
    toast(m === 'pro' ? 'Modo Pro ligado.' : 'Modo Basic ligado.');
  },
  'pro-senha'() { const f = $('form[data-form="pro-senha"]'); f.hidden = false; f.senha.focus(); },
  'menu-mais'() { folhaMais(); },
  'menu-pagar'() { folhaPagar(); },
  'menu-provisionar'() { folhaProvisionar(); },
  'menu-aplicar'() { folhaAplicarLista(); },
  'ajustar-separacao'() { folhaSeparacao(); },
  'cancelar-hist'(el) { cancelarHistorico(el.dataset.tipo, el.dataset.id); },
  aplicar(el) { folhaAplicar(el.dataset.id); },
  recebi(el) { folhaRecebi(el && el.dataset ? el.dataset.id : undefined); },
  pagar(el) { folhaPagarEtiqueta(el.dataset.id); },
  provisao(el) { folhaPagarEtiqueta(el.dataset.id); },
  corrigir() { folhaCorrigir(); },
  'editar-entrada'(el) { folhaEntrada(el.dataset.id); },
  'excluir-entrada'(el) {
    const e = C.entradasAtivas(S.obter()).find((x) => x.id === el.dataset.id);
    confirmar('Excluir entrada?', `<p>"${h(e.nome)}" sai do plano. O que já foi recebido continua no histórico.</p>`, 'Excluir', () => {
      S.alterar((s) => { s.entradas = s.entradas.filter((x) => x.id !== e.id); });
      render(); toast('Entrada excluída.');
    });
  },
  'conta-marcar'(el) {
    const mes = mesContas || C.mesAtual();
    let virouPaga = false, fatura = false;
    S.alterar((s) => {
      const it = s.contas.meses[mes].find((x) => x.id === el.dataset.id);
      it.pago = !it.pago;
      if (it.pago) it.pagoEm = C.hoje(); else delete it.pagoEm;
      virouPaga = it.pago; fatura = it.fatura;
    });
    render();
    if (virouPaga && fatura && C.faturaAberta(S.obter()) > 0) acoes['pagar-fatura']();
  },
  'conta-editar'(el) {
    const mes = mesContas || C.mesAtual();
    folhaConta(S.obter().contas.meses[mes].find((x) => x.id === el.dataset.id), mes);
  },
  'conta-nova'() { folhaConta(null, mesContas || C.mesAtual()); },
  'conta-excluir'(el) {
    const mes = mesContas || C.mesAtual();
    const s0 = S.obter();
    const it = s0.contas.meses[mes].find((x) => x.id === el.dataset.id);
    const doModelo = it.modeloId && s0.contas.modelo.some((m) => m.id === it.modeloId);
    const todos = doModelo && confirm(`Excluir "${it.nome}" de todos os meses a partir de ${nomeMes(mes)}?\n\nOK: todos os meses · Cancelar: só este mês`);
    S.alterar((s) => {
      if (todos) C.removerDoModelo(s.contas, it.modeloId, mes);
      s.contas.meses[mes] = s.contas.meses[mes].filter((x) => x.id !== it.id);
    });
    fecharFolha(); render(); toast('Conta excluída.');
  },
  'conta-proximo-mes'() {
    let novo;
    S.alterar((s) => { novo = C.criarProximoMes(s.contas, C.mesAtual(), () => S.novoId('c')); });
    mesContas = novo;
    ir(`#/contas?mes=${novo}`);
    toast(`Lista de ${nomeMes(novo)} criada.`);
  },
  'contas-importar'() {
    abrirFolha(`<h2>Colar lista de Contas</h2>
      <form class="form" data-form="importar-contas">
        <p class="mini">Cole aqui a sua lista de contas, uma por linha, no formato "DIA 05 - ALUGUEL".</p>
        <label><span class="sr">Lista</span><textarea name="texto" rows="9" data-autofoco placeholder="DIA 05 - ALUGUEL&#10;DIA 10 - GÁS&#10;DIA 15 - LUZ"></textarea></label>
        <button class="btn primario largo" type="submit">Importar</button>
      </form>`);
  },
  receber(el) {
    const s = S.obter();
    const ck = s.checkups[s.checkups.length - 1];
    const f = ck.fontes.find((x) => x.id === el.dataset.fonte);
    S.alterar((st) => st.lancamentos.push({ id: S.novoId('l'), tipo: 'entrada', data: C.hoje(), valor: f.valor, envelope: 'recebimento', descricao: f.nome, fonteId: f.id }));
    toast(pro() ? `${f.nome} registrado. Agora dê um nome a cada real.` : `${f.nome} registrado. Agora reparta entre os envelopes.`);
    ir(pro() ? '#/etiquetas' : '#/repartir');
  },
  'etiquetar-auto'() {
    const s = S.obter();
    const mes = mesVisto;
    const { proposta, sobra } = C.propostaEtiquetagem(s, mes);
    const ets = Object.fromEntries(s.etiquetas.map((e) => [e.id, e]));
    if (!proposta.length) { toast('Todas as etiquetas já têm o valor planejado. Etiquete o restante manualmente.'); return; }
    abrirFolha(`<h2>Etiquetar ${brl(C.semNome(s))}</h2><p class="mini">Na ordem pague-se primeiro: Aportes, Fundamentais, Acordos, Consumo, Dívidas e Escolhas.</p>
      <div class="lista">${proposta.map((p) => `<div class="linha-entre"><span><i class="ponto ${C.TIPOS[ets[p.id].tipo].cor}"></i>${h(ets[p.id].nome)}${p.completo ? '' : ' <span class="mini">(parcial)</span>'}</span><span>${brl(p.valor)}</span></div>`).join('')}</div>
      ${sobra > 0 ? `<p class="mini">Sobram ${brl(sobra)} sem nome. Dê um destino a eles também, de preferência em Aportes.</p>` : ''}
      <div class="grade2"><button class="btn" data-acao="fechar-folha">Cancelar</button><button class="btn primario" data-acao="confirmar-etiquetagem">Confirmar</button></div>`);
    acoes._proposta = { mes, proposta };
  },
  'refazer-etiquetagem'() {
    if (!confirm(`Zerar o que foi etiquetado em ${nomeMes(mesVisto)} e etiquetar de novo? Os lançamentos continuam iguais.`)) return;
    S.alterar((s) => { delete s.orcamento[mesVisto]; });
    render();
    acoes['etiquetar-auto']();
  },
  'confirmar-etiquetagem'() {
    const { mes, proposta } = acoes._proposta;
    S.alterar((s) => {
      const o = (s.orcamento[mes] = s.orcamento[mes] || {});
      for (const p of proposta) o[p.id] = (o[p.id] || 0) + p.valor;
    });
    fecharFolha();
    render();
    toast('Etiquetado. Veja em Envelopes as transferências a fazer.');
  },
  'editar-etiquetado'(el) {
    const s = S.obter();
    const e = s.etiquetas.find((x) => x.id === el.dataset.id);
    const mes = mesVisto;
    const atual = C.etiquetadoNoMes(s, mes, e.id);
    const sug = C.sugestaoMensal(s, e, mes);
    abrirFolha(`<h2>${h(e.nome)}</h2><p class="mini">${C.TIPOS[e.tipo].nome} · ${C.RITMOS[e.ritmo].nome} · ${nomeMes(mes)}</p>
      <form data-form="etiquetado" data-id="${e.id}" class="form">
        <label>Etiquetado neste mês<input name="valor" inputmode="decimal" value="${num(atual)}" data-autofoco></label>
        <p class="mini">Disponível: ${brl(C.disponivel(s, e.id, mes))} · Sem nome: ${brl(C.semNome(s))}${sug > 0 ? ` · Sugestão: mais ${brl(sug)}` : ''}</p>
        ${sug > 0 ? `<button type="button" class="btn fantasma" data-acao="usar-sugestao" data-valor="${atual + sug}">Usar sugestão (${brl(atual + sug)})</button>` : ''}
        <button type="button" class="btn fantasma" data-acao="mover-dinheiro" data-id="${e.id}">Mover de outra etiqueta</button>
        <div class="grade2"><a class="btn" href="#/etiqueta/${e.id}">Editar etiqueta</a><button class="btn primario" type="submit">Salvar</button></div>
        <a class="btn fantasma largo" href="#/lancar?etiqueta=${e.id}">Lançar gasto nesta etiqueta</a>
      </form>`);
  },
  'usar-sugestao'(el) { $('#folha input[name="valor"]').value = num(Number(el.dataset.valor)); },
  'mover-dinheiro'(el) {
    const s = S.obter();
    const mes = mesVisto;
    const alvo = s.etiquetas.find((x) => x.id === el.dataset.id);
    const fontes = s.etiquetas.filter((e) => e.id !== alvo.id && !e.arquivada && C.disponivel(s, e.id, mes) > 0);
    const falta = Math.max(0, -C.disponivel(s, alvo.id, mes));
    abrirFolha(`<h2>Mover para ${h(alvo.nome)}</h2>
      <form class="form" data-form="mover" data-para="${alvo.id}">
        <label>De qual etiqueta?<select name="de">${fontes.map((e) => `<option value="${e.id}">${h(e.nome)} · ${brl(C.disponivel(s, e.id, mes))}</option>`).join('')}</select></label>
        <label>Valor<input name="valor" inputmode="decimal" value="${falta ? num(falta) : ''}" data-autofoco></label>
        <p class="mini">Se o dinheiro estiver em outro envelope, a Distribuição do mês vai mostrar a transferência.</p>
        <button class="btn primario largo" type="submit">Mover</button></form>`);
  },
  'arquivar-etiqueta'(el) {
    if (!confirm('Arquivar esta etiqueta? O histórico de lançamentos continua guardado.')) return;
    S.alterar((s) => { const e = s.etiquetas.find((x) => x.id === el.dataset.id); e.arquivada = true; });
    ir('#/etiquetas');
  },
  'lanc-tipo'(el) { lerCamposLanc(); lanc.tipo = el.dataset.tipo; if (lanc.tipo === 'entrada' && !lanc._editEt) lanc.etiquetaId = ''; render(); },
  'lanc-meio'(el) { lerCamposLanc(); lanc.meio = el.dataset.meio; render(); },
  'excluir-lancamento'(el) {
    if (!confirm('Excluir este lançamento?')) return;
    S.alterar((s) => { s.lancamentos = s.lancamentos.filter((l) => l.id !== el.dataset.id); });
    lanc = null;
    ir('#/lancamentos');
  },
  'fiz-transferencia'(el) {
    const v = Number(el.dataset.valor);
    S.alterar((s) => s.lancamentos.push({ id: S.novoId('l'), tipo: 'transferencia', data: C.hoje(), valor: v, de: el.dataset.de, para: el.dataset.para, descricao: 'Distribuição do mês' }));
    render();
    toast(`Transferência de ${brl(v)} registrada.`);
  },
  'pagar-fatura'() {
    const f = C.faturaAberta(S.obter());
    abrirFolha(`<h2>Paguei a fatura</h2><form class="form" data-form="fatura"><label>Valor pago<input name="valor" inputmode="decimal" value="${num(f)}" data-autofoco></label>
      <p class="mini">Sai do envelope Pagamentos. As despesas já foram contadas nas etiquetas quando você usou o cartão.</p>
      <button class="btn primario largo" type="submit">Registrar pagamento</button></form>`);
  },
  taxa(el) { S.alterar((s) => { s.config.taxa = Number(el.dataset.taxa); }); render(); },
  'wiz-add-fonte'() { lerWizard(); wiz.fontes.push({ id: S.novoId('f'), nome: '', valor: 0 }); render(); },
  'wiz-add-desp'(el) { lerWizard(); wiz.linhas[el.dataset.tipo].push({ id: '', nome: '', ritmo: 'rotineira', valor: 0 }); render(); const ins = $$(`[data-wiz^="linhas.${el.dataset.tipo}."][data-wiz$=".nome"]`); if (ins.length) ins[ins.length - 1].focus(); },
  'wiz-rem'(el) { lerWizard(); const lista = el.dataset.lista.split('.').reduce((o, k) => o[k], wiz); lista.splice(Number(el.dataset.i), 1); render(); },
  'wiz-voltar'() { lerWizard(); wiz.passo--; render(); },
  'salvar-recal'() {
    S.alterar((s) => {
      for (const inp of $$('[data-recal]')) { const e = s.etiquetas.find((x) => x.id === inp.dataset.recal); e.valor = C.paraCentavos(inp.value); }
      for (const inp of $$('[data-recal-meta]')) { const e = s.etiquetas.find((x) => x.id === inp.dataset.recalMeta); if (e && e.meta) e.meta.valor = C.paraCentavos(inp.value); }
    });
    toast('Valores recalibrados. Faça um novo Check Up quando quiser registrar a foto nova.');
    ir('#/etiquetas');
  },
  exportar() {
    baixar(`tagos-backup-${C.hoje()}.json`, S.exportarJSON());
    S.alterar((s) => { s.config.ultimoBackup = new Date().toISOString(); });
    toast('Backup baixado.');
  },
  async 'sair-exemplo'() {
    if (!confirm('Apagar os dados de exemplo e começar com os seus?')) return;
    await S.apagarTudo();
    wiz = null; lanc = null;
    S.comecarVazio();
    ir('#/checkup/novo');
  },
  async apagar() {
    if (!confirm('Apagar todos os dados do TAGOS neste aparelho? Isso não pode ser desfeito. Baixe um backup antes.')) return;
    await S.apagarTudo();
    wiz = null; lanc = null;
    ir('#/boas-vindas');
  },
  'pin-num'(el) {
    if (pinDigitado.length >= 6) return;
    pinDigitado += el.dataset.n;
    atualizarPontos();
    if (pinDigitado.length === 6) tentarPin();
  },
  'pin-apagar'() { pinDigitado = pinDigitado.slice(0, -1); atualizarPontos(); },
  async 'pin-bio'() {
    const msg = $('#msg-pin');
    try { msg.textContent = ''; await S.desbloquearComBiometria(); render(); }
    catch (e) { msg.textContent = 'Não deu certo com a biometria. Use o PIN.'; }
  },
  'esqueci-pin'() {
    abrirFolha(`<h2>Esqueci o PIN</h2>
      <p>O PIN cifra seus dados e não fica guardado em lugar nenhum, então não há como recuperá-lo.</p>
      <p class="mini">Você pode apagar os dados deste aparelho e restaurar o último backup que baixou.</p>
      <label class="btn largo">Apagar e restaurar um backup<input type="file" accept=".json,application/json" data-acao-arquivo="importar" hidden></label>
      <button class="btn perigo-fantasma largo" data-acao="apagar">Apagar tudo e começar do zero</button>
      <button class="btn fantasma largo" data-acao="fechar-folha">Voltar</button>`);
  },
  'criar-pin'() {
    abrirFolha(`<h2>${S.temPin() ? 'Trocar PIN' : 'Criar PIN'}</h2>
      <form class="form" data-form="pin">
        <label>Novo PIN (6 dígitos)<input name="pin1" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="new-password" required data-autofoco></label>
        <label>Repita o PIN<input name="pin2" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="new-password" required></label>
        <p class="alerta">Se esquecer o PIN, só dá para recuperar os dados por um backup. Baixe um backup em Ajustes depois de criar o PIN.</p>
        <button class="btn primario largo" type="submit">Salvar PIN</button>
      </form>`);
  },
  async 'remover-pin'() {
    if (!confirm('Desligar o PIN? Seus dados voltam a ficar sem cifra neste aparelho.')) return;
    await S.removerPin();
    render();
    toast('PIN desligado.');
  },
  'bloquear-agora'() { S.bloquear(); render(); }
};

function lerCamposLanc() {
  if (!lanc) return;
  for (const el of $$('[data-campo]')) {
    const k = el.dataset.campo;
    lanc[k] = k === 'valor' ? C.paraCentavos(el.value) : el.value;
  }
}

function lerWizard() {
  if (!wiz) return;
  for (const el of $$('[data-wiz]')) {
    const k = el.dataset.wiz;
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.inputMode === 'decimal') v = C.paraCentavos(el.value);
    else if (k === 'mesesMeta') v = Number(el.value);
    else v = el.value;
    definirCaminho(wiz, k, v);
  }
}

const formularios = {
  etiqueta(f) {
    const tipo = f.tipo.value, ritmo = f.ritmo.value;
    const temMeta = ritmo === 'programada' || (tipo === 'aporte' && ritmo !== 'eventual');
    let meta = temMeta && (C.paraCentavos(f.metaValor.value) > 0) ? { valor: C.paraCentavos(f.metaValor.value), mes: f.metaMes.value || C.somaMes(C.mesAtual(), 11), anual: f.metaAnual.checked } : undefined;
    if (ritmo === 'eventual' && C.paraCentavos(f.alvo.value) > 0) meta = { valor: C.paraCentavos(f.alvo.value) };
    const dados = { nome: f.nome.value.trim(), tipo, ritmo, valor: ritmo === 'programada' ? 0 : C.paraCentavos(f.valor.value), meta, saldoDevedor: tipo === 'divida' ? C.paraCentavos(f.saldoDevedor.value) : undefined };
    if (!dados.nome) return;
    S.alterar((s) => {
      const id = f.dataset.id;
      if (id) { const e = s.etiquetas.find((x) => x.id === id); Object.assign(e, dados); if (!meta) delete e.meta; }
      else s.etiquetas.push({ id: S.novoId('et'), ...dados });
    });
    ir('#/etiquetas');
  },
  etiquetado(f) {
    const v = C.paraCentavos(f.valor.value);
    S.alterar((s) => { const o = (s.orcamento[mesVisto] = s.orcamento[mesVisto] || {}); o[f.dataset.id] = v; });
    fecharFolha(); render();
  },
  mover(f) {
    const v = C.paraCentavos(f.valor.value);
    const de = f.de.value, para = f.dataset.para;
    if (!de || v <= 0) return;
    S.alterar((s) => { const o = (s.orcamento[mesVisto] = s.orcamento[mesVisto] || {}); o[de] = (o[de] || 0) - v; o[para] = (o[para] || 0) + v; });
    fecharFolha(); render(); toast(`${brl(v)} movidos.`);
  },
  lancamento() {
    lerCamposLanc();
    const L = lanc;
    if (!L.valor || L.valor <= 0) { toast('Informe o valor.'); return; }
    if (L.tipo === 'saida' && !L.etiquetaId) { toast('Escolha a etiqueta. Cada real precisa ter um nome.'); return; }
    if (L.tipo === 'transferencia' && L.de === L.para) { toast('Escolha envelopes diferentes.'); return; }
    const reg = { id: L.id || S.novoId('l'), tipo: L.tipo, data: L.data, valor: L.valor, descricao: L.descricao.trim() };
    if (L.tipo === 'saida') Object.assign(reg, { etiquetaId: L.etiquetaId, meio: L.meio });
    if (L.tipo === 'entrada') Object.assign(reg, { etiquetaId: L.etiquetaId || undefined, envelope: L.envelope || 'recebimento' });
    if (L.tipo === 'transferencia') Object.assign(reg, { de: L.de, para: L.para });
    if (L.fonteId) reg.fonteId = L.fonteId;
    if (L.origem) reg.origem = L.origem;
    S.alterar((s) => {
      const i = s.lancamentos.findIndex((x) => x.id === reg.id);
      if (i >= 0) s.lancamentos[i] = reg; else s.lancamentos.push(reg);
    });
    const repartir = !L.id && !pro() && L.tipo === 'entrada';
    const voltar = L.id ? '#/lancamentos' : repartir ? '#/repartir' : '#/inicio';
    lanc = null;
    ir(voltar);
    toast(repartir ? 'Entrada salva. Agora reparta entre os envelopes.' : 'Lançamento salvo.');
  },
  fatura(f) {
    const v = C.paraCentavos(f.valor.value);
    if (v <= 0) return;
    S.alterar((s) => s.lancamentos.push({ id: S.novoId('l'), tipo: 'fatura', data: C.hoje(), valor: v, envelope: 'pagamentos', descricao: 'Pagamento da fatura' }));
    fecharFolha(); render();
  },
  conferir(f) {
    const s = S.obter();
    const saldo = C.saldosEnvelopes(s);
    let ajustes = 0;
    S.alterar((st) => {
      for (const k of C.ORDEM_ENV) {
        if (f[k].value.trim() === '') continue;
        const banco = C.paraCentavos(f[k].value);
        const dif = banco - saldo[k];
        if (dif !== 0) { st.lancamentos.push({ id: S.novoId('l'), tipo: 'entrada', data: C.hoje(), valor: dif, envelope: k, descricao: `Ajuste de conferência (${C.ENVELOPES[k].nome})`, origem: 'ajuste' }); ajustes++; }
      }
      st.conferencias.push({ data: new Date().toISOString() });
    });
    render();
    toast(ajustes ? `${ajustes} ajuste${ajustes > 1 ? 's' : ''} criado${ajustes > 1 ? 's' : ''}. A diferença foi para o dinheiro sem nome.` : 'Tudo bate com o banco.');
  },
  configurar(f) {
    S.alterar((s) => {
      for (const k of C.ORDEM_ENV) {
        s.bancos[k] = f[`banco_${k}`].value.trim();
        const campo = f[`saldo_${k}`];
        if (campo) {
          const v = C.paraCentavos(campo.value);
          if (v) s.lancamentos.push({ id: S.novoId('l'), tipo: 'entrada', data: C.hoje(), valor: v, envelope: k, descricao: 'Saldo inicial', origem: 'inicial' });
        }
      }
    });
    ir(pro() ? '#/etiquetas' : '#/inicio');
    toast(pro() ? 'Envelopes prontos. Agora dê um nome a cada real.' : 'Envelopes prontos.');
  },
  wizard() {
    lerWizard();
    if (wiz.passo < 4) { wiz.passo++; render(); return; }
    salvarWizard();
  },
  config(f) { S.alterar((s) => { s.config.nome = f.nome.value.trim(); }); toast('Salvo.'); },
  conta(f) {
    const mes = f.dataset.mes;
    const etTxt = f.etiqueta.value.trim();
    const etOrc = etTxt && S.obter().etiquetas.find((e) => !e.arquivada && e.nome.toLowerCase() === etTxt.toLowerCase());
    const dados = { nome: f.nome.value.trim(), dia: Math.max(1, Math.min(31, Number(f.dia.value) || 1)), etiqueta: etTxt || undefined, etiquetaId: etOrc ? etOrc.id : undefined, fatura: f.fatura.checked };
    if (!dados.nome) return;
    const todos = f.escopo.value === 'todos';
    S.alterar((s) => {
      const lista = (s.contas.meses[mes] = s.contas.meses[mes] || []);
      let it = f.dataset.id && lista.find((x) => x.id === f.dataset.id);
      if (todos) {
        let m = it && it.modeloId && s.contas.modelo.find((x) => x.id === it.modeloId);
        if (m) Object.assign(m, dados);
        else { m = { id: S.novoId('cm'), ...dados }; s.contas.modelo.push(m); if (it) it.modeloId = m.id; }
        if (it) Object.assign(it, dados);
        C.propagarModelo(s.contas, m, mes, () => S.novoId('c'));
      } else if (it) {
        Object.assign(it, dados);
        if (it.modeloId && s.contas.modelo.some((x) => x.id === it.modeloId)) it.modeloId = undefined;
      } else lista.push({ id: S.novoId('c'), ...dados, pago: false });
      C.garantirMeses(s.contas, C.mesAtual(), () => S.novoId('c'));
    });
    fecharFolha(); render(); toast('Conta salva.');
  },
  'importar-contas'(f) {
    const lidas = C.lerListaContas(f.texto.value);
    if (!lidas.length) { toast('Não encontrei contas no formato "DIA 05 - ALUGUEL".'); return; }
    const mes = mesContas || C.mesAtual();
    S.alterar((s) => {
      for (const c of lidas) {
        if (s.contas.modelo.some((m) => m.nome.toLowerCase() === c.nome.toLowerCase() && m.dia === c.dia)) continue;
        const m = { id: S.novoId('cm'), ...c };
        s.contas.modelo.push(m);
        C.propagarModelo(s.contas, m, mes, () => S.novoId('c'));
      }
      C.garantirMeses(s.contas, C.mesAtual(), () => S.novoId('c'));
    });
    fecharFolha(); ir('#/contas'); render(); toast(`${lidas.length} conta${lidas.length > 1 ? 's' : ''} importada${lidas.length > 1 ? 's' : ''}.`);
  },
  repartir(f) {
    const vals = {};
    let soma = 0;
    for (const k of ENVS_REP) { vals[k] = Math.max(0, C.paraCentavos(f[k].value)); soma += vals[k]; }
    if (!soma) { toast('Informe quanto foi para cada envelope.'); return; }
    const total = C.saldosEnvelopes(S.obter()).recebimento;
    if (soma > total) { toast('O total passa do que há no Recebimento.'); return; }
    confirmar('Confirmar a repartição', `<p>Do Recebimento para:</p><div class="lista">${ENVS_REP.filter((k) => vals[k] > 0).map((k) => `<div class="linha-entre"><span>${C.ENVELOPES[k].nome}</span><strong>${brl(vals[k])}</strong></div>`).join('')}</div>
      ${soma < total ? `<p class="mini">Ficam ${brl(total - soma)} no Recebimento.</p>` : ''}<p class="mini">Confirme só depois de fazer as transferências no banco.</p>`, 'Repartir', () => executarRepartir(vals));
  },
  async 'pro-senha'(f) {
    const dados = new TextEncoder().encode(f.senha.value.trim());
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', dados))].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (hash !== '06521aac8158a3c23b6409d198b052dc2fe5ec7939a123869235731c3384867c') { toast('Senha incorreta.'); return; }
    S.alterar((s) => { s.config.proLiberado = true; s.config.modo = 'pro'; });
    fecharFolha(); render(); toast('Modo Pro liberado e ligado.');
  },
  entrada(f) {
    const nome = f.nome.value.trim();
    const valor = C.paraCentavos(f.valor.value);
    if (!nome) return;
    S.alterar((s) => {
      s.entradas = s.entradas || [];
      s.config.entradasIniciadas = true;
      const e = f.dataset.id && s.entradas.find((x) => x.id === f.dataset.id);
      if (e) Object.assign(e, { nome, valor }); else s.entradas.push({ id: S.novoId('f'), nome, valor });
    });
    fecharFolha(); render(); toast('Entrada salva no plano.');
  },
  recebi(f) {
    const v = C.paraCentavos(f.valor.value);
    if (v <= 0) { toast('Informe o valor recebido.'); return; }
    const e = f.dataset.id && C.entradasAtivas(S.obter()).find((x) => x.id === f.dataset.id);
    const nome = e ? e.nome : (f.descricao.value.trim() || 'Entrada avulsa');
    const data = f.data.value || C.hoje();
    confirmar('Confirmar recebimento', `<div class="lista"><div class="linha-entre"><span>${h(nome)}</span><strong>${brl(v)}</strong></div><div class="linha-entre mini"><span>Data</span><span>${dataCurta(data)}</span></div></div>
      <p class="mini">O saldo do envelope Recebimento vai subir ${brl(v)}.</p>`, 'Confirmar', () => {
      S.alterar((s) => s.lancamentos.push({ id: S.novoId('l'), tipo: 'entrada', data, valor: v, envelope: 'recebimento', descricao: nome, ...(e ? { fonteId: e.id } : {}) }));
      render(); toast(`${nome}: ${brl(v)} no Recebimento. Agora é só Repartir.`);
    });
  },
  pagar(f) {
    const v = C.paraCentavos(f.valor.value);
    if (v <= 0) { toast('Informe o valor pago.'); return; }
    const s = S.obter();
    const e = s.etiquetas.find((x) => x.id === f.dataset.id);
    const data = f.data.value || C.hoje();
    const mes = C.mesDe(data);
    const env = C.envelopeDaEtiqueta(e);
    const conta = contaCorrespondente(s, e, mes);
    confirmar('Confirmar pagamento', `<div class="lista"><div class="linha-entre"><span>${h(e.nome)}</span><strong>${brl(v)}</strong></div><div class="linha-entre mini"><span>Data</span><span>${dataCurta(data)}</span></div></div>
      <p class="mini">${env === 'aportes' && C.aplicadoNaEtiqueta(s, e.id) > 0 ? `Sai primeiro do que já estava guardado fora da conta (${brl(Math.min(v, C.aplicadoNaEtiqueta(s, e.id)))}).` : `O saldo do envelope ${C.ENVELOPES[env].nome} vai descer ${brl(v)}.`}</p>
      ${conta ? `<label class="check"><input type="checkbox" id="marcar-conta" checked> Marcar "${h(conta.nome)}" como paga em Contas do mês</label>` : ''}`, 'Confirmar', () => {
      const marcar = conta && $('#marcar-conta') && $('#marcar-conta').checked;
      S.alterar((st) => {
        const fora = env === 'aportes' ? Math.min(v, C.aplicadoNaEtiqueta(st, e.id)) : 0;
        if (fora > 0) st.lancamentos.push({ id: S.novoId('l'), tipo: 'saida', data, valor: fora, etiquetaId: e.id, envelope: 'fora', meio: 'pix', descricao: `${e.nome} (do que já estava guardado)` });
        if (v - fora > 0) st.lancamentos.push({ id: S.novoId('l'), tipo: 'saida', data, valor: v - fora, etiquetaId: e.id, meio: 'pix', descricao: e.nome });
        if (marcar) { const it = st.contas.meses[mes].find((x) => x.id === conta.id); if (it) { it.pago = true; it.pagoEm = data; } }
      });
      render(); toast(`${e.nome}: pagamento de ${brl(v)} registrado${marcar ? ' e conta marcada' : ''}.`);
    });
  },
  provisionar(f) {
    const v = C.paraCentavos(f.valor.value);
    if (v <= 0) { toast('Informe o valor.'); return; }
    const s = S.obter();
    const e = s.etiquetas.find((x) => x.id === f.id.value);
    const env = C.envelopeDaEtiqueta(e);
    const mes = C.mesAtual();
    const livre = C.saldosEnvelopes(s)[env] - C.provisionadoNoEnvelope(s, env, mes);
    confirmar('Confirmar provisão', `<div class="lista"><div class="linha-entre"><span>${h(e.nome)}</span><strong>+ ${brl(v)}</strong></div><div class="linha-entre mini"><span>Envelope</span><span>${C.ENVELOPES[env].nome}</span></div></div>
      <p class="mini">O dinheiro continua no envelope, mas deixa de estar livre.${v > livre ? ` <strong>Atenção:</strong> o livre do envelope é ${brl(livre)}.` : ''}</p>`, 'Confirmar', () => {
      S.alterar((st) => {
        const o = (st.orcamento[mes] = st.orcamento[mes] || {});
        const pad = etiquetaPadrao(st, env);
        o[pad.id] = (o[pad.id] || 0) - v;
        o[e.id] = (o[e.id] || 0) + v;
        st.provisionamentos = st.provisionamentos || [];
        st.provisionamentos.push({ id: S.novoId('p'), data: C.hoje(), mes, etiquetaId: e.id, padraoId: pad.id, valor: v });
      });
      render(); toast(`${brl(v)} provisionados em ${e.nome}.`);
    });
  },
  separacao(f) {
    const mes = C.mesAtual();
    const novos = $$('[data-sep]').map((el) => [el.name, Math.max(0, C.paraCentavos(el.value))]);
    S.alterar((st) => {
      const o = (st.orcamento[mes] = st.orcamento[mes] || {});
      const livre = etiquetaPadrao(st, 'corrente');
      for (const [id, v] of novos) {
        const delta = v - (o[id] || 0);
        if (!delta) continue;
        o[id] = v;
        o[livre.id] = (o[livre.id] || 0) - delta;
      }
    });
    fecharFolha(); render(); toast('Valores ajustados.');
  },
  aplicar(f) {
    const v = C.paraCentavos(f.valor.value);
    if (v <= 0) { toast('Informe o valor.'); return; }
    const s = S.obter();
    const x = C.aportesNaConta(s, C.mesAtual()).find((a) => a.id === f.dataset.id);
    if (!x) return;
    const data = f.data.value || C.hoje();
    const verbo = x.meta ? 'Guardei' : 'Investi';
    confirmar(`Confirmar: ${verbo}`, `<div class="lista"><div class="linha-entre"><span>${h(x.nome)}</span><strong>${brl(v)}</strong></div><div class="linha-entre mini"><span>Data</span><span>${dataCurta(data)}</span></div></div>
      <p class="mini">O saldo do envelope Aportes vai descer ${brl(v)}.${v > x.naConta ? ` <strong>Atenção:</strong> desta etiqueta havia ${brl(x.naConta)} na conta.` : ''}</p>`, 'Confirmar', () => {
      S.alterar((st) => st.lancamentos.push({ id: S.novoId('l'), tipo: 'aplicacao', envelope: 'aportes', etiquetaId: x.id, valor: v, data, descricao: `${verbo}: ${x.nome}` }));
      render(); toast(`${x.nome}: ${brl(v)} ${x.meta ? 'guardados' : 'investidos'}.`);
    });
  },
  corrigir(f) {
    const s = S.obter();
    const banco = C.paraCentavos(f.valor.value);
    const app = C.saldosEnvelopes(s).corrente;
    const dif = banco - app;
    if (dif === 0) { fecharFolha(); toast('O saldo já está certo.'); return; }
    const prov = C.provisionadoNoEnvelope(s, 'corrente', C.mesAtual());
    confirmar('Confirmar correção', `<div class="lista"><div class="linha-entre"><span>Saldo no app</span><span>${brl(app)}</span></div><div class="linha-entre"><span>Saldo no banco</span><strong>${brl(banco)}</strong></div></div>
      <p class="mini">${dif < 0 ? `A diferença de ${brl(-dif)} entra como gastos do dia a dia.` : `A diferença de ${brl(dif)} entra como ajuste a mais.`} Livre para gastar fica ${brl(banco - prov)}.</p>`, 'Confirmar', () => {
      S.alterar((st) => {
        if (dif < 0) { const et = etiquetaPadrao(st, 'corrente'); st.lancamentos.push({ id: S.novoId('l'), tipo: 'saida', data: C.hoje(), valor: -dif, etiquetaId: et.id, envelope: 'corrente', meio: 'debito', descricao: 'Gastos do dia a dia (correção de saldo)' }); }
        else st.lancamentos.push({ id: S.novoId('l'), tipo: 'entrada', data: C.hoje(), valor: dif, envelope: 'corrente', descricao: 'Ajuste de saldo (Conta Corrente)', origem: 'ajuste' });
      });
      render(); toast('Saldo da Conta Corrente corrigido.');
    });
  },
  async pin(f) {
    const a = f.pin1.value, b = f.pin2.value;
    if (!/^\d{6}$/.test(a)) { toast('O PIN precisa ter 6 números.'); return; }
    if (a !== b) { toast('Os dois PINs não são iguais.'); return; }
    if (/^(\d)\1{5}$/.test(a) || '0123456789'.includes(a) || '9876543210'.includes(a)) { toast('Escolha um PIN menos óbvio.'); return; }
    await S.definirPin(a);
    fecharFolha();
    render();
    toast('PIN salvo. Seus dados agora estão cifrados.');
  }
};

async function opcaoBiometria() {
  const el = $('#bio-opcao');
  if (!el) return;
  if (!(await S.biometria.disponivel())) { el.innerHTML = '<p class="mini">Este aparelho ou navegador não oferece Face ID ou digital para sites.</p>'; return; }
  const ligada = S.biometria.ligada();
  el.innerHTML = `<label class="check"><input type="checkbox" data-acao-check="biometria" ${ligada ? 'checked' : ''}> Abrir com Face ID ou digital</label>
    <p class="mini">O PIN continua valendo e é pedido se a biometria falhar.</p>`;
}

function posRender(r) {
  if (r.tela === 'config') opcaoBiometria();
  if (r.tela === 'etiqueta') ajustarFormEtiqueta();
  if (r.tela === 'lancar') atualizarInfoLancamento();
  if (r.tela === 'checkup' && r.arg === 'novo') atualizarTotaisWizard();
  if (r.tela === 'recalibrar') atualizarRecal();
  if (r.tela === 'repartir') atualizarRepartir();
}

// ---------- eventos ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-acao]');
  if (!el || !acoes[el.dataset.acao]) return;
  e.preventDefault();
  acoes[el.dataset.acao](el, e);
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f || !formularios[f.dataset.form]) return;
  e.preventDefault();
  formularios[f.dataset.form](f);
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.wiz) { lerWizard(); atualizarTotaisWizard(); }
  if (t.dataset.campo) { lerCamposLanc(); atualizarInfoLancamento(); }
  if (t.dataset.recal || t.dataset.recalMeta) atualizarRecal();
  if (t.dataset.rep) atualizarRepartir();
  if ('sep' in t.dataset) atualizarSeparacao();
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.closest('form[data-form="etiqueta"]')) ajustarFormEtiqueta();
  if (t.dataset.campo === 'etiquetaId') { lerCamposLanc(); atualizarInfoLancamento(); }
  if (t.dataset.wiz && /\.ritmo$/.test(t.dataset.wiz)) { lerWizard(); render(); }
  if (t.dataset.acaoArquivo === 'importar' && t.files[0]) {
    t.files[0].text().then(async (txt) => {
      try {
        JSON.parse(txt);
        if (S.estaBloqueado()) await S.apagarTudo();
        S.importarJSON(txt); toast('Backup restaurado.'); ir('#/inicio'); render();
      } catch (err) { toast(err.message || 'Não foi possível ler o arquivo.'); }
    });
  }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.acaoCheck !== 'biometria') return;
  try {
    if (t.checked) { await S.biometria.ligar(); toast('Face ID ou digital ligado.'); }
    else { await S.biometria.desligar(); toast('Biometria desligada.'); }
  } catch (err) {
    t.checked = S.biometria.ligada();
    toast('Não foi possível ligar a biometria neste aparelho.');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') fecharFolha();
  if (S.estaBloqueado() && /^\d$/.test(e.key)) acoes['pin-num']({ dataset: { n: e.key } });
  if (S.estaBloqueado() && e.key === 'Backspace') acoes['pin-apagar']();
});
// Bloqueio automático: 1 minuto fora do app.
let saiuEm = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { saiuEm = Date.now(); return; }
  if (S.temPin() && !S.estaBloqueado() && saiuEm && Date.now() - saiuEm > 60000) { S.bloquear(); pinDigitado = ''; render(); }
});
window.addEventListener('hashchange', () => {
  const r = rota();
  if (r.tela !== 'lancar') lanc = null;
  if (!(r.tela === 'checkup' && r.arg === 'novo')) wiz = null;
  render();
});

render();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
