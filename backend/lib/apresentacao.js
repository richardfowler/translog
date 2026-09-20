// backend/lib/apresentacao.js — o que sai da API sobre dados sensíveis
//
// Um único lugar decide isso. Espalhar a regra por cada rota é como o vazamento
// começa: basta uma consulta nova esquecer de mascarar.

const seg = require('./seguranca');
const { podeVerCompleto } = require('./acesso');
const arquivos = require('./arquivos');

/**
 * As colunas do motorista que guardam arquivo. Quando o arquivo está fora do
 * banco, o que existe na coluna é uma referência (`r2://…`) e não a imagem: é
 * aqui, no mesmo lugar que já decide o que sai da API, que ela vira o endereço
 * que a tela consegue abrir.
 */
const COLUNAS_DE_ARQUIVO = ['cartao_foto_frente', 'foto_treinamento_logistic'];

// CPF, telefone e CNH voltam inteiros só para admin e para o próprio dono.
// Para todo o resto vão mascarados. `_completo` avisa o frontend do que recebeu.
function prepararMotorista(m, user) {
  if (!m) return m;
  const out = { ...m };

  const cpf      = seg.decifrar(out.cpf_enc)        || out.cpf        || null;
  const telefone = seg.decifrar(out.telefone_enc)   || out.telefone   || null;
  const cnh      = seg.decifrar(out.numero_cnh_enc) || out.numero_cnh || null;

  // Nada de coluna interna atravessando para o navegador.
  for (const k of ['cpf_enc','telefone_enc','numero_cnh_enc','cpf_hash','telefone_hash',
                   'senha_hash','totp_segredo','token_versao','tentativas_falhas']) delete out[k];

  const completo = podeVerCompleto(user, m.id);
  out.cpf      = completo ? cpf      : seg.mascararCpf(cpf);
  out.telefone = completo ? telefone : seg.mascararTelefone(telefone);
  if ('numero_cnh' in m || cnh) out.numero_cnh = completo ? cnh : seg.mascararCnh(cnh);
  out.cpf_ult4  = cpf ? String(cpf).slice(-4) : null;   // confere identidade sem expor o número
  out._completo = completo;
  return arquivos.camposParaCliente(out, COLUNAS_DE_ARQUIVO, user);
}

// Colunas sensíveis a pedir no SELECT. Listagens nunca usam `m.*` — é assim que
// hash de senha e segredo de 2FA acabam indo parar no JSON.
const COLUNAS_SENSIVEIS = 'm.cpf, m.cpf_enc, m.telefone, m.telefone_enc';

module.exports = { prepararMotorista, COLUNAS_SENSIVEIS };
