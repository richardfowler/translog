// backend/lib/frete.js — o cálculo do frete do First, num lugar só
//
// No Last o motorista tem ganho fixo mensal e diária por perfil de veículo.
// No First é outra conta: o frete sai de uma TABELA POR FAIXA DE KM.
//
// A regra, como a operação descreve:
//   1) mede-se a distância do 1º cliente até o CD;
//   2) o KM que conta é ida + volta — 100 km de ida viram 200 km rodados;
//   3) acha-se a faixa desse total e cruza com o perfil do veículo.
//
// Minas Gerais tem tabela própria; todo o resto usa a tabela geral. Quem
// decide é o UF do hub do motorista, não o estado onde a rota passou.

const { one, all } = require('../db/index');

const TABELAS = ['geral', 'mg'];

// Perfis aceitos por tabela. Minas não tem Fiorino e tem Carreta; as demais
// regiões, o contrário. Pedir um perfil que não existe na tabela é erro de
// preenchimento, não motivo para devolver zero calado.
const PERFIS = {
  geral: ['Fiorino', 'Van', 'HR', 'VUC', '3/4 - Médio', 'Toco', 'Truck'],
  mg:    ['Van', 'HR', 'VUC', '3/4 - Médio', 'Toco', 'Truck', 'Carreta'],
};

const KM_MAXIMO = 1500;   // o teto das duas tabelas

function tabelaDoUf(uf) {
  return String(uf || '').toUpperCase() === 'MG' ? 'mg' : 'geral';
}

// "0201-0300" — o mesmo formato impresso na planilha, para o financeiro
// conseguir conferir linha a linha.
function rotuloFaixa(kmMin, kmMax) {
  const p = n => String(n).padStart(4, '0');
  return `${p(kmMin)}-${p(kmMax)}`;
}

function dobrarIda(kmIda) {
  const n = Number(kmIda);
  if (!isFinite(n) || n <= 0) return null;
  return Math.round(n * 2 * 100) / 100;
}

/**
 * Os perfis da tabela, NA ORDEM DA PLANILHA.
 *
 * Antes era `ORDER BY perfil`, que é alfabético: a ordem crescente de porte
 * virava ordem de dicionário e a tabela saía "3/4 - Médio, Fiorino, HR, Toco,
 * Truck, Van, VUC" em vez de "Fiorino, Van, HR, VUC, 3/4 - Médio, Toco,
 * Truck". Pior, o fallback logo abaixo devolvia a ordem CERTA — então tabela
 * vazia e tabela carregada apareciam em ordens diferentes.
 *
 * `PERFIS` já é a ordem oficial. Perfil que exista no banco e não esteja nela
 * vai para o fim, em ordem alfabética: nada some da tela por não ter sido
 * previsto aqui.
 */
async function perfisDisponiveis(tabela) {
  const linhas = await all(
    'SELECT DISTINCT perfil FROM frete_first WHERE tabela = $1',
    [tabela]
  );
  const referencia = PERFIS[tabela] || [];
  // Se o banco ainda não tem a tabela carregada, cai na lista de referência.
  if (!linhas.length) return referencia;

  const doBanco = linhas.map(l => l.perfil);
  return [
    ...referencia.filter(p => doBanco.includes(p)),
    ...doBanco.filter(p => !referencia.includes(p)).sort(),
  ];
}

async function tabelaCompleta(tabela) {
  return all(
    `SELECT km_min, km_max, perfil, valor::float
       FROM frete_first WHERE tabela = $1
      ORDER BY km_min, perfil`,
    [tabela]
  );
}

// Devolve { ok, valor, faixa, km_total, ... } ou { ok:false, erro } — nunca
// um valor "chutado". Frete errado vira pagamento errado.
async function calcular({ km_ida, km_total, perfil, uf }) {
  const tabela = tabelaDoUf(uf);

  const total = km_total != null ? Number(km_total) : dobrarIda(km_ida);
  if (total == null || !isFinite(total) || total <= 0) {
    return { ok: false, erro: 'Informe quantos KM tem do 1º cliente até o CD.' };
  }
  if (total > KM_MAXIMO) {
    return {
      ok: false,
      erro: `A tabela vai até ${KM_MAXIMO} km rodados (ida + volta). Esta rota deu ${total} km — fale com a operação para tratar como exceção.`,
    };
  }

  const nomePerfil = String(perfil || '').trim();
  if (!nomePerfil) return { ok: false, erro: 'Informe o perfil do veículo.' };

  const linha = await one(
    `SELECT km_min, km_max, valor::float AS valor
       FROM frete_first
      WHERE tabela = $1 AND perfil = $2 AND $3 BETWEEN km_min AND km_max
      LIMIT 1`,
    [tabela, nomePerfil, Math.ceil(total)]
  );

  if (!linha) {
    const disponiveis = await perfisDisponiveis(tabela);
    if (!disponiveis.includes(nomePerfil)) {
      return {
        ok: false,
        erro: `O perfil "${nomePerfil}" não existe na tabela ${tabela === 'mg' ? 'de Minas Gerais' : 'das demais regiões'}. Disponíveis: ${disponiveis.join(', ')}.`,
      };
    }
    return { ok: false, erro: `Não achei a faixa de ${total} km na tabela.` };
  }

  return {
    ok: true,
    valor: linha.valor,
    km_ida: km_ida != null ? Number(km_ida) : null,
    km_total: total,
    faixa_km: rotuloFaixa(linha.km_min, linha.km_max),
    perfil: nomePerfil,
    tabela,
  };
}

// O cadastro do veículo usa categorias largas ('van', 'utilitario',
// 'caminhao'…) e a tabela de frete usa os perfis da operação. Dá para
// adiantar o palpite e deixar a calculadora já aberta no perfil certo — mas
// só como sugestão: quem confirma é o motorista, porque 'caminhao' tanto
// pode ser um 3/4 quanto um Truck.
const PALPITE_PERFIL = {
  van:         ['Van'],
  utilitario:  ['Fiorino', 'Van'],
  caminhao:    ['VUC', '3/4 - Médio', 'Toco'],
  bitruck:     ['Truck'],
  carreta:     ['Carreta', 'Truck'],
};

function perfilDoVeiculo(tipoVeiculo, disponiveis) {
  const lista = disponiveis && disponiveis.length ? disponiveis : [];
  const palpites = PALPITE_PERFIL[String(tipoVeiculo || '').toLowerCase()] || [];
  return palpites.find(p => lista.includes(p)) || null;
}

module.exports = {
  calcular, tabelaDoUf, rotuloFaixa, dobrarIda, perfilDoVeiculo,
  perfisDisponiveis, tabelaCompleta, TABELAS, PERFIS, KM_MAXIMO,
};
