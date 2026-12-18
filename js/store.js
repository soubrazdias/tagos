// TAGOS — dados locais (localStorage), backup e dados de exemplo.
import { mesAtual, somaMes } from './calc.js';
import * as Cofre from './cofre.js';

const CHAVE = 'tagos:v1';
const VERSAO = 1;

export function estadoVazio() {
  return {
    versao: VERSAO,
    criadoEm: new Date().toISOString(),
    config: { nome: '', taxa: 4, ultimoBackup: null, modo: 'basic', proLiberado: false, rendaMensal: 0, recebe: 'mensal', diaRecebe: 5, dicas: {} },
    bancos: { recebimento: '', aportes: '', pagamentos: '', corrente: '' },
    etiquetas: [],
    orcamento: {},
    lancamentos: [],
    reparticoes: [],
    entradas: [],
    checkups: [],
    conferencias: [],
    contas: { modelo: [], meses: {} }
  };
}

let bloqueado = Cofre.existe();
let estado = bloqueado ? null : carregar();
const ouvintes = new Set();

function carregar() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return null;
    return migrar(JSON.parse(bruto));
  } catch (e) {
    console.error('Falha ao ler dados locais', e);
    return null;
  }
}

function migrar(s) {
  const base = estadoVazio();
  const etiquetas = (s.etiquetas || []).map((e) => (e.ritmo === 'provisionada' ? { ...e, ritmo: 'programada' } : e));
  const contas = { modelo: [], meses: {}, ...(s.contas || {}) };
  return { ...base, ...s, etiquetas, contas, config: { ...base.config, ...(s.config || {}) }, bancos: { ...base.bancos, ...(s.bancos || {}) } };
}

export function obter() { return estado; }
export function iniciado() { return !!estado; }
export function estaBloqueado() { return bloqueado; }
export function temPin() { return Cofre.existe(); }

// Gravações cifradas em fila, para nunca sobrepor uma versão mais nova.
let fila = Promise.resolve();
export function salvar() {
  if (Cofre.existe()) {
    if (Cofre.aberto() && estado) {
      const texto = JSON.stringify(estado);
      fila = fila.then(() => Cofre.gravar(texto)).catch((e) => console.error('Falha ao cifrar', e));
    }
  } else if (estado) {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  }
  ouvintes.forEach((f) => f(estado));
}
export function aguardarGravacao() { return fila; }

// ---------- proteção ----------
function abrirTexto(texto) { estado = migrar(JSON.parse(texto)); bloqueado = false; }
export async function desbloquearComPin(pin) { abrirTexto(await Cofre.abrirComPin(pin)); }
export async function desbloquearComBiometria() { abrirTexto(await Cofre.abrirComBiometria()); }
export function bloquear() {
  if (!Cofre.existe()) return;
  Cofre.fechar();
  estado = null;
  bloqueado = true;
}
export async function definirPin(pin) {
  await fila;
  await Cofre.criar(pin, JSON.stringify(estado));
  localStorage.removeItem(CHAVE);
}
export async function removerPin() {
  await fila;
  localStorage.setItem(CHAVE, JSON.stringify(estado));
  await Cofre.desligar();
}
export const biometria = {
  disponivel: Cofre.biometriaDisponivel,
  ligada: Cofre.biometriaLigada,
  ligar: Cofre.ligarBiometria,
  desligar: Cofre.desligarBiometria
};

export function alterar(fn) {
  if (!estado) estado = estadoVazio();
  fn(estado);
  salvar();
}

export function aoMudar(f) { ouvintes.add(f); }

export function novoId(prefixo = 'x') {
  return prefixo + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function comecarVazio() { estado = estadoVazio(); salvar(); }

export async function apagarTudo() {
  localStorage.removeItem(CHAVE);
  await Cofre.desligar();
  estado = null;
  bloqueado = false;
  ouvintes.forEach((f) => f(estado));
}

export function exportarJSON() {
  return JSON.stringify({ app: 'TAGOS', exportadoEm: new Date().toISOString(), dados: estado }, null, 2);
}

export function importarJSON(texto) {
  const obj = JSON.parse(texto);
  const dados = obj && obj.app === 'TAGOS' ? obj.dados : obj;
  if (!dados || !Array.isArray(dados.etiquetas) || !Array.isArray(dados.lancamentos)) {
    throw new Error('Arquivo não parece ser um backup do TAGOS.');
  }
  estado = migrar(dados);
  bloqueado = false;
  salvar();
}

// Pede ao navegador para não apagar os dados quando faltar espaço.
export async function pedirPersistencia() {
  try {
    if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
  } catch (e) { /* ignorar */ }
  return false;
}

// ---------- dados de exemplo ----------
export function carregarExemplo() {
  const s = estadoVazio();
  s.config.nome = 'Exemplo';
  s.config.exemplo = true;
  const mes = mesAtual();
  const diaHoje = new Date().getDate();
  const d = (dia) => `${mes}-${String(Math.min(dia, diaHoje)).padStart(2, '0')}`;
  const r = (v) => Math.round(v * 100);
  const E = (nome, tipo, ritmo, valor, extra = {}) => {
    const e = { id: novoId('et'), nome, tipo, ritmo, valor: r(valor), ...extra };
    s.etiquetas.push(e);
    return e;
  };
  const portfolio = E('Portfólio', 'aporte', 'rotineira', 1700);
  const ferias = E('Férias de julho', 'aporte', 'programada', 0, { meta: { valor: r(6000), mes: `${mes.slice(0, 4) * 1 + 1}-07`, anual: false } });
  const aluguel = E('Aluguel', 'fundamental', 'rotineira', 2400);
  const saude = E('Plano de saúde', 'fundamental', 'rotineira', 1100);
  const iptu = E('IPTU', 'fundamental', 'programada', 0, { meta: { valor: r(3000), mes: `${mes.slice(0, 4) * 1 + 1}-02`, anual: true } });
  const ingles = E('Curso de inglês', 'acordo', 'rotineira', 520);
  const academia = E('Academia', 'acordo', 'rotineira', 250);
  const assin = E('Assinaturas', 'acordo', 'rotineira', 130);
  const mercado = E('Mercado', 'consumo', 'rotineira', 1200);
  const luz = E('Luz', 'consumo', 'rotineira', 250);
  const agua = E('Água', 'consumo', 'rotineira', 120);
  const gas = E('Gás', 'consumo', 'rotineira', 80);
  const comb = E('Combustível', 'consumo', 'rotineira', 350);
  const carroMan = E('Manutenção do carro', 'consumo', 'eventual', 150, { meta: { valor: r(2000) } });
  const farm = E('Farmácia', 'consumo', 'eventual', 150);
  const carro = E('Financiamento do carro', 'divida', 'rotineira', 800, { saldoDevedor: r(21600) });
  const rest = E('Restaurantes', 'escolha', 'rotineira', 800);
  const lazer = E('Lazer', 'escolha', 'rotineira', 600);

  const L = (o) => s.lancamentos.push({ id: novoId('l'), ...o });
  // saldos iniciais: provisão já guardada para o IPTU e para as férias
  L({ tipo: 'entrada', data: d(1), valor: r(1500), envelope: 'pagamentos', descricao: 'Saldo inicial', origem: 'inicial' });
  L({ tipo: 'entrada', data: d(1), valor: r(2400), envelope: 'aportes', descricao: 'Saldo inicial', origem: 'inicial' });
  s.orcamento[somaMes(mes, -1)] = { [iptu.id]: r(1500), [ferias.id]: r(2400) };
  L({ tipo: 'entrada', data: d(5), valor: r(12000), envelope: 'recebimento', descricao: 'Salário' });

  const o = {};
  o[portfolio.id] = r(1700); o[ferias.id] = r(800);
  o[aluguel.id] = r(2400); o[saude.id] = r(1100); o[iptu.id] = r(250);
  o[ingles.id] = r(520); o[academia.id] = r(250); o[assin.id] = r(130);
  o[luz.id] = r(250); o[agua.id] = r(120); o[gas.id] = r(80); o[carroMan.id] = r(150);
  o[mercado.id] = r(1200); o[comb.id] = r(350); o[farm.id] = r(150);
  o[carro.id] = r(800); o[rest.id] = r(800); o[lazer.id] = r(600);
  s.orcamento[mes] = o;

  L({ tipo: 'transferencia', data: d(5), valor: r(2500), de: 'recebimento', para: 'aportes', descricao: 'Distribuição do mês' });
  L({ tipo: 'transferencia', data: d(5), valor: r(7600), de: 'recebimento', para: 'pagamentos', descricao: 'Distribuição do mês' });
  L({ tipo: 'transferencia', data: d(5), valor: r(1400), de: 'recebimento', para: 'corrente', descricao: 'Distribuição do mês' });

  L({ tipo: 'saida', data: d(5), valor: r(2400), etiquetaId: aluguel.id, meio: 'boleto', descricao: 'Aluguel' });
  L({ tipo: 'saida', data: d(6), valor: r(1100), etiquetaId: saude.id, meio: 'debito', descricao: 'Plano de saúde' });
  L({ tipo: 'saida', data: d(6), valor: r(250), etiquetaId: academia.id, meio: 'credito', descricao: 'Academia' });
  L({ tipo: 'saida', data: d(6), valor: r(78), etiquetaId: assin.id, meio: 'credito', descricao: 'Streaming' });
  L({ tipo: 'saida', data: d(7), valor: r(560), etiquetaId: mercado.id, meio: 'debito', descricao: 'Mercado do mês' });
  L({ tipo: 'saida', data: d(8), valor: r(140), etiquetaId: comb.id, meio: 'debito', descricao: 'Posto' });
  L({ tipo: 'saida', data: d(8), valor: r(630), etiquetaId: rest.id, meio: 'debito', descricao: 'Jantares' });
  L({ tipo: 'saida', data: d(9), valor: r(380), etiquetaId: lazer.id, meio: 'debito', descricao: 'Cinema e passeio' });

  s.checkups.push({
    id: novoId('ck'), data: d(1),
    entradas: r(12000),
    despesasPorTipo: { fundamental: r(3750), acordo: r(900), consumo: r(2300), escolha: r(1400), divida: r(800) },
    mesesMeta: 6, totalInvestido: r(86500), dividasSaldo: r(21600),
    dividasAtrasadas: false, rendasVitalicias: 0, custoSonhos: 0, taxa: 4
  });
  s.contas.modelo = [['Aluguel', 5, aluguel.id], ['Plano de saúde', 6, saude.id], ['Gás', 10, gas.id], ['Luz', 15, luz.id], ['Água', 18, agua.id], ['Curso de inglês', 20, ingles.id], ['Financiamento do carro', 22, carro.id], ['Celular', 25]]
    .map(([nome, dia]) => ({ id: novoId('cm'), nome, dia }));
  s.contas.modelo.push({ id: novoId('cm'), nome: 'Fatura do cartão', dia: 27, fatura: true });
  estado = s;
  salvar();
}
