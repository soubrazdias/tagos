# TAGOS

**Cada real precisa ter um nome.**

TAGOS é um app web para celular (PWA) que leva para o dia a dia o método do livro
*Mude Seu Bolso, Mude Sua Vida*, de Braz Dias (Investindo Fácil): Check Up Financeiro,
etiquetas por tipo de despesa, Envelopes Digitais e a Rota do Investidor.

Os dados ficam **só no aparelho** (armazenamento local do navegador). Nada é enviado
para a internet. Use o backup em arquivo (Ajustes › Baixar backup) para guardar uma cópia.

**Proteção (opcional, em Ajustes):** um PIN de 6 dígitos cifra os dados no aparelho
(PBKDF2-SHA256 com 310 mil iterações + AES-GCM 256). O PIN não é guardado. Com o PIN ligado,
dá para abrir com Face ID ou digital (WebAuthn com o autenticador do aparelho); nesse caso uma
cópia não exportável da chave fica no IndexedDB do site e só é usada depois da biometria.
O app bloqueia depois de 1 minuto fora dele. O arquivo de backup não é cifrado: guarde-o em
lugar seguro. Quem esquece o PIN só recupera os dados pelo backup.

## Modos Basic e Pro

- **Basic (padrão):** separa o **planejado** do **realizado**. O Check Up monta o plano direto (sem etapa extra).
  - Planejado (aba Etiquetas): Entradas recorrentes (salário, pró-labore, aluguéis) e Saídas por tipo, com provisões.
  - Realizado (botão +, sempre com confirmação): **Recebi** (valor cadastrado sugerido; sobe o saldo do Recebimento),
    **Repartir** (sugestão editável do Recebimento para Aportes, Pagamentos e Conta Corrente), **Paguei** (desce o saldo
    do envelope e sugere marcar a conta em Contas do mês), **Investi / Guardei** (tira da conta de Aportes; sonhos e metas
    continuam contando como guardados), **Provisionar** (separa dinheiro de um envelope numa provisão)
    e **Corrigir saldo** da Conta Corrente pelo banco.
  - Provisões de sonhos e investimentos ficam em Aportes; as demais (IPVA, IPTU, imprevistos, inclusive de Escolhas) em Pagamentos.
  - **Livre para gastar** = saldo da Conta Corrente. Gastos do dia a dia não precisam ser anotados; o envelope mostra,
    como referência, quanto há para cada Escolha e quanto está livre; o usuário pode ajustar esses valores.
  - **Histórico:** lista recebimentos, repartições, pagamentos, aplicações e provisões, cada um com Cancelar
    (cancelar uma repartição desfaz as transferências e a distribuição nas etiquetas).
  - Marcar ou desmarcar uma conta em Contas do mês não mexe em saldo.
- **Pro:** o app completo (orçamento mês a mês, lançamentos, conferência com o banco, Recalibragem).
  Na versão beta, ligar o Pro pede a senha de usuário avançado (Ajustes › Modo do app).

Regras do Repartir: a sugestão completa o plano do mês na ordem Aportes → Pagamentos → Conta Corrente.
Se houver mais que o plano, a sugestão reparte só o plano e o excedente fica no Recebimento (o usuário pode mudar os valores); se houver menos, falta primeiro na Conta Corrente, depois em Pagamentos.
As provisões crescem com o que foi efetivamente repartido.

## O método no app

| Conceito | No TAGOS |
| --- | --- |
| Entradas = Receitas | Caem no envelope Recebimento como **dinheiro sem nome** |
| Saídas = Despesas + Aportes | Toda saída tem etiqueta |
| Despesas = Gastos + Dívidas | Etiquetas de Fundamentais, Acordos, Consumo, Escolhas e Dívidas |
| Fundamentais, Acordos, Consumo, Escolhas | Tipo de cada etiqueta (fixa/variável × obrigatória/opcional) |
| Rotineiras e Provisionadas | Ritmo de cada etiqueta. Provisionadas = Programadas (data e valor conhecidos, com meta e mês) + Eventuais (imprevisíveis, mas inevitáveis, com valor mensal e saldo-alvo opcional) |
| Capacidade Financeira = Receitas − Despesas | Calculada no Check Up e no mês |
| Aportes | Etiquetas de sonhos, metas e investimentos, etiquetadas primeiro |
| Reservas | Reserva de segurança + provisões + investimentos, no Check Up |
| Pague-se em Primeiro Lugar | "Etiquetar" preenche na ordem Aportes → Fundamentais → Acordos → Consumo → Dívidas → Escolhas |
| Envelopes Digitais | Recebimento, Aportes, Pagamentos e Conta Corrente, com plano de transferências e conferência com o banco |
| Recalibragem | Reestruturar Fundamentais, Renegociar Acordos, Reduzir Consumo, Remover Escolhas |
| VONCAP | Filtro mostrado ao lançar uma Escolha |
| Cartão de crédito | Não é despesa, é meio de pagamento: a despesa vai para a etiqueta e o valor fica em Pagamentos para a fatura |
| Contas do mês | Checklist sem valores (paguei / não paguei), com modelo de contas, mês atual + 2 seguintes abertos, botão para criar os próximos meses, histórico e importação da lista do app Notas |
| Rota do Investidor | Sobrevivência, Segurança, Liberdade e Abundância, com Capital de Liberdade a 4%, 5% ou 6% ao ano |

Provisões (IPVA, IPTU, Natal, manutenção, possível desemprego) moram no envelope Pagamentos,
numa caixinha própria se quiser, porque são despesas com destino certo. Elas não contam no
patrimônio, na meta da Reserva de Segurança nem na Rota do Investidor.

## Como rodar

Não há etapa de build: são arquivos estáticos (HTML, CSS e JavaScript em módulos).

```bash
python3 -m http.server 8080   # depois abra http://localhost:8080
npm test                      # testes dos cálculos (Node 20+)
```

## Publicar no GitHub Pages

Settings › Pages › Build and deployment › Source: **Deploy from a branch**, branch `main`, pasta `/ (root)`.
O endereço fica `https://<usuario>.github.io/tagos/`. No celular, abra o endereço e use
"Adicionar à tela de início" para instalar.

A cada publicação, aumente `VERSAO` em `sw.js` (e `TAGOS_VERSAO` em `index.html`) para os
celulares baixarem a versão nova.

## Estrutura

- `index.html`, `css/app.css`: página e estilos
- `js/calc.js`: regras do método (funções puras, testadas em `tests/`)
- `js/store.js`: dados locais, backup e dados de exemplo
- `js/cofre.js`: PIN, cifra e biometria
- `js/app.js`: telas, navegação e ações
- `sw.js`, `manifest.webmanifest`, `icons/`: instalação e uso offline

## Aviso

Ferramenta de educação financeira. Não é recomendação de investimento. O Capital de Liberdade
é uma estimativa simplificada, em valores de hoje, que não considera impostos, custos nem
variações do mercado. Investimentos envolvem riscos e podem resultar em perdas.

© Braz Dias · Investindo Fácil. Todos os direitos reservados.
