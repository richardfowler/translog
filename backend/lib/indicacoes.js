// backend/lib/indicacoes.js — o indique-e-ganhe, num lugar só
//
// A regra combinada: o motorista indica outro, e a indicação só vira dinheiro
// quando o indicado (1) tem o cadastro aprovado E (2) já rodou de verdade —
// o primeiro fechamento dele foi pago. Sem a segunda condição pagaríamos
// indicação de gente que se cadastrou e nunca apareceu.
//
// Os dois gatilhos moram aqui porque acontecem longe daqui: a aprovação está
// em motoristas.js, o pagamento do fechamento está em fechamentos.js. Se cada
// um implementasse a sua versão da regra, uma hora as duas discordariam.

const { one, all, run } = require('../db/index');
const notif = require('./notificacoes');

const VALOR_PADRAO = 300;

// Códigos legíveis em voz alta: sem 0/O, 1/I/L — é código que vai por
// WhatsApp e às vezes é ditado no telefone.
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function sufixoAleatorio(n = 4) {
  const bytes = require('crypto').randomBytes(n);
  let s = '';
  for (let i = 0; i < n; i++) s += ALFABETO[bytes[i] % ALFABETO.length];
  return s;
}

// Gera (e grava) o código de um motorista que ainda não tem. Idempotente:
// quem já tem código continua com o mesmo — o dele já está circulando.
async function codigoDe(idMotorista) {
  const m = await one('SELECT id, nome, codigo_indicacao FROM motoristas WHERE id = $1', [idMotorista]);
  if (!m) return null;
  if (m.codigo_indicacao) return m.codigo_indicacao;

  const base = String(m.nome || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, 'X');
  for (let i = 0; i < 12; i++) {
    const codigo = base + sufixoAleatorio();
    // O RETURNING é o que diz se pegou: sem ele não dá para saber se o código
    // já era de outro motorista e o UPDATE não fez nada.
    const gravou = await one(
      `UPDATE motoristas SET codigo_indicacao = $1
        WHERE id = $2 AND NOT EXISTS (SELECT 1 FROM motoristas x WHERE x.codigo_indicacao = $1)
       RETURNING codigo_indicacao`,
      [codigo, idMotorista]
    );
    if (gravou) return gravou.codigo_indicacao;
  }
  return null;
}

async function valorPadrao() {
  const c = await one(`SELECT valor FROM config WHERE chave = 'indicacao_valor'`);
  const n = Number(c?.valor);
  return isFinite(n) && n >= 0 ? n : VALOR_PADRAO;
}

// Quem é o dono deste código. Devolve null para código inexistente, para
// motorista inativo, e — de propósito — sem dizer qual dos dois: quem digita
// um código errado não precisa descobrir quais existem.
async function indicadorDoCodigo(codigo) {
  const limpo = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
  if (limpo.length < 5) return null;
  return one(
    `SELECT id, nome, status FROM motoristas
      WHERE codigo_indicacao = $1 AND status <> 'inativo'`,
    [limpo]
  );
}

// Registra a indicação no momento em que o indicado se cadastra. Nunca lança:
// um erro aqui não pode impedir alguém de entrar no sistema.
async function registrarCadastro({ idIndicado, codigo, origem = 'link' }) {
  try {
    if (!codigo) return null;
    const indicador = await indicadorDoCodigo(codigo);
    if (!indicador) return null;
    if (indicador.id === idIndicado) return null;          // indicar a si mesmo

    const jaTem = await one('SELECT id FROM indicacoes WHERE id_indicado = $1', [idIndicado]);
    if (jaTem) return null;                                 // uma indicação por indicado

    const indicado = await one('SELECT nome FROM motoristas WHERE id = $1', [idIndicado]);
    const registro = await one(
      `INSERT INTO indicacoes (id_indicador, id_indicado, nome_indicado, codigo_usado, valor, origem)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [indicador.id, idIndicado, indicado?.nome || null,
       String(codigo).toUpperCase().replace(/[^A-Z0-9]/g, ''), await valorPadrao(), origem]
    );
    await run('UPDATE motoristas SET indicado_por = $1 WHERE id = $2', [indicador.id, idIndicado]);

    await notif.avisarMotorista(indicador.id, 'indicacao_cadastrada',
      'Sua indicação se cadastrou!',
      `${indicado?.nome || 'Alguém'} entrou usando o seu código. Assim que o cadastro for aprovado e o primeiro fechamento dele for pago, a sua indicação é liberada.`,
      'indicacoes');
    return registro;
  } catch (e) {
    console.error('indicacoes.registrarCadastro:', e.message);
    return null;
  }
}

// Gatilho 1: o cadastro do indicado foi aprovado.
async function aoAprovarMotorista(idIndicado) {
  try {
    const ind = await one(
      `SELECT * FROM indicacoes WHERE id_indicado = $1 AND status = 'cadastrado'`,
      [idIndicado]
    );
    if (!ind) return null;
    await run(
      `UPDATE indicacoes SET status='aprovado', aprovado_em=NOW(), atualizado_em=NOW() WHERE id=$1`,
      [ind.id]
    );
    const indicado = await one('SELECT nome FROM motoristas WHERE id = $1', [idIndicado]);
    await notif.avisarMotorista(ind.id_indicador, 'indicacao_aprovada',
      'Indicação aprovada',
      `O cadastro de ${indicado?.nome || 'quem você indicou'} foi aprovado. Falta só o primeiro fechamento dele ser pago.`,
      'indicacoes');
    return ind.id;
  } catch (e) {
    console.error('indicacoes.aoAprovarMotorista:', e.message);
    return null;
  }
}

// Gatilho 2: o primeiro fechamento do indicado foi pago — a indicação passa a
// ser devida. Só libera quem já está aprovado: quem foi pago sem aprovação
// cadastral é um caso torto, e o escritório resolve na mão.
async function aoPagarFechamento(idFechamento) {
  try {
    const fech = await one('SELECT id, id_motorista FROM fechamentos WHERE id = $1', [idFechamento]);
    if (!fech) return null;
    const ind = await one(
      `SELECT * FROM indicacoes WHERE id_indicado = $1 AND status = 'aprovado'`,
      [fech.id_motorista]
    );
    if (!ind) return null;

    await run(
      `UPDATE indicacoes SET status='liberado', liberado_em=NOW(), id_fechamento=$2, atualizado_em=NOW()
        WHERE id=$1`,
      [ind.id, fech.id]
    );

    const indicado = await one('SELECT nome FROM motoristas WHERE id = $1', [fech.id_motorista]);
    await notif.avisarMotorista(ind.id_indicador, 'indicacao_liberada',
      'Sua indicação foi liberada 🎉',
      `${indicado?.nome || 'Sua indicação'} recebeu o primeiro fechamento. A sua bonificação está liberada para pagamento.`,
      'indicacoes');

    // O financeiro precisa saber que entrou uma conta a pagar.
    const equipe = await all(
      `SELECT id FROM usuarios WHERE ativo = true AND perfil = ANY($1::text[])`,
      [['admin', 'colaborador']]
    );
    const indicador = await one('SELECT nome FROM motoristas WHERE id = $1', [ind.id_indicador]);
    for (const u of equipe) {
      await notif.avisar({
        dono_id: u.id, dono_tipo: 'usuario', tipo: 'indicacao_liberada',
        titulo: 'Indicação liberada para pagamento',
        mensagem: `${indicador?.nome || 'Um motorista'} indicou ${indicado?.nome || 'um motorista'} — bonificação liberada.`,
        secao: 'indicacoes',
      });
    }
    return ind.id;
  } catch (e) {
    console.error('indicacoes.aoPagarFechamento:', e.message);
    return null;
  }
}

// O que o motorista vê: o código dele, quem ele trouxe e quanto já rendeu.
async function resumoDoMotorista(idMotorista) {
  const codigo = await codigoDe(idMotorista);
  const linhas = await all(
    `SELECT i.id, i.nome_indicado, i.status, i.valor::float, i.motivo,
            i.criado_em::text, i.aprovado_em::text, i.liberado_em::text, i.pago_em::text,
            m.nome AS indicado_nome, m.status AS indicado_status
       FROM indicacoes i
       LEFT JOIN motoristas m ON m.id = i.id_indicado
      WHERE i.id_indicador = $1
      ORDER BY i.criado_em DESC`,
    [idMotorista]
  );
  const soma = st => linhas.filter(l => st.includes(l.status))
                           .reduce((s, l) => s + (Number(l.valor) || 0), 0);
  return {
    codigo,
    valor_atual: await valorPadrao(),
    indicacoes: linhas,
    total: linhas.length,
    a_receber: soma(['liberado']),
    recebido:  soma(['pago']),
    em_andamento: linhas.filter(l => ['cadastrado', 'aprovado'].includes(l.status)).length,
  };
}

module.exports = {
  codigoDe, valorPadrao, indicadorDoCodigo, registrarCadastro,
  aoAprovarMotorista, aoPagarFechamento, resumoDoMotorista, VALOR_PADRAO,
};
