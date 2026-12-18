import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/calc.js';

const base = () => ({ etiquetas: [], orcamento: {}, lancamentos: [], checkups: [], config: { taxa: 4 } });

test('paraCentavos entende formatos brasileiros', () => {
  assert.equal(C.paraCentavos('1.234,56'), 123456);
  assert.equal(C.paraCentavos('R$ 86,40'), 8640);
  assert.equal(C.paraCentavos('1234.5'), 123450);
  assert.equal(C.paraCentavos('12.000'), 1200000);
  assert.equal(C.paraCentavos(''), 0);
  assert.equal(C.paraCentavos('-32'), -3200);
});

test('somaMes e mesesEntre', () => {
  assert.equal(C.somaMes('2026-12', 1), '2027-01');
  assert.equal(C.somaMes('2027-01', -1), '2026-12');
  assert.equal(C.mesesEntre('2026-12', '2027-07'), 7);
});

test('sem nome, disponível e envelopes', () => {
  const s = base();
  s.etiquetas = [
    { id: 'm', nome: 'Mercado', tipo: 'consumo', ritmo: 'rotineira', valor: 100000 },
    { id: 'r', nome: 'Restaurantes', tipo: 'escolha', ritmo: 'rotineira', valor: 50000 },
    { id: 'p', nome: 'Portfólio', tipo: 'aporte', ritmo: 'rotineira', valor: 30000 }
  ];
  s.lancamentos.push({ id: '1', tipo: 'entrada', data: '2026-12-05', valor: 200000, envelope: 'recebimento' });
  assert.equal(C.semNome(s), 200000);
  s.orcamento['2026-12'] = { m: 100000, r: 50000, p: 30000 };
  assert.equal(C.semNome(s), 20000);
  s.lancamentos.push({ id: '2', tipo: 'saida', data: '2026-12-06', valor: 12000, etiquetaId: 'r', meio: 'debito' });
  assert.equal(C.disponivel(s, 'r', '2026-12'), 38000);
  // disponível acumula para o mês seguinte
  assert.equal(C.disponivel(s, 'r', '2027-01'), 38000);
  const saldo = C.saldosEnvelopes(s);
  assert.equal(saldo.recebimento, 200000);
  assert.equal(saldo.corrente, -12000);
  const { plano, descoberto } = C.planoDistribuicao(s, '2026-12');
  assert.equal(descoberto, 0);
  const para = Object.fromEntries(plano.map((p) => [p.para, p.valor]));
  assert.equal(para.aportes, 30000);
  assert.equal(para.pagamentos, 100000);
  assert.equal(para.corrente, 50000); // 38.000 disponível + 12.000 já gastos no débito
  assert.ok(plano.every((p) => p.de === 'recebimento'));
  assert.equal(plano[0].para, 'aportes'); // pague-se primeiro
});

test('cartão de crédito: despesa na etiqueta, dinheiro fica para a fatura', () => {
  const s = base();
  s.etiquetas = [{ id: 'r', nome: 'Rest', tipo: 'escolha', ritmo: 'rotineira', valor: 50000 }];
  s.lancamentos.push({ id: '1', tipo: 'entrada', data: '2026-12-01', valor: 50000, envelope: 'corrente' });
  s.orcamento['2026-12'] = { r: 50000 };
  s.lancamentos.push({ id: '2', tipo: 'saida', data: '2026-12-02', valor: 10000, etiquetaId: 'r', meio: 'credito' });
  assert.equal(C.disponivel(s, 'r', '2026-12'), 40000);
  assert.equal(C.faturaAberta(s), 10000);
  assert.equal(C.saldosEnvelopes(s).corrente, 50000);
  const { plano } = C.planoDistribuicao(s, '2026-12');
  assert.deepEqual(plano, [{ de: 'corrente', para: 'pagamentos', valor: 10000 }]);
  s.lancamentos.push({ id: '3', tipo: 'transferencia', data: '2026-12-02', valor: 10000, de: 'corrente', para: 'pagamentos' });
  s.lancamentos.push({ id: '4', tipo: 'fatura', data: '2026-12-10', valor: 10000, envelope: 'pagamentos' });
  assert.equal(C.faturaAberta(s), 0);
  assert.equal(C.saldosEnvelopes(s).pagamentos, 0);
});

test('programada: divide o que falta pelos meses até a data', () => {
  const s = base();
  const iptu = { id: 'i', nome: 'IPTU', tipo: 'fundamental', ritmo: 'programada', valor: 0, meta: { valor: 120000, mes: '2027-03', anual: true } };
  s.etiquetas = [iptu];
  // dez, jan, fev, mar = 4 meses
  assert.equal(C.sugestaoMensal(s, iptu, '2026-12'), 30000);
  s.orcamento['2026-12'] = { i: 30000 };
  assert.equal(C.sugestaoMensal(s, iptu, '2026-12'), 0);
  assert.equal(C.sugestaoMensal(s, iptu, '2027-01'), 30000);
  // anual: depois de março, volta a contar para o próximo ano
  assert.equal(C.vencimentoEfetivo(iptu.meta, '2027-04'), '2028-03');
  assert.equal(C.equivalenteMensal(iptu), 10000);
});

test('etiquetagem automática respeita pague-se primeiro', () => {
  const s = base();
  s.etiquetas = [
    { id: 'e', nome: 'Lazer', tipo: 'escolha', ritmo: 'rotineira', valor: 50000 },
    { id: 'f', nome: 'Aluguel', tipo: 'fundamental', ritmo: 'rotineira', valor: 100000 },
    { id: 'a', nome: 'Invest', tipo: 'aporte', ritmo: 'rotineira', valor: 40000 }
  ];
  s.lancamentos.push({ id: '1', tipo: 'entrada', data: '2026-12-05', valor: 160000 });
  const { proposta, sobra } = C.propostaEtiquetagem(s, '2026-12');
  assert.deepEqual(proposta.map((p) => [p.id, p.valor]), [['a', 40000], ['f', 100000], ['e', 20000]]);
  assert.equal(proposta[2].completo, false);
  assert.equal(sobra, 0);
});

test('Check Up e Rota do Investidor', () => {
  const ck = { entradas: 1200000, despesasPorTipo: { fundamental: 420000, acordo: 90000, consumo: 170000, escolha: 140000, divida: 80000 }, mesesMeta: 6, totalInvestido: 8500000, rendasVitalicias: 0, taxa: 4 };
  const an = C.analisarCheckUp(ck);
  assert.equal(an.despesas, 900000);
  assert.equal(an.capacidade, 300000);
  assert.equal(Math.round(an.capacidadePct * 100), 25);
  assert.equal(an.etapa, 'seguranca');
  assert.equal(an.capitalLiberdade, 270000000); // 9.000 × 12 / 4%
  assert.equal(C.analisarCheckUp({ ...ck, totalInvestido: 100000 }).etapa, 'sobrevivencia');
  // meta de 12 meses: 85 mil não cobre 12 × 9 mil = 108 mil
  assert.equal(C.analisarCheckUp({ ...ck, mesesMeta: 12 }).etapa, 'sobrevivencia');
  assert.equal(C.analisarCheckUp({ ...ck, mesesMeta: 12 }).metaReserva, 10800000);
  // Check Up antigo continua válido
  assert.equal(C.totalInvestido({ reservaSeguranca: 100, provisoes: 50, investimentos: 25 }), 175);
  // dívida cara gera alerta, mas não trava a Rota
  assert.equal(C.analisarCheckUp({ ...ck, dividasAtrasadas: true }).etapa, 'seguranca');
  assert.equal(C.analisarCheckUp({ ...ck, totalInvestido: 300000000 }).etapa, 'liberdade');
  assert.equal(C.capitalLiberdade(900000, 300000, 6), 120000000); // (9.000 − 3.000) × 12 / 6%
});

test('provisão atrasada não deixa as Escolhas sem dinheiro', () => {
  const s = base();
  s.etiquetas = [
    { id: 'i', nome: 'IPVA', tipo: 'fundamental', ritmo: 'programada', valor: 0, meta: { valor: 240000, mes: '2027-01', anual: true } },
    { id: 'e', nome: 'Lazer', tipo: 'escolha', ritmo: 'rotineira', valor: 50000 }
  ];
  s.lancamentos.push({ id: '1', tipo: 'entrada', data: '2026-12-05', valor: 70000 });
  const { proposta } = C.propostaEtiquetagem(s, '2026-12');
  const v = Object.fromEntries(proposta.map((p) => [p.id, p.valor]));
  assert.equal(v.i, 20000); // 1ª passada: 2.400 / 12; 2ª passada: sobra 0
  assert.equal(v.e, 50000);
});

test('eventual com saldo-alvo para de sugerir quando o fundo enche', () => {
  const s = base();
  const carro = { id: 'c', nome: 'Manutenção do carro', tipo: 'consumo', ritmo: 'eventual', valor: 15000, meta: { valor: 40000 } };
  s.etiquetas = [carro];
  assert.equal(C.sugestaoMensal(s, carro, '2026-12'), 15000);
  s.orcamento['2026-10'] = { c: 15000 };
  s.orcamento['2026-11'] = { c: 15000 };
  assert.equal(C.sugestaoMensal(s, carro, '2026-12'), 10000); // falta 10 mil para o alvo
  assert.ok(C.provisionada(carro));
  assert.ok(!C.provisionada({ ritmo: 'rotineira' }));
});

test('contas: gera 3 meses, cria o próximo e preserva o histórico', () => {
  let n = 0; const id = () => 'i' + (++n);
  const contas = { modelo: [{ id: 'm1', nome: 'Aluguel', dia: 5 }, { id: 'm2', nome: 'Luz', dia: 15 }], meses: {} };
  assert.equal(C.garantirMeses(contas, '2027-01', id), true);
  assert.deepEqual(Object.keys(contas.meses).sort(), ['2027-01', '2027-02', '2027-03']);
  contas.meses['2027-01'][0].pago = true;
  assert.equal(C.garantirMeses(contas, '2027-01', id), false);
  assert.equal(contas.meses['2027-01'][0].pago, true);
  assert.equal(C.criarProximoMes(contas, '2027-01', id), '2027-04');
  // mudar o modelo a partir de fevereiro não mexe em janeiro
  contas.modelo[1].dia = 20;
  C.propagarModelo(contas, contas.modelo[1], '2027-02', id);
  assert.equal(contas.meses['2027-01'][1].dia, 15);
  assert.equal(contas.meses['2027-03'][1].dia, 20);
  C.removerDoModelo(contas, 'm1', '2027-02');
  assert.equal(contas.meses['2027-01'].length, 2);
  assert.equal(contas.meses['2027-02'].length, 1);
});

test('contas: lê a lista colada da Nota', () => {
  const l = C.lerListaContas('*** DIA 01 - ARCOS DO PORTO\nDIA 05 - ALUGUEL\n\nDIA 25 - TIM\nGás - dia 10\nqualquer coisa');
  assert.deepEqual(l, [{ nome: 'Arcos do Porto', dia: 1 }, { nome: 'Aluguel', dia: 5 }, { nome: 'TIM', dia: 25 }, { nome: 'Gás', dia: 10 }]);
});

test('contas: situação (vencida, hoje, próxima, paga)', () => {
  const s = C.situacaoContas([
    { nome: 'A', dia: 3, pago: false }, { nome: 'B', dia: 10, pago: false }, { nome: 'C', dia: 12, pago: false },
    { nome: 'D', dia: 20, pago: false }, { nome: 'E', dia: 5, pago: true }, { nome: 'F', dia: 31, pago: false }
  ], '2027-02', '2027-02-10');
  assert.deepEqual(s.map((x) => [x.nome, x.sit]), [['A', 'vencida'], ['E', 'paga'], ['B', 'hoje'], ['C', 'aberta'], ['D', 'aberta'], ['F', 'aberta']]);
  assert.equal(s[5].diaEf, 28);
});

test('Basic: plano mensal, sugestão de Repartir e alocação', () => {
  const s = base();
  s.config.rendaMensal = 1000000; // 10.000
  s.etiquetas = [
    { id: 'inv', nome: 'Investimentos', tipo: 'aporte', ritmo: 'rotineira', valor: 200000 },
    { id: 'alu', nome: 'Aluguel', tipo: 'fundamental', ritmo: 'rotineira', valor: 300000 },
    { id: 'ipva', nome: 'IPVA', tipo: 'fundamental', ritmo: 'programada', valor: 0, meta: { valor: 120000, mes: '2027-03', anual: true } },
    { id: 'laz', nome: 'Lazer', tipo: 'escolha', ritmo: 'rotineira', valor: 50000 }
  ];
  const p = C.planoMensal(s, '2026-12');
  assert.equal(p.aportes, 200000);
  assert.equal(p.pagamentos, 330000); // 3.000 + IPVA 1.200 em 4 meses (dez a mar)
  assert.equal(p.corrente, 470000);   // 10.000 − 2.000 − 3.300
  // salário exato
  assert.deepEqual(C.sugestaoRepartir(s, '2026-12', 1000000), { aportes: 200000, pagamentos: 330000, corrente: 470000 });
  // veio a mais: sugere só o plano; o excedente fica no Recebimento
  assert.deepEqual(C.sugestaoRepartir(s, '2026-12', 1100000), { aportes: 200000, pagamentos: 330000, corrente: 470000 });
  // veio a menos: sai primeiro da Conta Corrente
  assert.deepEqual(C.sugestaoRepartir(s, '2026-12', 600000), { aportes: 200000, pagamentos: 330000, corrente: 70000 });
  // depois de repartir parte, a sugestão desconta o que já foi
  s.reparticoes = [{ mes: '2026-12', aportes: 200000, pagamentos: 0, corrente: 0 }];
  assert.equal(C.sugestaoRepartir(s, '2026-12', 330000).pagamentos, 330000);
  // Pagamentos: aluguel e a provisão do IPVA (1.200 em 4 meses = 300) crescem com o que foi repartido
  const a = C.alocarRepartir(s, '2026-12', 'pagamentos', 340000);
  assert.equal(a.dado.alu, 300000);
  assert.equal(a.dado.ipva, 30000);
  assert.equal(a.resto, 10000);
});

test('Basic: provisões e panorama', () => {
  const s = base();
  s.etiquetas = [{ id: 'ipva', nome: 'IPVA', tipo: 'fundamental', ritmo: 'programada', valor: 0, meta: { valor: 120000, mes: '2027-03', anual: true } }];
  s.orcamento = { '2026-12': { ipva: 30000 } };
  const pv = C.provisoes(s, '2026-12');
  assert.equal(pv[0].guardado, 30000);
  assert.equal(pv[0].venc, '2027-03');
  const pan = C.panorama(s, '2026-12');
  assert.equal(pan.length, 12);
  assert.equal(pan[3].mes, '2027-03');
  assert.equal(pan[3].itens[0].falta, 90000);
  assert.equal(pan[3].itens[0].porMes, 30000);
});

test('Basic: entradas, livre para gastar e contas a pagar', () => {
  const s = base();
  s.entradas = [{ id: 'sal', nome: 'Salário', valor: 800000 }, { id: 'alu', nome: 'Aluguel recebido', valor: 200000 }];
  assert.equal(C.rendaPlanejada(s), 1000000);
  s.etiquetas = [
    { id: 'luz', nome: 'Luz', tipo: 'consumo', ritmo: 'rotineira', valor: 20000 },
    { id: 'via', nome: 'Viagem', tipo: 'escolha', ritmo: 'programada', valor: 0, meta: { valor: 120000, mes: '2027-06', anual: false } }
  ];
  s.lancamentos = [
    { id: 'a', tipo: 'entrada', data: '2026-12-05', valor: 800000, envelope: 'recebimento', fonteId: 'sal' },
    { id: 'b', tipo: 'transferencia', data: '2026-12-05', valor: 300000, de: 'recebimento', para: 'corrente' },
    { id: 'c', tipo: 'saida', data: '2026-12-10', valor: 15000, etiquetaId: 'luz' }
  ];
  s.orcamento = { '2026-12': { via: 50000, luz: 20000 } };
  assert.equal(C.recebidoNoMes(s, 'sal', '2026-12'), 800000);
  // Provisão de Escolha (Viagem) mora em Pagamentos, não na Conta Corrente
  assert.equal(C.envelopeDaEtiqueta(s.etiquetas[1]), 'pagamentos');
  assert.equal(C.provisionadoNoEnvelope(s, 'corrente', '2026-12'), 0);
  assert.equal(C.provisionadoNoEnvelope(s, 'pagamentos', '2026-12'), 50000);
  assert.equal(C.livreParaGastar(s, '2026-12'), 300000);
  const ap = C.contasAPagar(s, '2026-12');
  assert.equal(ap.length, 1);
  assert.equal(ap[0].falta, 5000);
});

test('Basic: Investi/Guardei tiram do envelope Aportes sem zerar o guardado', () => {
  const s = base();
  s.etiquetas = [
    { id: 'inv', nome: 'Investimentos', tipo: 'aporte', ritmo: 'rotineira', valor: 100000 },
    { id: 'car', nome: 'Carro novo', tipo: 'aporte', ritmo: 'programada', valor: 0, meta: { valor: 600000, mes: '2027-12', anual: false } }
  ];
  assert.equal(C.envelopeDaEtiqueta(s.etiquetas[1]), 'aportes');
  s.lancamentos = [
    { id: 'a', tipo: 'entrada', data: '2026-12-05', valor: 300000, envelope: 'recebimento' },
    { id: 'b', tipo: 'transferencia', data: '2026-12-05', valor: 300000, de: 'recebimento', para: 'aportes' },
    { id: 'c', tipo: 'aplicacao', data: '2026-12-06', valor: 100000, envelope: 'aportes', etiquetaId: 'inv' },
    { id: 'd', tipo: 'aplicacao', data: '2026-12-06', valor: 50000, envelope: 'aportes', etiquetaId: 'car' }
  ];
  s.orcamento = { '2026-12': { inv: 100000, car: 200000 } };
  assert.equal(C.saldosEnvelopes(s).aportes, 150000);
  const x = Object.fromEntries(C.aportesNaConta(s, '2026-12').map((a) => [a.id, a]));
  assert.equal(x.car.guardado, 200000);
  assert.equal(x.car.naConta, 150000);
  assert.equal(x.inv.naConta, 0);
  assert.equal(C.provisionadoNoEnvelope(s, 'aportes', '2026-12'), 150000);
  // pagar o carro com o que já estava guardado fora não mexe no envelope
  s.lancamentos.push({ id: 'e', tipo: 'saida', data: '2026-12-20', valor: 50000, etiquetaId: 'car', envelope: 'fora' });
  assert.equal(C.saldosEnvelopes(s).aportes, 150000);
  assert.equal(C.aplicadoNaEtiqueta(s, 'car'), 0);
});

test('Basic: separação da Conta Corrente por Escolhas e Livre', () => {
  const s = base();
  s.etiquetas = [
    { id: 'res', nome: 'Restaurantes', tipo: 'escolha', ritmo: 'rotineira', valor: 60000 },
    { id: 'laz', nome: 'Lazer', tipo: 'escolha', ritmo: 'rotineira', valor: 40000 },
    { id: 'via', nome: 'Viagem', tipo: 'escolha', ritmo: 'programada', valor: 0, meta: { valor: 120000, mes: '2027-06', anual: false } },
    { id: 'liv', nome: 'Livre para gastar', tipo: 'escolha', ritmo: 'rotineira', valor: 0, sistema: 'livre' }
  ];
  s.orcamento = { '2026-12': { res: 60000, laz: 40000, via: 20000, liv: 150000 } };
  s.lancamentos = [{ id: 't', tipo: 'transferencia', data: '2026-12-05', valor: 250000, de: 'recebimento', para: 'corrente' }];
  const x = C.separacaoCorrente(s, '2026-12');
  assert.deepEqual(x.itens.map((i) => i.id), ['res', 'laz']);
  assert.equal(x.saldo, 250000);
  assert.equal(x.livre, 150000);
  // gastos do dia a dia (correção de saldo) reduzem o Livre
  s.lancamentos.push({ id: 'g', tipo: 'saida', data: '2026-12-10', valor: 30000, etiquetaId: 'liv', envelope: 'corrente' });
  assert.equal(C.separacaoCorrente(s, '2026-12').livre, 120000);
});
