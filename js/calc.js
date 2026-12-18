// TAGOS — cálculos do método (funções puras, sem DOM).
// Valores monetários sempre em centavos (inteiros).

export const TIPOS = {
  aporte:      { nome: 'Aportes',      singular: 'Aporte',      desc: 'sonhos, metas e investimentos', env: 'aportes',    recal: null,           cor: 'aporte' },
  fundamental: { nome: 'Fundamentais', singular: 'Fundamental', desc: 'fixa e obrigatória',             env: 'pagamentos', recal: 'Reestruturar', cor: 'fundamental' },
  acordo:      { nome: 'Acordos',      singular: 'Acordo',      desc: 'fixa e opcional',         env: 'pagamentos', recal: 'Renegociar',   cor: 'acordo' },
  consumo:     { nome: 'Consumo',      singular: 'Consumo',     desc: 'variável e obrigatória',         env: 'pagamentos', recal: 'Reduzir',      cor: 'consumo' },
  divida:      { nome: 'Dívidas',      singular: 'Dívida',      desc: 'gastos do passado',              env: 'pagamentos', recal: null,           cor: 'divida' },
  escolha:     { nome: 'Escolhas',     singular: 'Escolha',     desc: 'variável e opcional',     env: 'corrente',   recal: 'Remover',      cor: 'escolha' }
};

// Pague-se primeiro: Aportes antes de tudo; Escolhas por último.
export const ORDEM = ['aporte', 'fundamental', 'acordo', 'consumo', 'divida', 'escolha'];
export const TIPOS_DESPESA = ['fundamental', 'acordo', 'consumo', 'escolha', 'divida'];

export const RITMOS = {
  rotineira:    { nome: 'Rotineira',    desc: 'acontece todo mês' },
  eventual:     { nome: 'Eventual',     desc: 'imprevisível, mas inevitável' },
  programada:   { nome: 'Programada',   desc: 'data e valor conhecidos' }
};
// Provisionadas = Programadas + Eventuais: guarda-se um pouco todo mês para elas.
export const provisionada = (et) => et.ritmo === 'programada' || et.ritmo === 'eventual';

export const ENVELOPES = {
  recebimento: { nome: 'Recebimento',    desc: 'Onde caem todas as Entradas. Guarda o dinheiro ainda sem nome.' },
  aportes:     { nome: 'Aportes',        desc: 'Investimentos e metas de médio prazo. Pague-se primeiro.' },
  pagamentos:  { nome: 'Pagamentos',     desc: 'Fundamentais, Acordos, Consumo, Dívidas e provisões.' },
  corrente:    { nome: 'Conta Corrente', desc: 'Escolhas do dia a dia, no cartão de débito.' }
};
export const ORDEM_ENV = ['recebimento', 'aportes', 'pagamentos', 'corrente'];

export const ROTA = [
  { id: 'sobrevivencia', nome: 'Sobrevivência', desc: 'Organizar as finanças, eliminar dívidas e criar a reserva de segurança.' },
  { id: 'seguranca',     nome: 'Segurança',     desc: 'A reserva já existe. A prioridade agora é acumular patrimônio.' },
  { id: 'liberdade',     nome: 'Liberdade',     desc: 'O patrimônio gera renda suficiente para cobrir as despesas: Aposentadoria Patrimonial.' },
  { id: 'abundancia',    nome: 'Abundância',    desc: 'O patrimônio cobre as despesas e também os desejos e objetivos adicionais.' }
];

export const TAXAS = [
  { valor: 4, nome: 'Conservador' },
  { valor: 5, nome: 'Moderado' },
  { valor: 6, nome: 'Ambicioso' }
];

// ---------- datas ----------
export function mesDe(data) { return String(data).slice(0, 7); }
export function hoje(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function mesAtual(d = new Date()) { return mesDe(hoje(d)); }
export function somaMes(mes, n) {
  let [a, m] = mes.split('-').map(Number);
  m += n;
  a += Math.floor((m - 1) / 12);
  m = ((m - 1) % 12 + 12) % 12 + 1;
  return `${a}-${String(m).padStart(2, '0')}`;
}
export function mesesEntre(de, ate) {
  const [a1, m1] = de.split('-').map(Number);
  const [a2, m2] = ate.split('-').map(Number);
  return (a2 - a1) * 12 + (m2 - m1);
}
export function diasRestantesNoMes(d = new Date()) {
  const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return ultimo - d.getDate() + 1;
}

// ---------- dinheiro ----------
export function paraCentavos(texto) {
  if (typeof texto === 'number') return Math.round(texto * 100);
  let s = String(texto || '').replace(/[R$\s]/g, '');
  if (!s) return 0;
  const neg = s.startsWith('-');
  s = s.replace(/^[-+]/, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  else if (/^\d{1,3}\.\d{3}$/.test(s)) s = s.replace('.', '');
  const n = Number(s);
  if (!isFinite(n)) return 0;
  return (neg ? -1 : 1) * Math.round(n * 100);
}

// ---------- etiquetas e lançamentos ----------
// Envelope da etiqueta. Provisões de despesas (IPVA, IPTU, Eventuais, inclusive Escolhas) ficam em
// Pagamentos; sonhos, metas e investimentos ficam em Aportes.
export function envelopeDaEtiqueta(et) {
  if (!et) return 'recebimento';
  if (et.tipo !== 'aporte' && provisionada(et)) return 'pagamentos';
  return TIPOS[et.tipo].env;
}

function mapaEtiquetas(state) {
  const m = {};
  for (const e of state.etiquetas) m[e.id] = e;
  return m;
}

// Efeito de um lançamento no saldo disponível de uma etiqueta.
function efeitoEtiqueta(l) {
  if (!l.etiquetaId) return 0;
  if (l.tipo === 'saida') return -l.valor;
  if (l.tipo === 'entrada') return l.valor; // estorno/reembolso
  return 0;
}

export function etiquetadoNoMes(state, mes, id) {
  return (state.orcamento[mes] && state.orcamento[mes][id]) || 0;
}

// Disponível de uma etiqueta ao fim do mês (acumula meses anteriores, como envelopes).
export function disponivel(state, id, mes) {
  let total = 0;
  for (const [m, linhas] of Object.entries(state.orcamento)) {
    if (m <= mes && linhas[id]) total += linhas[id];
  }
  for (const l of state.lancamentos) {
    if (l.etiquetaId === id && mesDe(l.data) <= mes) total += efeitoEtiqueta(l);
  }
  return total;
}

export function gastoNoMes(state, id, mes) {
  let t = 0;
  for (const l of state.lancamentos) {
    if (l.etiquetaId === id && mesDe(l.data) === mes) t -= efeitoEtiqueta(l);
  }
  return t;
}

// Dinheiro sem nome: tudo que entrou sem etiqueta menos tudo que já foi etiquetado.
export function semNome(state) {
  let t = 0;
  for (const l of state.lancamentos) {
    if (l.tipo === 'entrada' && !l.etiquetaId) t += l.valor;
  }
  for (const linhas of Object.values(state.orcamento)) {
    for (const v of Object.values(linhas)) t -= v;
  }
  return t;
}

export function faturaAberta(state) {
  let t = 0;
  for (const l of state.lancamentos) {
    if (l.tipo === 'saida' && l.meio === 'credito') t += l.valor;
    if (l.tipo === 'fatura') t -= l.valor;
  }
  return t;
}

export function saldosEnvelopes(state) {
  const s = { recebimento: 0, aportes: 0, pagamentos: 0, corrente: 0 };
  const ets = mapaEtiquetas(state);
  for (const l of state.lancamentos) {
    if (l.tipo === 'entrada') {
      const env = l.envelope || (l.etiquetaId ? envelopeDaEtiqueta(ets[l.etiquetaId]) : 'recebimento');
      s[env] += l.valor;
    } else if (l.tipo === 'aplicacao') {
      s[l.envelope || 'aportes'] -= l.valor; // investido ou guardado fora da conta de Aportes
    } else if (l.tipo === 'saida') {
      if (l.meio === 'credito') continue; // cartão não é despesa: paga-se na fatura
      if (l.envelope === 'fora') continue; // pago com dinheiro que já estava aplicado
      const env = l.envelope || envelopeDaEtiqueta(ets[l.etiquetaId]);
      s[env] -= l.valor;
    } else if (l.tipo === 'transferencia') {
      s[l.de] -= l.valor;
      s[l.para] += l.valor;
    } else if (l.tipo === 'fatura') {
      s[l.envelope || 'pagamentos'] -= l.valor;
    }
  }
  return s;
}

// Quanto cada envelope deveria ter, pela soma das etiquetas que moram nele.
export function necessarioPorEnvelope(state, mes) {
  const n = { recebimento: Math.max(0, semNome(state)), aportes: 0, pagamentos: 0, corrente: 0 };
  for (const e of state.etiquetas) {
    if (e.arquivada) continue;
    const d = disponivel(state, e.id, mes);
    if (d > 0) n[envelopeDaEtiqueta(e)] += d;
  }
  n.pagamentos += Math.max(0, faturaAberta(state));
  return n;
}

// Plano de transferências entre envelopes (Distribuição do mês).
export function planoDistribuicao(state, mes) {
  const saldo = saldosEnvelopes(state);
  const nec = necessarioPorEnvelope(state, mes);
  const falta = [];
  const sobra = [];
  for (const env of ORDEM_ENV) {
    const dif = nec[env] - saldo[env];
    if (dif > 0) falta.push({ env, valor: dif });
    else if (dif < 0) sobra.push({ env, valor: -dif });
  }
  // Recebimento é a primeira fonte; depois os demais envelopes com sobra.
  sobra.sort((a, b) => (a.env === 'recebimento' ? -1 : b.env === 'recebimento' ? 1 : 0));
  const prioridade = { aportes: 0, pagamentos: 1, corrente: 2, recebimento: 3 };
  falta.sort((a, b) => prioridade[a.env] - prioridade[b.env]);
  const plano = [];
  for (const f of falta) {
    for (const s of sobra) {
      if (f.valor <= 0) break;
      if (s.valor <= 0) continue;
      const v = Math.min(f.valor, s.valor);
      plano.push({ de: s.env, para: f.env, valor: v });
      f.valor -= v;
      s.valor -= v;
    }
  }
  const descoberto = falta.reduce((t, f) => t + f.valor, 0);
  return { plano, descoberto, saldo, necessario: nec };
}

// ---------- metas (Programadas, Eventuais com saldo-alvo e Aportes com meta) ----------
export function vencimentoEfetivo(meta, mes) {
  if (!meta || !meta.mes) return null;
  let v = meta.mes;
  if (meta.anual) while (v < mes) v = somaMes(v, 12);
  return v;
}

// Quanto etiquetar neste mês para a etiqueta seguir o plano.
export function sugestaoMensal(state, et, mes) {
  const temMeta = et.meta && et.meta.valor > 0 && et.meta.mes;
  if (et.ritmo === 'eventual' && et.meta && et.meta.valor > 0 && !et.meta.mes) {
    // Eventual com saldo-alvo: guarda o valor mensal até o fundo chegar ao alvo.
    const jaTem = disponivel(state, et.id, somaMes(mes, -1));
    const ja = etiquetadoNoMes(state, mes, et.id);
    const falta = Math.max(0, et.meta.valor - jaTem - ja);
    return Math.min(Math.max(0, (et.valor || 0) - ja), falta);
  }
  if ((et.ritmo === 'programada' || et.tipo === 'aporte') && temMeta) {
    const venc = vencimentoEfetivo(et.meta, mes);
    if (venc < mes) return 0;
    const restante = Math.max(1, mesesEntre(mes, venc) + 1);
    const jaTem = disponivel(state, et.id, somaMes(mes, -1));
    const ja = etiquetadoNoMes(state, mes, et.id);
    const falta = et.meta.valor - jaTem;
    return Math.max(0, Math.ceil(falta / restante / 100) * 100 - ja);
  }
  return Math.max(0, (et.valor || 0) - etiquetadoNoMes(state, mes, et.id));
}

// Valor mensal equivalente (para Check Up e Capacidade Financeira planejada).
export function equivalenteMensal(et, mes = mesAtual()) {
  if (et.ritmo === 'programada' && et.meta && et.meta.valor) {
    if (et.meta.anual) return Math.round(et.meta.valor / 12);
    const meses = et.meta.mes ? Math.max(1, mesesEntre(mes, et.meta.mes) + 1) : 12;
    return Math.round(et.meta.valor / meses);
  }
  return et.valor || 0;
}

// Etiquetar automaticamente na ordem Pague-se Primeiro até o dinheiro sem nome acabar.
// 1ª passada: cada etiqueta recebe o valor mensal do plano (Escolhas incluídas).
// 2ª passada: o que falta para as metas (ex.: provisão atrasada) recebe o que sobrar.
export function propostaEtiquetagem(state, mes) {
  let livre = semNome(state);
  const ets = ORDEM.flatMap((tipo) => state.etiquetas.filter((e) => e.tipo === tipo && !e.arquivada));
  const dado = {};
  const sug = {};
  for (const et of ets) sug[et.id] = sugestaoMensal(state, et, mes);
  for (const et of ets) {
    if (livre <= 0) break;
    const plano = Math.max(0, equivalenteMensal(et, mes) - etiquetadoNoMes(state, mes, et.id));
    const v = Math.min(sug[et.id], plano, livre);
    if (v > 0) { dado[et.id] = v; livre -= v; }
  }
  for (const et of ets) {
    if (livre <= 0) break;
    const v = Math.min(sug[et.id] - (dado[et.id] || 0), livre);
    if (v > 0) { dado[et.id] = (dado[et.id] || 0) + v; livre -= v; }
  }
  const proposta = ets.filter((e) => dado[e.id] > 0).map((e) => ({ id: e.id, valor: dado[e.id], completo: dado[e.id] >= sug[e.id] }));
  return { proposta, sobra: livre };
}

// ---------- Capacidade Financeira ----------
export function resumoMes(state, mes) {
  const ets = mapaEtiquetas(state);
  let receitas = 0, despesas = 0, aportes = 0;
  for (const l of state.lancamentos) {
    if (mesDe(l.data) !== mes) continue;
    if (l.tipo === 'entrada' && !l.etiquetaId && !l.origem) receitas += l.valor;
    if (l.tipo === 'saida' || (l.tipo === 'entrada' && l.etiquetaId)) {
      const et = ets[l.etiquetaId];
      const v = l.tipo === 'saida' ? l.valor : -l.valor;
      if (et && et.tipo === 'aporte') aportes += v; else despesas += v;
    }
  }
  let despPlan = 0, aportePlan = 0;
  for (const [id, v] of Object.entries(state.orcamento[mes] || {})) {
    const et = ets[id];
    if (!et) continue;
    if (et.tipo === 'aporte') aportePlan += v; else despPlan += v;
  }
  return { receitas, despesas, aportes, despPlan, aportePlan, capacidade: receitas - despPlan };
}

// ---------- Check Up e Rota do Investidor ----------
export function capitalLiberdade(custoMensal, rendasVitalicias, taxaPct) {
  const precisa = Math.max(0, custoMensal - (rendasVitalicias || 0));
  return Math.round((precisa * 12) / (taxaPct / 100));
}

// ck: { entradas, despesasPorTipo{...}, mesesMeta (meses de despesas desejados na Reserva de
//       Segurança), totalInvestido, dividasSaldo, dividasAtrasadas(bool), rendasVitalicias, custoSonhos, taxa }
// Check Ups antigos (reservaSeguranca + provisoes + investimentos) continuam funcionando.
export function totalInvestido(ck) {
  if (ck.totalInvestido != null) return ck.totalInvestido;
  return (ck.reservaSeguranca || 0) + (ck.provisoes || 0) + (ck.investimentos || 0);
}

export function analisarCheckUp(ck) {
  const despesas = TIPOS_DESPESA.reduce((t, k) => t + (ck.despesasPorTipo[k] || 0), 0);
  const capacidade = ck.entradas - despesas;
  const capacidadePct = ck.entradas > 0 ? capacidade / ck.entradas : 0;
  const total = totalInvestido(ck);
  const mesesMeta = ck.mesesMeta || 6;
  const metaReserva = mesesMeta * despesas;
  const mesesReserva = despesas > 0 ? total / despesas : 0;
  const taxa = ck.taxa || 4;
  const capLib = capitalLiberdade(despesas, ck.rendasVitalicias, taxa);
  const custoSonhos = ck.custoSonhos > 0 ? ck.custoSonhos : Math.round(despesas * 1.5);
  const capAbund = capitalLiberdade(custoSonhos, ck.rendasVitalicias, taxa);
  let etapa = 'seguranca';
  if (total < metaReserva) etapa = 'sobrevivencia';
  else if (capAbund > 0 && total >= capAbund) etapa = 'abundancia';
  else if (total >= capLib) etapa = 'liberdade';
  return {
    despesas, capacidade, capacidadePct, reservas: total, patrimonio: total,
    mesesMeta, metaReserva, mesesReserva, progressoReserva: metaReserva > 0 ? Math.min(1, total / metaReserva) : 1,
    capitalLiberdade: capLib, capitalAbundancia: capAbund, custoSonhos,
    progressoLiberdade: capLib > 0 ? Math.min(1, total / capLib) : 1,
    etapa
  };
}

// Próximo passo sugerido para a etapa atual da Rota.
export function proximoPasso(an, ck) {
  if (an.capacidade < 0) return 'Suas despesas passam das entradas. Comece pela Recalibragem: Reestruturar, Renegociar, Reduzir, Remover.';
  if (an.etapa === 'sobrevivencia') {
    const falta = Math.max(0, an.metaReserva - an.patrimonio);
    return `Construa a Reserva de Segurança: faltam cerca de ${fmtCurto(falta)} para ${an.mesesMeta} meses de despesas.`;
  }
  if (an.etapa === 'seguranca') return `Direcione os Aportes para acumular patrimônio. Faltam ${fmtCurto(Math.max(0, an.capitalLiberdade - an.patrimonio))} para o Capital de Liberdade.`;
  if (an.etapa === 'liberdade') return 'Seu patrimônio cobre as despesas. A prioridade passa a incluir a preservação do patrimônio.';
  return 'Você chegou à Abundância. Mantenha a Sintonia Periódica e proteja o patrimônio.';
}

export function fmtCurto(c) {
  const r = c / 100;
  if (Math.abs(r) >= 1e6) return 'R$ ' + (r / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi';
  if (Math.abs(r) >= 1e4) return 'R$ ' + Math.round(r / 1e3).toLocaleString('pt-BR') + ' mil';
  return 'R$ ' + Math.round(r).toLocaleString('pt-BR');
}

// Despesas planejadas por tipo, a partir das etiquetas (base do Check Up).
export function despesasPorTipoDasEtiquetas(state) {
  const r = { fundamental: 0, acordo: 0, consumo: 0, escolha: 0, divida: 0 };
  for (const e of state.etiquetas) {
    if (e.arquivada || e.tipo === 'aporte') continue;
    r[e.tipo] += equivalenteMensal(e);
  }
  return r;
}

// ---------- Contas do mês (checklist sem valores) ----------
// contas = { modelo: [{ id, nome, dia, etiquetaId?, fatura? }], meses: { 'AAAA-MM': [{ id, modeloId?, nome, dia, etiquetaId?, fatura?, pago, pagoEm? }] } }
export const MESES_ABERTOS = 3;

function itemDoModelo(m, novoId) {
  return { id: novoId(), modeloId: m.id, nome: m.nome, dia: m.dia, etiqueta: m.etiqueta || undefined, etiquetaId: m.etiquetaId || undefined, fatura: !!m.fatura, pago: false };
}

// Garante as listas do mês atual e dos próximos (MESES_ABERTOS no total). Listas já criadas não mudam.
export function garantirMeses(contas, mes, novoId, quantos = MESES_ABERTOS) {
  let criou = false;
  if (!contas.modelo.length) return false;
  for (let i = 0; i < quantos; i++) {
    const m = somaMes(mes, i);
    if (!contas.meses[m]) { contas.meses[m] = contas.modelo.map((x) => itemDoModelo(x, novoId)); criou = true; }
  }
  return criou;
}

export function ultimoMesCriado(contas) {
  const ks = Object.keys(contas.meses).sort();
  return ks[ks.length - 1] || null;
}

export function criarProximoMes(contas, mesAtualStr, novoId) {
  const ult = ultimoMesCriado(contas);
  const prox = ult && ult >= mesAtualStr ? somaMes(ult, 1) : mesAtualStr;
  contas.meses[prox] = contas.modelo.map((x) => itemDoModelo(x, novoId));
  return prox;
}

// Aplica uma mudança do modelo às listas do mês indicado em diante (o histórico fica como está).
export function propagarModelo(contas, modeloItem, aPartirDe, novoId) {
  for (const [m, itens] of Object.entries(contas.meses)) {
    if (m < aPartirDe) continue;
    const it = itens.find((x) => x.modeloId === modeloItem.id);
    if (it) Object.assign(it, { nome: modeloItem.nome, dia: modeloItem.dia, etiqueta: modeloItem.etiqueta || undefined, etiquetaId: modeloItem.etiquetaId || undefined, fatura: !!modeloItem.fatura });
    else itens.push(itemDoModelo(modeloItem, novoId));
  }
}

export function removerDoModelo(contas, modeloId, aPartirDe) {
  contas.modelo = contas.modelo.filter((x) => x.id !== modeloId);
  for (const [m, itens] of Object.entries(contas.meses)) {
    if (m < aPartirDe) continue;
    contas.meses[m] = itens.filter((x) => x.modeloId !== modeloId || x.pago);
  }
}

// Lê uma lista colada da Nota: "DIA 05 - ALUGUEL", "*** DIA 10 - COND", "10 - Gás", "Gás - dia 10".
export function lerListaContas(texto) {
  const out = [];
  for (let linha of String(texto || '').split(/\r?\n/)) {
    linha = linha.replace(/^[\s*•\-–○◯☐✓✔☑]+/, '').trim();
    if (!linha) continue;
    let m = linha.match(/^(?:dia\s*)?(\d{1,2})\s*[-–:.)]?\s+(.+)$/i);
    let dia, nome;
    if (m) { dia = Number(m[1]); nome = m[2]; }
    else if ((m = linha.match(/^(.+?)\s*[-–:]\s*(?:dia\s*)?(\d{1,2})$/i))) { nome = m[1]; dia = Number(m[2]); }
    else continue;
    nome = nome.replace(/^[-–:\s]+/, '').trim();
    if (!nome || dia < 1 || dia > 31) continue;
    if (nome === nome.toUpperCase() && /[A-ZÀ-Ú]/.test(nome)) nome = tituloBR(nome);
    out.push({ nome, dia });
  }
  return out;
}

const MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em']);
function tituloBR(s) {
  return s.toLowerCase().split(/\s+/).map((p, i) => {
    if (i > 0 && MINUSCULAS.has(p)) return p;
    if (/^[a-z]{2,4}$/.test(p) && ['tim', 'amex', 'cassi', 'capec'].includes(p)) return p.toUpperCase();
    return p.charAt(0).toUpperCase() + p.slice(1);
  }).join(' ');
}

export function diasNoMes(mes) { const [a, m] = mes.split('-').map(Number); return new Date(a, m, 0).getDate(); }

// Situação de cada conta: paga, vencida, hoje, proxima (a próxima a vencer) ou aberta.
export function situacaoContas(itens, mes, hojeStr) {
  const mesHoje = mesDe(hojeStr);
  const diaHoje = Number(hojeStr.slice(8, 10));
  const ord = [...itens].sort((a, b) => a.dia - b.dia || a.nome.localeCompare(b.nome));
  let marcouProxima = false;
  return ord.map((it) => {
    const dia = Math.min(it.dia, diasNoMes(mes));
    let sit = 'aberta';
    if (it.pago) sit = 'paga';
    else if (mes < mesHoje || (mes === mesHoje && dia < diaHoje)) sit = 'vencida';
    else if (mes === mesHoje && dia === diaHoje) sit = 'hoje';
    else if (!marcouProxima && mes === mesHoje) { sit = 'proxima'; marcouProxima = true; }
    if (sit === 'hoje') marcouProxima = true;
    return { ...it, diaEf: dia, sit };
  });
}

// ---------- Modo Basic: plano mensal, Repartir e provisões ----------
// Renda que a pessoa espera por mês: a dos Ajustes ou a do último Check Up.
export function rendaPlanejada(state) {
  const ents = (state.entradas || []).filter((e) => !e.arquivada);
  if (ents.length) return ents.reduce((t, e) => t + (e.valor || 0), 0);
  if (state.config && state.config.rendaMensal > 0) return state.config.rendaMensal;
  const ck = state.checkups && state.checkups[state.checkups.length - 1];
  return ck ? ck.entradas || 0 : 0;
}

// Quanto a etiqueta precisa receber no mês (valor mensal, ou a parcela da provisão).
export function necessarioNoMes(state, et, mes) {
  return etiquetadoNoMes(state, mes, et.id) + sugestaoMensal(state, et, mes);
}

// Plano do mês por envelope. Conta Corrente = o que sobra da renda (livre para gastar).
export function planoMensal(state, mes) {
  const p = { aportes: 0, pagamentos: 0, escolhas: 0 };
  for (const e of state.etiquetas) {
    if (e.arquivada || e.sistema) continue;
    const env = envelopeDaEtiqueta(e);
    const v = necessarioNoMes(state, e, mes);
    if (env === 'corrente') p.escolhas += v; else p[env] += v;
  }
  const renda = rendaPlanejada(state);
  const corrente = renda > 0 ? renda - p.aportes - p.pagamentos : p.escolhas;
  return { renda, aportes: p.aportes, pagamentos: p.pagamentos, escolhas: p.escolhas, corrente };
}

export function repartidoNoMes(state, mes) {
  const r = { aportes: 0, pagamentos: 0, corrente: 0 };
  for (const x of state.reparticoes || []) {
    if (x.mes !== mes) continue;
    for (const k of Object.keys(r)) r[k] += x[k] || 0;
  }
  return r;
}

// Sugestão para repartir `total`: completa Aportes, Pagamentos e Conta Corrente do mês,
// nessa ordem (pague-se primeiro). Se vier a mais, o excedente vai para Aportes;
// se vier a menos, o que falta sai primeiro da Conta Corrente.
export function sugestaoRepartir(state, mes, total) {
  const p = planoMensal(state, mes);
  const r = repartidoNoMes(state, mes);
  let resto = Math.max(0, total);
  const out = { aportes: 0, pagamentos: 0, corrente: 0 };
  for (const env of ['aportes', 'pagamentos', 'corrente']) {
    const v = Math.min(Math.max(0, p[env] - r[env]), resto);
    out[env] = v;
    resto -= v;
  }
  // O que passar do plano fica no Recebimento (o usuário pode mudar à mão).
  return out;
}

// Divide o valor repartido para um envelope entre as etiquetas dele.
// Cada etiqueta recebe o que falta para o mês, na ordem pague-se primeiro.
// O que sobrar volta em `resto`, para o app pôr na etiqueta padrão do envelope.
export function alocarRepartir(state, mes, env, valor) {
  const ets = ORDEM.flatMap((t) => state.etiquetas.filter((e) => e.tipo === t && !e.arquivada && !e.sistema && envelopeDaEtiqueta(e) === env));
  const dado = {};
  let resto = valor;
  const sug = {};
  for (const et of ets) sug[et.id] = sugestaoMensal(state, et, mes);
  for (const et of ets) {
    if (resto <= 0) break;
    const v = Math.min(sug[et.id], resto);
    if (v > 0) { dado[et.id] = v; resto -= v; }
  }
  return { dado, resto: Math.max(0, resto) };
}

// Provisões (Programadas, Eventuais e Aportes com meta) com o quanto já foi guardado.
export function provisoes(state, mes) {
  return state.etiquetas
    .filter((e) => !e.arquivada && !e.sistema && (provisionada(e) || (e.tipo === 'aporte' && e.meta && e.meta.valor > 0)))
    .map((e) => {
      const guardado = disponivel(state, e.id, mes);
      const alvo = e.meta && e.meta.valor > 0 ? e.meta.valor : 0;
      const venc = e.meta && e.meta.mes ? vencimentoEfetivo(e.meta, mes) : null;
      return { id: e.id, nome: e.nome, tipo: e.tipo, ritmo: e.ritmo, guardado, alvo, venc, progresso: alvo > 0 ? Math.max(0, Math.min(1, guardado / alvo)) : null };
    })
    .sort((a, b) => (a.venc || '9999') .localeCompare(b.venc || '9999'));
}

// Panorama dos próximos meses: as provisões com data que vencem em cada mês e se estão no ritmo.
export function panorama(state, mesIni, n = 12) {
  const meses = Array.from({ length: n }, (_, i) => ({ mes: somaMes(mesIni, i), itens: [] }));
  for (const et of state.etiquetas) {
    if (et.arquivada || !et.meta || !(et.meta.valor > 0) || !et.meta.mes) continue;
    if (!(et.ritmo === 'programada' || et.tipo === 'aporte')) continue;
    const venc = vencimentoEfetivo(et.meta, mesIni);
    const idx = mesesEntre(mesIni, venc);
    if (idx < 0 || idx >= n) continue;
    const guardado = disponivel(state, et.id, mesIni);
    const restante = Math.max(1, idx + (etiquetadoNoMes(state, mesIni, et.id) > 0 ? 0 : 1));
    const falta = Math.max(0, et.meta.valor - guardado);
    const porMes = Math.ceil(falta / restante / 100) * 100;
    meses[idx].itens.push({ id: et.id, nome: et.nome, tipo: et.tipo, valor: et.meta.valor, guardado, falta, porMes, pronta: falta === 0 });
  }
  return meses;
}

// ---------- Basic: o que acontece de verdade (saldos, entradas, pagamentos) ----------
export function entradasAtivas(state) { return (state.entradas || []).filter((e) => !e.arquivada); }

export function recebidoNoMes(state, entradaId, mes) {
  let t = 0;
  for (const l of state.lancamentos) if (l.tipo === 'entrada' && l.fonteId === entradaId && mesDe(l.data) === mes) t += l.valor;
  return t;
}

const ehProvisao = (e) => provisionada(e) || (e.tipo === 'aporte' && e.meta && e.meta.valor > 0);

// Dinheiro separado em provisões dentro de um envelope.
export function provisionadoNoEnvelope(state, env, mes) {
  let t = 0;
  for (const e of state.etiquetas) {
    if (e.arquivada || e.sistema || envelopeDaEtiqueta(e) !== env || !ehProvisao(e)) continue;
    t += Math.max(0, disponivel(state, e.id, mes) - aplicadoNaEtiqueta(state, e.id));
  }
  return t;
}

// Livre para gastar = saldo da Conta Corrente menos o que está provisionado nela.
export function livreParaGastar(state, mes) {
  return saldosEnvelopes(state).corrente - provisionadoNoEnvelope(state, 'corrente', mes);
}

// Contas do mês que saem de Pagamentos (sem as provisões): plano, pago e o que falta.
export function contasAPagar(state, mes) {
  return ORDEM.flatMap((t) => state.etiquetas.filter((e) => e.tipo === t && !e.arquivada && !e.sistema && envelopeDaEtiqueta(e) === 'pagamentos' && !ehProvisao(e)))
    .map((e) => {
      const plano = equivalenteMensal(e, mes);
      const pago = gastoNoMes(state, e.id, mes);
      return { id: e.id, nome: e.nome, tipo: e.tipo, plano, pago, falta: Math.max(0, plano - pago) };
    });
}

// Dinheiro de uma etiqueta de Aportes que já saiu da conta (investido ou guardado no sonho).
export function aplicadoNaEtiqueta(state, id) {
  let t = 0;
  for (const l of state.lancamentos) {
    if (l.etiquetaId !== id) continue;
    if (l.tipo === 'aplicacao') t += l.valor;
    if (l.tipo === 'saida' && l.envelope === 'fora') t -= l.valor;
  }
  return Math.max(0, t);
}

// Etiquetas de Aportes: quanto foi destinado, quanto já saiu da conta e quanto ainda está nela.
export function aportesNaConta(state, mes) {
  return state.etiquetas.filter((e) => e.tipo === 'aporte' && !e.arquivada && !e.sistema)
    .map((e) => {
      const guardado = Math.max(0, disponivel(state, e.id, mes));
      const aplicado = aplicadoNaEtiqueta(state, e.id);
      return { id: e.id, nome: e.nome, meta: !!(e.meta && e.meta.valor > 0), alvo: e.meta && e.meta.valor > 0 ? e.meta.valor : 0, guardado, aplicado, naConta: Math.max(0, guardado - aplicado) };
    });
}

// Opção A (Basic): como o repartido do mês na Conta Corrente ficou separado
// entre as Escolhas do plano e o Livre. É só visual: não pede registrar gastos.
export function separacaoCorrente(state, mes) {
  const o = state.orcamento[mes] || {};
  const itens = [];
  let livre = 0;
  for (const e of state.etiquetas) {
    if (e.arquivada || envelopeDaEtiqueta(e) !== 'corrente' || ehProvisao(e)) continue;
    const v = o[e.id] || 0;
    if (e.sistema === 'livre') { livre += v; continue; }
    if (v > 0 || e.valor > 0) itens.push({ id: e.id, nome: e.nome, repartido: Math.max(0, v), plano: e.valor || 0 });
  }
  const somaItens = itens.reduce((t, i) => t + i.repartido, 0);
  // Livre = o que está na Conta Corrente e não foi separado para nenhuma Escolha.
  const saldo = saldosEnvelopes(state).corrente - provisionadoNoEnvelope(state, 'corrente', mes);
  return { itens, livre: saldo - somaItens, saldo, total: somaItens + Math.max(0, livre) };
}
