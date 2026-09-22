// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { one, run } = require('../db/index');
const { podeVerCompleto } = require('../lib/acesso');
const dois = require('../lib/doisFatores');
const politica = require('../lib/politica');

// 12 horas: um turno de trabalho. Sair do sistema não invalida o token no
// servidor (não há tabela de sessão), então a validade curta é o que limita
// o estrago de um token copiado. Era 7 dias.
const EXPIRES = process.env.JWT_EXPIRES_IN || '12h';
const ISS = 'translog.nexway';
const AUD = 'translog.app';

// ── O segredo de sessão ───────────────────────────────────
// Em desenvolvimento continua havendo um valor padrão, para ninguém precisar
// configurar nada só para rodar o projeto na própria máquina.
//
// Em PRODUÇÃO o app se recusa a subir sem `JWT_SECRET`. Antes ele apenas
// avisava no console e seguia com o segredo de desenvolvimento — que está
// escrito aqui, em texto, num repositório. Quem lesse este arquivo assinaria
// um token de admin e entraria como qualquer pessoa.
//
// Um aviso no log não protege de nada: ninguém lê log de boot de um serviço
// que subiu com sucesso. Ou a chave está definida, ou não há o que servir.
const PADRAO_DEV = 'dev_secret_troque_em_producao';
const EM_PRODUCAO = process.env.NODE_ENV === 'production';

if (EM_PRODUCAO && !process.env.JWT_SECRET) {
  throw new Error(
    'JWT_SECRET não definida. Em produção o segredo de sessão precisa vir do ' +
    'ambiente — sem ele, qualquer pessoa que leia o código assina um token ' +
    'válido de administrador. Defina JWT_SECRET e suba de novo.'
  );
}

const SECRET = process.env.JWT_SECRET || PADRAO_DEV;

if (!process.env.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET não definida — usando segredo de desenvolvimento. Defina no ambiente antes de publicar.');
}

// ── Emissão ───────────────────────────────────────────────
// Além do id e do perfil, o token carrega:
//   tv  → versão do token do dono. Trocar senha, resetar 2FA ou desativar a
//         conta incrementa esse número no banco e derruba todas as sessões
//         antigas na hora, sem precisar de tabela de sessão.
//   jti → identificador único, útil na auditoria.
function emitirToken(dono, tipo) {
  return jwt.sign(
    {
      id: dono.id,
      nome: dono.nome,
      email: dono.email || null,
      perfil: tipo === 'motorista' ? 'motorista' : dono.perfil,
      tv: dono.token_versao || 1,
      jti: crypto.randomBytes(12).toString('hex'),
    },
    SECRET,
    { expiresIn: EXPIRES, issuer: ISS, audience: AUD }
  );
}

// Token curto e de uso único, emitido depois da senha correta e antes do
// código 2FA. Sozinho não abre nada: só serve para o passo de verificação.
function emitirTokenParcial(dono, tipo) {
  return jwt.sign(
    { id: dono.id, tipo, etapa: '2fa' },
    SECRET,
    { expiresIn: '5m', issuer: ISS, audience: AUD }
  );
}
function lerTokenParcial(token) {
  try {
    const p = jwt.verify(token, SECRET, { issuer: ISS, audience: AUD });
    return p.etapa === '2fa' ? p : null;
  } catch { return null; }
}

// ── Verificação ───────────────────────────────────────────
async function autenticar(req, res, next) {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) {
    return res.status(401).json({ erro: 'Não autenticado.', sessao_invalida: true });
  }
  let payload;
  try {
    payload = jwt.verify(h.slice(7), SECRET, { issuer: ISS, audience: AUD });
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado.', sessao_invalida: true });
  }
  if (payload.etapa === '2fa') {
    return res.status(401).json({ erro: 'Verificação em duas etapas pendente.', sessao_invalida: true });
  }

  // Confere a versão do token contra o banco. É uma consulta por requisição,
  // e é o que permite cortar o acesso de alguém no mesmo segundo.
  try {
    const tabela = payload.perfil === 'motorista' ? 'motoristas' : 'usuarios';
    const dono = tabela === 'usuarios'
      ? await one(`SELECT token_versao, ativo, totp_ativo, totp_exigido_em,
                          politica_aceita_em, politica_versao
                     FROM usuarios WHERE id = $1`, [payload.id])
      : await one(`SELECT token_versao, (status <> 'inativo') AS ativo, totp_ativo, totp_exigido_em,
                          politica_aceita_em, politica_versao
                     FROM motoristas WHERE id = $1`, [payload.id]);

    if (!dono)                                   return res.status(401).json({ erro: 'Conta não encontrada.', sessao_invalida: true });
    if (dono.ativo === false)                    return res.status(403).json({ erro: 'Conta desativada. Fale com o administrador.', sessao_invalida: true });
    if ((dono.token_versao || 1) !== (payload.tv || 1)) {
      return res.status(401).json({ erro: 'Sessão encerrada. Entre novamente.', sessao_invalida: true });
    }

    // ── Prazo da verificação em duas etapas ──────────────────────────
    // A obrigação tem de ser imposta AQUI, e não na tela: esconder o
    // sistema atrás de um componente React não impede ninguém de chamar a
    // API direto. Este middleware já faz uma consulta por requisição, então
    // a checagem sai de carona, sem custo novo.
    //
    // As rotas de 2FA e o /auth/me ficam abertas — são justamente as que a
    // pessoa precisa para sair do bloqueio.
    // ── Ciência da Política de Privacidade ──────────────────────────
    // Vem ANTES do 2FA de propósito: é um clique, contra vários minutos de
    // instalar autenticador. Empilhar os dois na ordem inversa faria a
    // pessoa concluir o 2FA inteiro e só então descobrir que ainda há uma
    // tela pela frente.
    const pol = politica.situacao(dono);
    req.politica = pol;
    if (!pol.aceita && !politica.caminhoLiberado(req.originalUrl)) {
      return res.status(403).json({
        erro: 'É preciso dar ciência da Política de Privacidade para continuar.',
        exige_politica: true,
      });
    }

    const doisF = dois.situacao(dono);
    req.doisFatores = doisF;
    if (doisF.bloqueado && !dois.caminhoLiberado(req.originalUrl)) {
      return res.status(403).json({
        erro: 'Ative a verificação em duas etapas para continuar usando o sistema.',
        // A tela usa esta marca para levar direto à ativação, em vez de
        // mostrar "acesso negado" para quem não fez nada de errado.
        exige_2fa: true,
      });
    }
  } catch {
    return res.status(500).json({ erro: 'Erro interno.' });
  }

  req.user = payload;
  next();
}

function soAdmin(req, res, next) {
  if (!req.user || req.user.perfil !== 'admin') {
    return res.status(403).json({ erro: 'Acesso restrito a admins.' });
  }
  next();
}

function adminOuOperador(req, res, next) {
  if (!req.user || !['admin', 'operador', 'colaborador'].includes(req.user.perfil)) {
    return res.status(403).json({ erro: 'Acesso negado.' });
  }
  next();
}

const suporteMotorista = adminOuOperador;

// ── Auditoria ─────────────────────────────────────────────
// Registrar quem viu ou mudou dado sensível. Nunca derruba a requisição:
// falhar o log não pode impedir o trabalho de quem está usando o sistema.
// `ator` existe para o login: naquele instante ainda não há req.user, e a
// forma que se usava era `auditar({ ...req, user }, ...)`. Espalhar um req do
// Express NÃO copia `headers` (é acessor de protótipo no Node moderno), então
// a linha do IP explodia e o catch engolia — na prática NENHUM login, troca de
// senha por 2FA ou registro de dispositivo estava sendo auditado. Passe o
// req de verdade e diga quem é o ator aqui.
async function auditar(req, acao, { alvo_tipo = null, alvo_id = null, detalhe = null, ator = null } = {}) {
  try {
    const quem = ator || req?.user || null;
    const cabecalhos = req?.headers || {};
    const ip = String(cabecalhos['x-forwarded-for'] || req?.ip || '')
      .split(',')[0].trim().slice(0, 64);
    await run(
      `INSERT INTO auditoria (ator_id, ator_nome, ator_perfil, acao, alvo_tipo, alvo_id, detalhe, ip)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [quem?.id || null, quem?.nome || null, quem?.perfil || null,
       acao, alvo_tipo, alvo_id, detalhe, ip]
    );
  } catch (e) {
    // Auditoria é best-effort para não derrubar a ação do usuário — mas
    // falha calada foi exatamente o que escondeu o problema acima.
    console.error('auditoria falhou:', acao, '-', e.message);
  }
}

module.exports = {
  autenticar, soAdmin, adminOuOperador, suporteMotorista,
  emitirToken, emitirTokenParcial, lerTokenParcial,
  auditar, podeVerCompleto, EXPIRES,
};
