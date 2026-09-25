// backend/routes/auth.js
const router  = require('express').Router();
const crypto  = require('crypto');
const QRCode  = require('qrcode');
const { one, run, all } = require('../db/index');
const {
  autenticar, soAdmin, emitirToken, emitirTokenParcial, lerTokenParcial, auditar,
} = require('../middleware/auth');
const seg = require('../lib/seguranca');
const val = require('../lib/validacao');
const { permissoesDe, exigir } = require('../lib/permissoes');
const dois = require('../lib/doisFatores');
const politica = require('../lib/politica');
const indicacoes = require('../lib/indicacoes');
const emailLib = require('../lib/email');
const { erroInterno } = require('../lib/erroInterno');

// Microsoft Azure AD config (opcional — só ativa se as env vars existirem)
const MS_CLIENT_ID     = process.env.MS_CLIENT_ID;
const MS_CLIENT_SECRET = process.env.MS_CLIENT_SECRET;
const MS_TENANT_ID     = process.env.MS_TENANT_ID || 'common';
const MS_REDIRECT_URI  = process.env.MS_REDIRECT_URI || `${process.env.APP_URL || 'http://localhost:3000'}/api/auth/microsoft/callback`;
const MS_ENABLED       = !!(MS_CLIENT_ID && MS_CLIENT_SECRET);

const PERFIS_VALIDOS  = ['admin', 'operador', 'colaborador'];
const SETORES_VALIDOS = ['operacao', 'captacao', 'financeiro'];

// ── Bloqueio por tentativa e erro ─────────────────────────
// 5 erros seguidos travam a conta por 15 minutos. O rate limit por IP não
// resolve sozinho: quem ataca troca de IP, mas o alvo continua sendo a conta.
const MAX_TENTATIVAS = 5;
const BLOQUEIO_MIN   = 15;

async function registrarFalha(tabela, id) {
  if (!id) return;
  await run(
    `UPDATE ${tabela} SET
       tentativas_falhas = tentativas_falhas + 1,
       bloqueado_ate = CASE WHEN tentativas_falhas + 1 >= $1
                            THEN NOW() + ($2 || ' minutes')::interval ELSE bloqueado_ate END
     WHERE id = $3`,
    [MAX_TENTATIVAS, String(BLOQUEIO_MIN), id]
  );
}
async function limparFalhas(tabela, id) {
  await run(`UPDATE ${tabela} SET tentativas_falhas = 0, bloqueado_ate = NULL WHERE id = $1`, [id]);
}
function minutosRestantes(ate) {
  return Math.max(1, Math.ceil((new Date(ate) - Date.now()) / 60000));
}

// ── Dispositivos confiáveis ───────────────────────────────
// Depois de acertar o código uma vez, o navegador guarda um token e passa a
// pular a verificação por 7 dias CORRIDOS a partir da verificação — passado
// o prazo, pede o código de novo, mesmo para quem entra todo dia.
//
// Cada navegador guarda uma lista de tokens (um por conta que já verificou
// nele) e manda todos no login. Antes era um token só: quem usava duas
// contas no mesmo computador tinha o token de uma apagado pelo da outra, e
// o código voltava a ser pedido em todo login.
//
// A primeira versão exigia também o MESMO IP, e foi um erro: o motorista sai
// do 4G e entra no wi-fi do CD, a operadora troca o IP dele sozinha, o
// escritório reconecta o roteador — em todos esses casos o IP muda sem que o
// aparelho tenha mudado, e o sistema pedia o código de novo no mesmo celular
// dias depois. Prometia 30 dias e cobrava toda semana.
//
// Quem prova a identidade aqui é o TOKEN: 32 bytes aleatórios, guardados só
// como hash, entregues uma única vez àquele navegador. O IP nunca foi o que
// segurava a porta. O que fica no lugar dele é o par navegador+sistema
// (Chrome no Android), que não muda de rede para rede: se o token vazar e for
// usado de outro tipo de aparelho, cai no 2FA como antes. A troca de IP passa
// a ser registrada na auditoria em vez de barrar o acesso.
const DIAS_CONFIANCA = Number(process.env.DIAS_DISPOSITIVO_CONFIAVEL) || 7;

function ipDaRequisicao(req) {
  return String(req.headers['x-forwarded-for'] || req.ip || '')
    .split(',')[0].trim().slice(0, 64);
}

// Apelido só para a pessoa reconhecer o aparelho na lista. Nada de user-agent
// inteiro guardado — não precisamos montar impressão digital de ninguém.
function apelidoDoDispositivo(req) {
  const ua = String(req.headers['user-agent'] || '');
  const so = /Windows/i.test(ua) ? 'Windows' : /Android/i.test(ua) ? 'Android'
           : /iPhone|iPad|iOS/i.test(ua) ? 'iPhone/iPad' : /Mac/i.test(ua) ? 'Mac'
           : /Linux/i.test(ua) ? 'Linux' : 'Outro';
  const nav = /Edg\//i.test(ua) ? 'Edge' : /OPR\//i.test(ua) ? 'Opera'
            : /Chrome/i.test(ua) ? 'Chrome' : /Firefox/i.test(ua) ? 'Firefox'
            : /Safari/i.test(ua) ? 'Safari' : 'Navegador';
  return `${nav} no ${so}`;
}

// Os tokens que o navegador mandou: a lista nova (`dispositivos`) e o campo
// antigo (`dispositivo`), para quem ainda está com a versão anterior aberta.
function tokensDoPedido(req) {
  const lista = Array.isArray(req.body?.dispositivos) ? req.body.dispositivos : [];
  if (req.body?.dispositivo) lista.push(req.body.dispositivo);
  return [...new Set(lista.filter((t) => typeof t === 'string' && t.length >= 20 && t.length <= 100))]
    .slice(0, 10);
}

async function dispositivoConfiavel(req, dono, tipo) {
  const tokens = tokensDoPedido(req);
  if (!tokens.length) return null;
  const d = await one(
    `SELECT id, ip, apelido FROM dispositivos_confiaveis
      WHERE token_hash = ANY($1::text[]) AND dono_id = $2 AND dono_tipo = $3 AND expira_em > NOW()
        -- Conta também a partir da verificação: registros antigos, gravados
        -- quando o prazo era de 30 dias, passam a valer só 7.
        AND criado_em > NOW() - ($4 || ' days')::interval
      ORDER BY expira_em DESC LIMIT 1`,
    [tokens.map(seg.hashToken), dono.id, tipo, String(DIAS_CONFIANCA)]
  );
  if (!d) return null;

  // Mudou o tipo de aparelho (era Chrome no Android, chegou Safari no Mac):
  // token copiado para outro lugar. Aí sim, código de novo.
  const agora = apelidoDoDispositivo(req);
  if (d.apelido && d.apelido !== agora) {
    await auditar(req, 'dispositivo_confiavel_recusado',
      { ator: { id: dono.id, nome: dono.nome, perfil: tipo },
        alvo_tipo: tipo, alvo_id: dono.id, detalhe: `token de "${d.apelido}" usado em "${agora}"` });
    return null;
  }

  const ipAgora = ipDaRequisicao(req);
  if (d.ip !== ipAgora) {
    // Trocar de rede é rotina, não invasão: registra e segue.
    await auditar(req, 'dispositivo_confiavel_novo_ip',
      { ator: { id: dono.id, nome: dono.nome, perfil: tipo },
        alvo_tipo: tipo, alvo_id: dono.id, detalhe: `${d.ip} → ${ipAgora}` });
  }
  // O prazo NÃO se renova com o uso: são 7 dias a partir da verificação.
  // Renovar fazia quem entra todo dia nunca mais ver o código.
  await run(
    `UPDATE dispositivos_confiaveis SET ultimo_uso = NOW(), ip = $2 WHERE id = $1`,
    [d.id, ipAgora]
  );
  return d;
}

async function registrarDispositivo(req, dono, tipo) {
  const token = seg.gerarToken(32);
  const expira = new Date(Date.now() + DIAS_CONFIANCA * 86400 * 1000);
  await run(
    `INSERT INTO dispositivos_confiaveis (dono_id, dono_tipo, token_hash, ip, apelido, expira_em)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [dono.id, tipo, seg.hashToken(token), ipDaRequisicao(req), apelidoDoDispositivo(req), expira]
  );
  return { token, expira_em: expira.toISOString(), dias: DIAS_CONFIANCA };
}

// Todas as respostas de falha usam a MESMA frase e o mesmo caminho de código.
// Dizer "esse e-mail não existe" entrega quem é cliente da empresa.
const ERRO_LOGIN = 'E-mail ou senha incorretos.';

// ── POST /api/auth/login ──────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) return res.status(400).json({ erro: 'E-mail e senha obrigatórios.' });

    const entrada    = val.limpar(email, 254).toLowerCase();
    const entradaCpf = entrada.replace(/\D/g, '');

    let tabela = 'usuarios';
    let dono = await one('SELECT * FROM usuarios WHERE email = $1', [entrada]);

    if (!dono) {
      // Motorista entra por e-mail ou CPF. O CPF agora vive cifrado, então a
      // busca é pelo índice cego (HMAC), não pelo número em claro.
      tabela = 'motoristas';
      // Colunas nomeadas de propósito: o SELECT * daqui arrastava também as
      // fotos do cartão e do treinamento — vários MB de base64 lidos do banco
      // a cada tentativa de login, sem que nada disso fosse usado.
      dono = await one(
        `SELECT id, nome, email, senha_hash, status, totp_ativo, totp_segredo, totp_exigido_em,
                politica_aceita_em, politica_versao,
                tutorial_visto, bloqueado_ate, tentativas_falhas, token_versao
           FROM motoristas
          WHERE (email = $1 OR cpf_hash = $2 OR cpf = $3) AND status <> 'inativo'`,
        [entrada, entradaCpf ? seg.indice(entradaCpf) : null, entradaCpf || null]
      );
    }

    if (dono?.bloqueado_ate && new Date(dono.bloqueado_ate) > new Date()) {
      return res.status(429).json({
        erro: `Conta bloqueada por tentativas erradas. Tente de novo em ${minutosRestantes(dono.bloqueado_ate)} minuto(s).`,
      });
    }
    if (tabela === 'usuarios' && dono && !dono.ativo) {
      return res.status(403).json({ erro: 'Conta desativada. Fale com o administrador.' });
    }

    const { ok, precisaRehash } = await seg.verificarSenha(dono?.senha_hash, senha);
    if (!dono || !ok) {
      if (dono) await registrarFalha(tabela, dono.id);
      // Gasta o mesmo tempo de um Argon2id real quando o usuário não existe,
      // para o tempo de resposta não revelar quem está cadastrado.
      if (!dono) await seg.verificarSenha('$argon2id$v=19$m=19456,t=2,p=1$' + 'A'.repeat(22) + '$' + 'B'.repeat(43), senha);
      return res.status(401).json({ erro: ERRO_LOGIN });
    }

    // Senha antiga em bcrypt vira Argon2id sem o usuário perceber.
    if (precisaRehash) {
      await run(`UPDATE ${tabela} SET senha_hash = $1 WHERE id = $2`, [await seg.hashSenha(senha), dono.id]);
    }
    await limparFalhas(tabela, dono.id);

    const tipo = tabela === 'motoristas' ? 'motorista' : 'usuario';

    // 2FA ligado: a senha certa só rende um token parcial de 5 minutos —
    // a não ser que este navegador já tenha sido confirmado neste mesmo IP.
    if (dono.totp_ativo && !(await dispositivoConfiavel(req, dono, tipo))) {
      return res.json({
        etapa: '2fa',
        token_parcial: emitirTokenParcial(dono, tipo),
        nome: dono.nome,
        dias_confianca: DIAS_CONFIANCA,
      });
    }

    return res.json(await concluirLogin(req, dono, tabela));
  } catch (e) {
    console.error('Login error:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

async function concluirLogin(req, dono, tabela) {
  if (tabela === 'usuarios') await run('UPDATE usuarios SET ultimo_login = NOW() WHERE id = $1', [dono.id]);

  // ── O relógio do prazo de 2FA começa aqui ────────────────────────────
  // No PRIMEIRO login de cada conta depois desta mudança, e não numa data
  // global: quem entra hoje tem os mesmos dias de quem entrar daqui a um
  // mês, e ninguém encontra o sistema trancado sem nunca ter sido avisado.
  //
  // `COALESCE` garante que só grava uma vez — relogar não reinicia a
  // contagem, senão bastaria sair e entrar para nunca vencer o prazo.
  let exigidoEm = dono.totp_exigido_em || null;
  if (!dono.totp_ativo && !exigidoEm) {
    const r = await one(
      `UPDATE ${tabela} SET totp_exigido_em = COALESCE(totp_exigido_em, NOW())
        WHERE id = $1 RETURNING totp_exigido_em`,
      [dono.id]
    );
    exigidoEm = r?.totp_exigido_em || null;
  }

  const tipo = tabela === 'motoristas' ? 'motorista' : 'usuario';
  const perfil = tipo === 'motorista' ? 'motorista' : dono.perfil;
  const usuario = {
    id: dono.id, nome: dono.nome, email: dono.email, perfil,
    setor: dono.setor || null,
    totp_ativo: !!dono.totp_ativo,
    tutorial_visto: !!dono.tutorial_visto,
    dois_fatores: dois.situacao({ totp_ativo: dono.totp_ativo, totp_exigido_em: exigidoEm }),
    politica: politica.situacao(dono),
    permissoes: permissoesDe(perfil),
  };
  if (tipo === 'motorista') usuario.status = dono.status;
  await auditar(req, 'login', { ator: usuario, alvo_tipo: tipo, alvo_id: dono.id });
  return { token: emitirToken(dono, tipo), usuario };
}

// ── POST /api/auth/login/2fa — segundo passo ──────────────
router.post('/login/2fa', async (req, res) => {
  try {
    const { token_parcial, codigo } = req.body;
    const parcial = lerTokenParcial(token_parcial);
    if (!parcial) return res.status(401).json({ erro: 'Sessão de verificação expirada. Faça o login de novo.' });

    const tabela = parcial.tipo === 'motorista' ? 'motoristas' : 'usuarios';
    const dono = await one(`SELECT * FROM ${tabela} WHERE id = $1`, [parcial.id]);
    if (!dono || !dono.totp_ativo) return res.status(401).json({ erro: 'Verificação indisponível.' });

    if (dono.bloqueado_ate && new Date(dono.bloqueado_ate) > new Date()) {
      return res.status(429).json({ erro: `Bloqueado por ${minutosRestantes(dono.bloqueado_ate)} minuto(s).` });
    }

    // Login pela Microsoft: o redirecionamento não carrega o que o navegador
    // guarda, então a tela manda aqui os tokens do aparelho sem código. Se
    // algum valer para esta conta, entra direto — igual ao login por senha.
    if (!codigo && (await dispositivoConfiavel(req, dono, parcial.tipo))) {
      await limparFalhas(tabela, dono.id);
      return res.json(await concluirLogin(req, dono, tabela));
    }
    if (!codigo) return res.status(401).json({ erro: 'Digite o código do app autenticador.', precisa_codigo: true });

    let valido = seg.verificarTotp(dono.totp_segredo, codigo);

    // Não passou pelo app? Pode ser um código de recuperação (uso único).
    if (!valido) {
      const alvo = String(codigo || '').toUpperCase().replace(/[^A-F0-9-]/g, '');
      const rec = await one(
        `SELECT id FROM totp_recuperacao
          WHERE dono_id = $1 AND dono_tipo = $2 AND usado_em IS NULL AND codigo_hash = $3`,
        [dono.id, parcial.tipo, seg.hashToken(alvo)]
      );
      if (rec) {
        await run('UPDATE totp_recuperacao SET usado_em = NOW() WHERE id = $1', [rec.id]);
        valido = true;
        await auditar(req, '2fa_codigo_recuperacao_usado',
          { ator: { id: dono.id, nome: dono.nome, perfil: parcial.tipo },
            alvo_tipo: parcial.tipo, alvo_id: dono.id });
      }
    }

    if (!valido) {
      await registrarFalha(tabela, dono.id);
      return res.status(401).json({ erro: 'Código inválido. Confira o app autenticador.' });
    }

    await limparFalhas(tabela, dono.id);
    const resposta = await concluirLogin(req, dono, tabela);

    // "Não pedir de novo neste computador" — marcado por padrão na tela.
    if (req.body.lembrar !== false) {
      resposta.dispositivo = await registrarDispositivo(req, dono, parcial.tipo);
      await auditar(req, 'dispositivo_confiavel_registrado',
        { ator: resposta.usuario, alvo_tipo: parcial.tipo, alvo_id: dono.id,
          detalhe: apelidoDoDispositivo(req) });
    }
    res.json(resposta);
  } catch (e) {
    console.error('2FA error:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ══════════════════════════════════════════════════════════
//  2FA — ativar, desativar, resetar
// ══════════════════════════════════════════════════════════
const tabelaDe = perfil => (perfil === 'motorista' ? 'motoristas' : 'usuarios');
const tipoDe   = perfil => (perfil === 'motorista' ? 'motorista' : 'usuario');

// GET /api/auth/2fa/status
router.get('/2fa/status', autenticar, async (req, res) => {
  try {
    const t = tabelaDe(req.user.perfil);
    const d = await one(`SELECT totp_ativo, totp_ativado_em::text FROM ${t} WHERE id = $1`, [req.user.id]);
    const rest = await one(
      `SELECT COUNT(*)::int AS n FROM totp_recuperacao
        WHERE dono_id = $1 AND dono_tipo = $2 AND usado_em IS NULL`,
      [req.user.id, tipoDe(req.user.perfil)]
    );
    res.json({ ativo: !!d?.totp_ativo, ativado_em: d?.totp_ativado_em || null, codigos_restantes: rest?.n || 0 });
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// POST /api/auth/2fa/iniciar — gera o segredo e o QR (ainda não ativa)
router.post('/2fa/iniciar', autenticar, async (req, res) => {
  try {
    const t = tabelaDe(req.user.perfil);
    const d = await one(`SELECT totp_ativo, nome, email FROM ${t} WHERE id = $1`, [req.user.id]);
    if (d?.totp_ativo) return res.status(409).json({ erro: 'A verificação em duas etapas já está ativa.' });

    const segredo = seg.gerarSegredoTotp();
    // Guarda o segredo mas mantém totp_ativo = false: só liga de verdade quando
    // a pessoa provar que conseguiu ler o QR e gerar um código.
    await run(`UPDATE ${t} SET totp_segredo = $1 WHERE id = $2`, [segredo, req.user.id]);

    const conta = d?.email || d?.nome || 'conta';
    const uri = seg.uriTotp(segredo, conta);
    res.json({ segredo, uri, qr: await QRCode.toDataURL(uri, { margin: 1, width: 240 }) });
  } catch (e) {
    console.error('2fa/iniciar:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// POST /api/auth/2fa/ativar — confirma o código e devolve os códigos de recuperação
router.post('/2fa/ativar', autenticar, async (req, res) => {
  try {
    const t = tabelaDe(req.user.perfil), tipo = tipoDe(req.user.perfil);
    const d = await one(`SELECT totp_segredo, totp_ativo FROM ${t} WHERE id = $1`, [req.user.id]);
    if (!d?.totp_segredo) return res.status(400).json({ erro: 'Comece pelo passo do QR code.' });
    if (d.totp_ativo)     return res.status(409).json({ erro: 'Já está ativa.' });
    if (!seg.verificarTotp(d.totp_segredo, req.body.codigo)) {
      return res.status(401).json({ erro: 'Código incorreto. Confira a hora do celular e tente de novo.' });
    }

    await run(`UPDATE ${t} SET totp_ativo = true, totp_ativado_em = NOW() WHERE id = $1`, [req.user.id]);

    const codigos = seg.gerarCodigosRecuperacao(8);
    await run('DELETE FROM totp_recuperacao WHERE dono_id = $1 AND dono_tipo = $2', [req.user.id, tipo]);
    for (const c of codigos) {
      await run('INSERT INTO totp_recuperacao (dono_id, dono_tipo, codigo_hash) VALUES ($1,$2,$3)',
        [req.user.id, tipo, seg.hashToken(c)]);
    }

    await auditar(req, '2fa_ativado', { alvo_tipo: tipo, alvo_id: req.user.id });
    // Os códigos aparecem UMA vez. Depois disso só existe o hash no banco.
    res.json({ ok: true, codigos_recuperacao: codigos });
  } catch (e) {
    console.error('2fa/ativar:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// POST /api/auth/2fa/desativar — exige senha + código, para ninguém desligar
// a proteção de uma sessão deixada aberta.
router.post('/2fa/desativar', autenticar, async (req, res) => {
  try {
    const t = tabelaDe(req.user.perfil), tipo = tipoDe(req.user.perfil);
    const d = await one(`SELECT senha_hash, totp_segredo, totp_ativo FROM ${t} WHERE id = $1`, [req.user.id]);
    if (!d?.totp_ativo) return res.status(409).json({ erro: 'A verificação já está desligada.' });

    const { ok } = await seg.verificarSenha(d.senha_hash, req.body.senha || '');
    if (!ok) return res.status(401).json({ erro: 'Senha incorreta.' });
    if (!seg.verificarTotp(d.totp_segredo, req.body.codigo)) {
      return res.status(401).json({ erro: 'Código incorreto.' });
    }

    await run(`UPDATE ${t} SET totp_ativo = false, totp_segredo = NULL, totp_ativado_em = NULL WHERE id = $1`, [req.user.id]);
    await run('DELETE FROM totp_recuperacao WHERE dono_id = $1 AND dono_tipo = $2', [req.user.id, tipo]);
    await run('DELETE FROM dispositivos_confiaveis WHERE dono_id = $1 AND dono_tipo = $2', [req.user.id, tipo]);
    await auditar(req, '2fa_desativado', { alvo_tipo: tipo, alvo_id: req.user.id });
    res.json({ ok: true });
  } catch (e) {
    console.error('2fa/desativar:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// POST /api/auth/2fa/reset/:tipo/:id — admin destrava quem perdeu o celular
router.post('/2fa/reset/:tipo/:id', autenticar, soAdmin, async (req, res) => {
  try {
    const tipo = req.params.tipo === 'motorista' ? 'motorista' : 'usuario';
    const t = tipo === 'motorista' ? 'motoristas' : 'usuarios';
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });

    const d = await one(
      `UPDATE ${t} SET totp_ativo = false, totp_segredo = NULL, totp_ativado_em = NULL,
                       tentativas_falhas = 0, bloqueado_ate = NULL,
                       token_versao = token_versao + 1
        WHERE id = $1 RETURNING nome`,
      [req.params.id]
    );
    if (!d) return res.status(404).json({ erro: 'Conta não encontrada.' });
    await run('DELETE FROM totp_recuperacao WHERE dono_id = $1 AND dono_tipo = $2', [req.params.id, tipo]);
    await run('DELETE FROM dispositivos_confiaveis WHERE dono_id = $1 AND dono_tipo = $2', [req.params.id, tipo]);
    await auditar(req, '2fa_resetado_pelo_admin', { alvo_tipo: tipo, alvo_id: req.params.id, detalhe: d.nome });
    res.json({ mensagem: `Verificação em duas etapas de ${d.nome} foi desligada. Peça para configurar de novo.` });
  } catch (e) {
    console.error('2fa/reset:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── Microsoft SSO ─────────────────────────────────────────
router.get('/microsoft/status', (req, res) => res.json({ enabled: MS_ENABLED }));

router.get('/microsoft', (req, res) => {
  if (!MS_ENABLED) return res.status(503).json({ erro: 'Login com Microsoft não configurado.' });
  const state = crypto.randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    client_id: MS_CLIENT_ID,
    response_type: 'code',
    redirect_uri: MS_REDIRECT_URI,
    response_mode: 'query',
    scope: 'openid profile email User.Read',
    state,
  });
  // O `state` volta no callback e tem de bater com o cookie: sem isso, alguém
  // poderia fazer o navegador de outra pessoa concluir um login na conta dele
  // (login CSRF). Cookie de 10 minutos, só HTTP, só para esta rota.
  res.setHeader('Set-Cookie',
    `ms_state=${state}; Max-Age=600; Path=/api/auth/microsoft; HttpOnly; SameSite=Lax`
    + (process.env.NODE_ENV === 'production' ? '; Secure' : ''));
  res.redirect(`https://login.microsoftonline.com/${MS_TENANT_ID}/oauth2/v2.0/authorize?${params}`);
});

router.get('/microsoft/callback', async (req, res) => {
  if (!MS_ENABLED) return res.status(503).send('Login com Microsoft não configurado.');
  const { code, error, error_description, state } = req.query;
  const cookieState = (String(req.headers.cookie || '').match(/(?:^|;\s*)ms_state=([a-f0-9]{32})/) || [])[1];
  res.setHeader('Set-Cookie', 'ms_state=; Max-Age=0; Path=/api/auth/microsoft; HttpOnly; SameSite=Lax');
  if (error) return res.redirect(`/?erro=${encodeURIComponent(String(error_description || error).slice(0, 200))}`);
  if (!code) return res.redirect('/?erro=' + encodeURIComponent('Código de autorização ausente.'));
  if (!cookieState || !state || !seg.comparaSegura(String(state), cookieState)) {
    return res.redirect('/?erro=' + encodeURIComponent('Login com Microsoft expirou ou não foi iniciado aqui. Tente de novo.'));
  }

  try {
    const tokenResp = await fetch(`https://login.microsoftonline.com/${MS_TENANT_ID}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: MS_CLIENT_ID, client_secret: MS_CLIENT_SECRET,
        code, redirect_uri: MS_REDIRECT_URI, grant_type: 'authorization_code',
      }),
    });
    const tokenData = await tokenResp.json();
    if (!tokenResp.ok) {
      console.error('MS token error:', tokenData);
      return res.redirect('/?erro=' + encodeURIComponent('Falha ao autenticar com a Microsoft.'));
    }

    const profile = await (await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    })).json();

    const email = val.limpar(profile.mail || profile.userPrincipalName || '', 254).toLowerCase();
    if (!val.validarEmail(email)) {
      return res.redirect('/?erro=' + encodeURIComponent('Não foi possível obter o e-mail da conta Microsoft.'));
    }

    // Só entra quem já tem conta. Antes, qualquer e-mail Microsoft (o tenant
    // padrão é "common": qualquer conta do mundo) ganhava na hora um usuário
    // Colaborador — com acesso ao financeiro. Conta nova é o admin quem cria.
    const user = await one('SELECT * FROM usuarios WHERE email = $1', [email]);
    if (!user) {
      await auditar(req, 'login_microsoft_recusado', { detalhe: email });
      return res.redirect('/?erro=' + encodeURIComponent('Esta conta Microsoft não está cadastrada no sistema. Peça acesso ao administrador.'));
    }
    if (!user.ativo) return res.redirect('/?erro=' + encodeURIComponent('Sua conta está desativada. Contate o administrador.'));

    // Mesmo vindo da Microsoft, 2FA ligado continua valendo.
    if (user.totp_ativo) {
      // No fragmento (#), como o token final: não passa pelo log do servidor.
      return res.redirect(`/#ms_2fa=${emitirTokenParcial(user, 'usuario')}&nome=${encodeURIComponent(user.nome)}&dias=${DIAS_CONFIANCA}`);
    }

    await run('UPDATE usuarios SET ultimo_login = NOW() WHERE id = $1', [user.id]);
    // O token vai no fragmento (#), não na query: o fragmento não é enviado
    // ao servidor, então a sessão não fica gravada no log de acesso (morgan),
    // nem em proxy ou histórico de servidor no caminho.
    res.redirect(`/#ms_token=${emitirToken(user, 'usuario')}`);
  } catch (e) {
    console.error('MS callback error:', e.message);
    res.redirect('/?erro=' + encodeURIComponent('Erro ao processar login com Microsoft.'));
  }
});

// ── GET /api/auth/me ──────────────────────────────────────
router.get('/me', autenticar, async (req, res) => {
  try {
    if (req.user.perfil === 'motorista') {
      const m = await one(
        `SELECT id, nome, email, telefone, telefone_enc, cidade_base, status, totp_ativo,
                tutorial_visto, criado_em::text
           FROM motoristas WHERE id = $1`, [req.user.id]);
      if (m) { m.telefone = seg.decifrar(m.telefone_enc) || m.telefone; delete m.telefone_enc; }
      // `req.doisFatores` vem do middleware, que já leu o estado do banco
      // nesta mesma requisição — não vale a pena consultar de novo.
      return res.json({
        usuario: { ...req.user, ...m, dois_fatores: req.doisFatores, politica: req.politica, permissoes: permissoesDe('motorista') },
      });
    }
    const u = await one(
      `SELECT id, nome, email, perfil, setor, totp_ativo, tutorial_visto,
              criado_em::text, ultimo_login::text
         FROM usuarios WHERE id = $1`, [req.user.id]);
    if (!u) return res.json({ usuario: req.user });
    res.json({ usuario: { ...u, dois_fatores: req.doisFatores, politica: req.politica, permissoes: permissoesDe(u.perfil) } });
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// ── Ciência da Política de Privacidade ────────────────────
// POST /api/auth/politica/aceitar
//
// Grava data + versão e deixa rastro na auditoria. O rastro não é enfeite:
// quem trata dado pessoal precisa conseguir DEMONSTRAR o que informou e
// quando (LGPD, art. 6º, VI — transparência, e art. 37 — registro das
// operações). Data sem versão não demonstra nada, porque não diz qual texto
// a pessoa leu.
router.post('/politica/aceitar', autenticar, async (req, res) => {
  try {
    const t = tabelaDe(req.user.perfil);
    // `politica_versao` sempre recebe a versão ATUAL do servidor, nunca o
    // que vier do corpo da requisição: senão bastaria mandar uma versão
    // futura para nunca mais ver a tela.
    const r = await one(
      `UPDATE ${t} SET politica_aceita_em = NOW(), politica_versao = $1
        WHERE id = $2 RETURNING politica_aceita_em::text, politica_versao`,
      [politica.VERSAO, req.user.id]
    );
    if (!r) return res.status(404).json({ erro: 'Conta não encontrada.' });

    await auditar(req, 'politica_privacidade_ciencia', {
      alvo_tipo: req.user.perfil === 'motorista' ? 'motorista' : 'usuario',
      alvo_id: req.user.id,
      detalhe: `versão ${politica.VERSAO}`,
    });

    res.json({ aceita: true, versao_atual: politica.VERSAO, aceita_em: r.politica_aceita_em });
  } catch (e) {
    console.error('POST /auth/politica/aceitar:', e.message);
    res.status(500).json({ erro: 'Não consegui registrar a ciência.' });
  }
});

// ── Tutorial de primeiro acesso ───────────────────────────
// Guardado no banco, não no navegador: a pessoa troca de computador e o sistema
// continua sabendo que ela já viu.
router.post('/me/tutorial-visto', autenticar, async (req, res) => {
  try {
    const t = tabelaDe(req.user.perfil);
    await run(`UPDATE ${t} SET tutorial_visto = true, tutorial_visto_em = NOW() WHERE id = $1`, [req.user.id]);
    res.json({ ok: true });
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// Permite rever o tutorial quando quiser.
router.post('/me/tutorial-refazer', autenticar, async (req, res) => {
  try {
    const t = tabelaDe(req.user.perfil);
    await run(`UPDATE ${t} SET tutorial_visto = false WHERE id = $1`, [req.user.id]);
    res.json({ ok: true });
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// ── Dispositivos confiáveis ───────────────────────────────
router.get('/dispositivos', autenticar, async (req, res) => {
  try {
    const lista = await all(
      `SELECT id, apelido, ip, criado_em::text, ultimo_uso::text, expira_em::text
         FROM dispositivos_confiaveis
        WHERE dono_id = $1 AND dono_tipo = $2 AND expira_em > NOW()
        ORDER BY ultimo_uso DESC`,
      [req.user.id, tipoDe(req.user.perfil)]
    );
    res.json(lista);
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// Esquecer um aparelho — ou todos, o que serve para "perdi o notebook".
router.delete('/dispositivos/:id', autenticar, async (req, res) => {
  try {
    const tipo = tipoDe(req.user.perfil);
    if (req.params.id === 'todos') {
      await run('DELETE FROM dispositivos_confiaveis WHERE dono_id = $1 AND dono_tipo = $2', [req.user.id, tipo]);
      await auditar(req, 'dispositivos_confiaveis_removidos', { alvo_tipo: tipo, alvo_id: req.user.id });
      return res.json({ mensagem: 'Todos os aparelhos vão pedir o código no próximo acesso.' });
    }
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    await run('DELETE FROM dispositivos_confiaveis WHERE id = $1 AND dono_id = $2 AND dono_tipo = $3',
      [req.params.id, req.user.id, tipo]);
    res.json({ mensagem: 'Aparelho removido.' });
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// ── PATCH /api/auth/me/senha ──────────────────────────────
router.patch('/me/senha', autenticar, async (req, res) => {
  try {
    const { senha_atual, senha_nova } = req.body;
    const forca = val.validarSenha(senha_nova);
    if (!forca.ok) return res.status(400).json({ erro: forca.erro });

    const t = tabelaDe(req.user.perfil);
    const dono = await one(`SELECT senha_hash FROM ${t} WHERE id = $1`, [req.user.id]);
    if (!dono?.senha_hash) return res.status(400).json({ erro: 'Usuário sem senha definida.' });

    const { ok } = await seg.verificarSenha(dono.senha_hash, senha_atual || '');
    if (!ok) return res.status(401).json({ erro: 'Senha atual incorreta.' });

    // token_versao + 1 derruba qualquer sessão aberta em outro aparelho — que é
    // exatamente o que se espera ao trocar a senha.
    await run(
      `UPDATE ${t} SET senha_hash = $1, token_versao = token_versao + 1 WHERE id = $2`,
      [await seg.hashSenha(senha_nova), req.user.id]
    );
    // Trocar a senha é o gesto de quem desconfia de alguma coisa: os aparelhos
    // "lembrados" perdem a confiança junto.
    await run('DELETE FROM dispositivos_confiaveis WHERE dono_id = $1 AND dono_tipo = $2',
      [req.user.id, tipoDe(req.user.perfil)]);
    await auditar(req, 'senha_alterada', { alvo_tipo: tipoDe(req.user.perfil), alvo_id: req.user.id });
    res.json({ mensagem: 'Senha atualizada. Entre novamente com a nova senha.', reautenticar: true });
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// ── GET /api/auth/usuarios ────────────────────────────────
router.get('/usuarios', autenticar, soAdmin, async (req, res) => {
  try {
    res.json(await all(
      `SELECT id, nome, email, perfil, setor, ativo, totp_ativo,
              criado_em::text, ultimo_login::text, bloqueado_ate::text
         FROM usuarios ORDER BY criado_em DESC`
    ));
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// ── POST /api/auth/usuarios — admin cria o usuário direto ──
router.post('/usuarios', autenticar, soAdmin, async (req, res) => {
  try {
    const v = val.validar(req.body, {
      nome:  { obrigatorio: true, tipo: 'nome' },
      email: { obrigatorio: true, tipo: 'email' },
    });
    if (!v.ok) return res.status(400).json({ erro: v.mensagem, campos: v.erros });

    const perfil = String(req.body.perfil || 'operador');
    if (!PERFIS_VALIDOS.includes(perfil)) return res.status(400).json({ erro: 'Perfil inválido.' });

    const setorFinal = perfil === 'colaborador' ? (req.body.setor || 'operacao') : null;
    if (setorFinal && !SETORES_VALIDOS.includes(setorFinal)) return res.status(400).json({ erro: 'Setor inválido.' });

    const forca = val.validarSenha(req.body.senha);
    if (!forca.ok) return res.status(400).json({ erro: forca.erro });

    const existente = await one('SELECT id FROM usuarios WHERE email = $1', [v.dados.email]);
    if (existente) return res.status(409).json({ erro: 'Já existe um usuário com esse e-mail.' });

    const novo = await one(
      `INSERT INTO usuarios (nome, email, senha_hash, perfil, setor)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, nome, email, perfil, setor, ativo, criado_em::text`,
      [v.dados.nome, v.dados.email, await seg.hashSenha(req.body.senha), perfil, setorFinal]
    );

    await run('DELETE FROM convites WHERE email = $1 AND usado = false', [v.dados.email]);
    await auditar(req, 'usuario_criado', { alvo_tipo: 'usuario', alvo_id: novo.id, detalhe: `${novo.email} (${perfil})` });
    res.status(201).json(novo);
  } catch (e) {
    console.error('POST /auth/usuarios:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── PATCH /api/auth/usuarios/:id/senha ────────────────────
router.patch('/usuarios/:id/senha', autenticar, soAdmin, async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const forca = val.validarSenha(req.body.senha_nova);
    if (!forca.ok) return res.status(400).json({ erro: forca.erro });

    const u = await one(
      `UPDATE usuarios SET senha_hash = $1, token_versao = token_versao + 1,
                           tentativas_falhas = 0, bloqueado_ate = NULL
        WHERE id = $2 RETURNING id, nome, email`,
      [await seg.hashSenha(req.body.senha_nova), req.params.id]
    );
    if (!u) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    await auditar(req, 'senha_redefinida_pelo_admin', { alvo_tipo: 'usuario', alvo_id: u.id, detalhe: u.email });
    res.json({ mensagem: `Senha de ${u.nome} redefinida.` });
  } catch (e) {
    console.error('PATCH /auth/usuarios/:id/senha:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── DELETE /api/auth/usuarios/:id ─────────────────────────
router.delete('/usuarios/:id', autenticar, soAdmin, async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    if (req.params.id === req.user.id) return res.status(400).json({ erro: 'Você não pode excluir a própria conta.' });

    const u = await one('DELETE FROM usuarios WHERE id = $1 RETURNING nome, email', [req.params.id]);
    if (!u) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    await run('DELETE FROM totp_recuperacao WHERE dono_id = $1 AND dono_tipo = $2', [req.params.id, 'usuario']);
    await auditar(req, 'usuario_excluido', { alvo_tipo: 'usuario', alvo_id: req.params.id, detalhe: u.email });
    res.json({ mensagem: `${u.nome} foi removido.` });
  } catch (e) {
    console.error('DELETE /auth/usuarios/:id:', e.message);
    res.status(409).json({ erro: 'Esse usuário já tem registros no sistema. Desative a conta em vez de excluir.' });
  }
});

// ── PATCH /api/auth/usuarios/:id ──────────────────────────
router.patch('/usuarios/:id', autenticar, soAdmin, async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const { perfil, setor, ativo } = req.body;
    if (perfil && !PERFIS_VALIDOS.includes(perfil)) return res.status(400).json({ erro: 'Perfil inválido.' });
    if (setor && !SETORES_VALIDOS.includes(setor)) return res.status(400).json({ erro: 'Setor inválido.' });
    if (req.params.id === req.user.id && (perfil !== 'admin' && perfil !== undefined || ativo === false)) {
      return res.status(400).json({ erro: 'Você não pode remover seu próprio acesso de admin.' });
    }

    const usuario = await one(
      `UPDATE usuarios SET
         perfil = COALESCE($1, perfil),
         setor  = CASE WHEN $1 = 'colaborador' THEN COALESCE($2, setor) ELSE setor END,
         ativo  = COALESCE($3, ativo),
         -- desativar a conta tem de derrubar as sessões abertas na hora
         token_versao = CASE WHEN $3 = false THEN token_versao + 1 ELSE token_versao END
       WHERE id = $4
       RETURNING id, nome, email, perfil, setor, ativo`,
      [perfil || null, setor || null, ativo === undefined ? null : ativo, req.params.id]
    );
    if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    await auditar(req, 'usuario_alterado', { alvo_tipo: 'usuario', alvo_id: usuario.id, detalhe: `perfil=${usuario.perfil} ativo=${usuario.ativo}` });
    res.json(usuario);
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// ── POST /api/auth/convidar ───────────────────────────────
router.post('/convidar', autenticar, soAdmin, async (req, res) => {
  try {
    const v = val.validar(req.body, { email: { obrigatorio: true, tipo: 'email' } });
    if (!v.ok) return res.status(400).json({ erro: v.mensagem });

    const perfil = String(req.body.perfil || 'operador');
    if (!PERFIS_VALIDOS.includes(perfil)) return res.status(400).json({ erro: 'Perfil inválido.' });
    const setor = perfil === 'colaborador' ? (req.body.setor || 'operacao') : null;
    if (setor && !SETORES_VALIDOS.includes(setor)) return res.status(400).json({ erro: 'Setor inválido.' });

    const jaExiste = await one('SELECT id FROM usuarios WHERE email = $1', [v.dados.email]);
    if (jaExiste) return res.status(409).json({ erro: 'Esse e-mail já tem conta no sistema.' });

    // O banco guarda só o hash. O token em claro existe apenas no link.
    const token  = seg.gerarToken(32);
    const expira = new Date(Date.now() + 72 * 3600 * 1000);
    await run('DELETE FROM convites WHERE email = $1 AND usado = false', [v.dados.email]);
    await run(
      'INSERT INTO convites (email, token_hash, perfil, setor, expira_em) VALUES ($1,$2,$3,$4,$5)',
      [v.dados.email, seg.hashToken(token), perfil, setor, expira]
    );

    const host = req.get('x-forwarded-host') || req.get('host');
    const base = (process.env.APP_URL || `${req.protocol}://${host}`).replace(/\/+$/, '');
    await auditar(req, 'convite_gerado', { alvo_tipo: 'usuario', detalhe: `${v.dados.email} (${perfil})` });
    res.json({ mensagem: 'Convite gerado.', link: `${base}/registro?token=${token}`, expira_em: expira.toISOString() });
  } catch (e) {
    console.error('convidar:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── GET /api/auth/convite/:token ──────────────────────────
router.get('/convite/:token', async (req, res) => {
  try {
    const convite = await one(
      'SELECT email, perfil, setor FROM convites WHERE token_hash = $1 AND usado = false AND expira_em > NOW()',
      [seg.hashToken(req.params.token)]
    );
    if (!convite) return res.status(404).json({ erro: 'Convite inválido ou expirado.' });
    // Mostra o e-mail mascarado: quem tem o link já sabe o endereço, e assim um
    // link vazado não confirma o e-mail para quem não sabia.
    res.json({ email: seg.mascararEmail(convite.email), perfil: convite.perfil, setor: convite.setor });
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// ── POST /api/auth/registrar ──────────────────────────────
router.post('/registrar', async (req, res) => {
  try {
    const { token, senha, setor } = req.body;
    const v = val.validar(req.body, { nome: { obrigatorio: true, tipo: 'nome' } });
    if (!v.ok) return res.status(400).json({ erro: v.mensagem });

    const forca = val.validarSenha(senha);
    if (!forca.ok) return res.status(400).json({ erro: forca.erro });

    const convite = await one(
      'SELECT * FROM convites WHERE token_hash = $1 AND usado = false AND expira_em > NOW()',
      [seg.hashToken(token || '')]
    );
    if (!convite) return res.status(400).json({ erro: 'Convite inválido ou expirado.' });

    const setorFinal = convite.perfil === 'colaborador' ? (setor || convite.setor) : null;
    if (convite.perfil === 'colaborador' && !SETORES_VALIDOS.includes(setorFinal)) {
      return res.status(400).json({ erro: 'Informe o setor em que você trabalha.' });
    }

    const existente = await one('SELECT id FROM usuarios WHERE email = $1', [convite.email]);
    if (existente) return res.status(409).json({ erro: 'E-mail já cadastrado.' });

    const novo = await one(
      `INSERT INTO usuarios (nome, email, senha_hash, perfil, setor)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [v.dados.nome, convite.email, await seg.hashSenha(senha), convite.perfil, setorFinal]
    );
    await run('UPDATE convites SET usado = true WHERE id = $1', [convite.id]);

    res.status(201).json({
      token: emitirToken(novo, 'usuario'),
      // Mesmo formato do login: sem `politica` a tela tomava a conta nova por
      // resposta de servidor antigo, pulava a ciência da Política e o painel
      // abria com tudo voltando 403. Sem `permissoes`, o menu mostrava itens
      // que o perfil não abre.
      usuario: {
        id: novo.id, nome: novo.nome, email: novo.email, perfil: novo.perfil, totp_ativo: false,
        politica: politica.situacao(null), permissoes: permissoesDe(novo.perfil),
      },
    });
  } catch (e) {
    console.error('registrar:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ══════════════════════════════════════════════════════════
//  Cadastro de motorista por link
// ══════════════════════════════════════════════════════════
// O escritório não preenche mais a ficha inteira: gera um link, manda no
// WhatsApp e o próprio motorista digita os dados dele. Quem conhece o CPF, o
// telefone e o número da CNH é ele.
//
// O motorista entra sempre como "pendente" — o link cadastra, não aprova.

const URL_BASE = (req) => {
  const host = req.get('x-forwarded-host') || req.get('host');
  return (process.env.APP_URL || `${req.protocol}://${host}`).replace(/\/+$/, '');
};

// POST /api/auth/convidar-motorista — quem cuida de motorista pode convidar
router.post('/convidar-motorista', autenticar, exigir('motoristas'), async (req, res) => {
  try {
    const { id_operacao, observacao } = req.body || {};
    if (id_operacao && !val.validarUUID(id_operacao)) {
      return res.status(400).json({ erro: 'Operação inválida.' });
    }
    if (id_operacao) {
      const op = await one('SELECT id FROM operacoes WHERE id = $1', [id_operacao]);
      if (!op) return res.status(400).json({ erro: 'Operação não encontrada.' });
    }

    // O convite pode já nascer amarrado a quem indicou: quando o motorista
    // avisa "mandei o fulano", o escritório gera o link com o código dele e
    // o vínculo não depende de o indicado lembrar de digitar nada.
    let codigoInd = null;
    if (req.body?.codigo_indicacao) {
      const indicador = await indicacoes.indicadorDoCodigo(req.body.codigo_indicacao);
      if (!indicador) return res.status(400).json({ erro: 'Código de indicação não encontrado.' });
      codigoInd = String(req.body.codigo_indicacao).toUpperCase().replace(/[^A-Z0-9]/g, '');
    }

    const token  = seg.gerarToken(32);
    const expira = new Date(Date.now() + 7 * 24 * 3600 * 1000);   // 7 dias
    const conv = await one(
      `INSERT INTO convites_motorista (token_hash, id_operacao, observacao, criado_por, expira_em, codigo_indicacao)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, expira_em`,
      [seg.hashToken(token), id_operacao || null, val.limpar(observacao || '').slice(0, 200) || null,
       req.user.id, expira, codigoInd]
    );

    await auditar(req, 'convite_motorista_gerado', { alvo_tipo: 'motorista', detalhe: observacao || '—' });
    res.json({
      id: conv.id,
      link: `${URL_BASE(req)}/cadastro-motorista?token=${token}${codigoInd ? `&indicacao=${codigoInd}` : ''}`,
      expira_em: conv.expira_em,
      codigo_indicacao: codigoInd,
    });
  } catch (e) {
    console.error('convidar-motorista:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// GET /api/auth/convites-motorista — acompanhar os links gerados
router.get('/convites-motorista', autenticar, exigir('motoristas'), async (req, res) => {
  try {
    const lista = await all(
      `SELECT c.id, c.usado, c.observacao, c.expira_em::text, c.criado_em::text, c.usado_em::text,
              o.nome AS operacao_nome, m.nome AS motorista_nome, u.nome AS criado_por_nome,
              (c.usado = false AND c.expira_em > NOW()) AS ativo
         FROM convites_motorista c
         LEFT JOIN operacoes  o ON o.id = c.id_operacao
         LEFT JOIN motoristas m ON m.id = c.id_motorista
         LEFT JOIN usuarios   u ON u.id = c.criado_por
        ORDER BY c.criado_em DESC LIMIT 50`
    );
    res.json(lista);
  } catch (e) {
    console.error('convites-motorista:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// DELETE /api/auth/convites-motorista/:id — cancelar um link ainda não usado
router.delete('/convites-motorista/:id', autenticar, exigir('motoristas'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Convite inválido.' });
    const r = await one('DELETE FROM convites_motorista WHERE id = $1 AND usado = false RETURNING id', [req.params.id]);
    if (!r) return res.status(404).json({ erro: 'Convite não encontrado ou já usado.' });
    res.json({ mensagem: 'Convite cancelado.' });
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// GET /api/auth/convite-motorista/:token — a tela de cadastro confere o link
router.get('/convite-motorista/:token', async (req, res) => {
  try {
    const conv = await one(
      `SELECT c.id, o.nome AS operacao_nome, o.id AS id_operacao
         FROM convites_motorista c LEFT JOIN operacoes o ON o.id = c.id_operacao
        WHERE c.token_hash = $1 AND c.usado = false AND c.expira_em > NOW()`,
      [seg.hashToken(req.params.token)]
    );
    if (!conv) return res.status(404).json({ erro: 'Convite inválido ou expirado.' });
    res.json({ operacao_nome: conv.operacao_nome || null, id_operacao: conv.id_operacao || null });
  } catch { res.status(500).json({ erro: 'Erro interno.' }); }
});

// POST /api/auth/registrar-motorista — o motorista se cadastra pelo link
router.post('/registrar-motorista', async (req, res) => {
  try {
    const v = val.validar(req.body, {
      nome:        { obrigatorio: true, tipo: 'nome' },
      cpf:         { obrigatorio: true, tipo: 'cpf' },
      telefone:    { obrigatorio: true, tipo: 'telefone' },
      cidade_base: { obrigatorio: true, tipo: 'texto', max: 80, min: 2 },
      email:       { tipo: 'email' },
      cep:         { tipo: 'cep' },
      endereco:    { tipo: 'texto', max: 200 },
      cnh:         { tipo: 'cnh' },
    });
    if (!v.ok) return res.status(400).json({ erro: v.mensagem, campos: v.erros });

    const forca = val.validarSenha(req.body.senha);
    if (!forca.ok) return res.status(400).json({ erro: forca.erro });

    const conv = await one(
      'SELECT * FROM convites_motorista WHERE token_hash = $1 AND usado = false AND expira_em > NOW()',
      [seg.hashToken(req.body.token || '')]
    );
    if (!conv) return res.status(400).json({ erro: 'Convite inválido ou expirado. Peça um link novo.' });

    const cpfHash = seg.indice(v.dados.cpf);
    const existente = await one('SELECT id FROM motoristas WHERE cpf_hash = $1 OR cpf = $2', [cpfHash, v.dados.cpf]);
    if (existente) return res.status(409).json({ erro: 'Já existe um cadastro com esse CPF. Use "Esqueci minha senha" para entrar.' });

    if (v.dados.email) {
      const dupEmail = await one('SELECT id FROM motoristas WHERE email = $1', [v.dados.email]);
      if (dupEmail) return res.status(409).json({ erro: 'Esse e-mail já está em outro cadastro.' });
    }

    const m = await one(
      `INSERT INTO motoristas
         (nome, cpf_enc, cpf_hash, telefone_enc, telefone_hash, email, cidade_base, cep, endereco,
          senha_hash, id_operacao, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pendente')
       RETURNING id, nome, email, cidade_base, status`,
      [
        v.dados.nome,
        seg.cifrar(v.dados.cpf), cpfHash,
        seg.cifrar(v.dados.telefone), seg.indice(v.dados.telefone),
        v.dados.email || null, v.dados.cidade_base, v.dados.cep || null, v.dados.endereco || null,
        await seg.hashSenha(req.body.senha),
        conv.id_operacao || null,
      ]
    );

    // A CNH é opcional no link — quem não tiver o documento à mão completa
    // depois em Configurações. Só grava se veio número E validade.
    const cnhVal = req.body.cnh_validade && val.validarData(req.body.cnh_validade) ? req.body.cnh_validade : null;
    if (v.dados.cnh && cnhVal) {
      const cat = val.validarCategoriaCNH(req.body.cnh_categoria) ? String(req.body.cnh_categoria).toUpperCase() : 'C';
      await run(
        `INSERT INTO documentos (id_motorista, numero_cnh_enc, categoria_cnh, validade_cnh)
         VALUES ($1,$2,$3,$4)`,
        [m.id, seg.cifrar(v.dados.cnh), cat, cnhVal]
      );
    }

    await run('UPDATE convites_motorista SET usado = true, id_motorista = $1, usado_em = NOW() WHERE id = $2', [m.id, conv.id]);

    // Todo motorista sai do cadastro já com o código dele — é o que ele vai
    // passar adiante. E se ele mesmo veio indicado, o vínculo nasce aqui:
    // depois ninguém consegue provar quem chamou quem.
    await indicacoes.codigoDe(m.id);
    await indicacoes.registrarCadastro({
      idIndicado: m.id,
      codigo: req.body.codigo_indicacao || conv.codigo_indicacao || null,
      origem: req.body.codigo_indicacao ? 'codigo' : 'link',
    });

    res.status(201).json({
      token: emitirToken({ ...m, perfil: 'motorista' }, 'motorista'),
      // `politica` pelo mesmo motivo do /registrar: é ela que leva a pessoa à
      // tela de ciência antes do painel, em vez de um painel cheio de 403.
      usuario: {
        id: m.id, nome: m.nome, email: m.email, perfil: 'motorista', status: m.status, totp_ativo: false,
        politica: politica.situacao(null), permissoes: permissoesDe('motorista'),
      },
    });
  } catch (e) {
    console.error('registrar-motorista:', e.message);
    res.status(500).json({ erro: 'Não foi possível concluir o cadastro.' });
  }
});

// ── Esqueci a senha: link no e-mail ───────────────────────
// Antes bastavam CPF + telefone para trocar a senha na hora — dois dados que
// muita gente na empresa conhece, o que deixava qualquer um tomar a conta de
// um motorista. Agora a senha só muda por um link que chega no e-mail do
// cadastro, vale 30 minutos e serve uma vez.
//
// A resposta é sempre a mesma, exista o e-mail ou não: a tela não pode virar
// um jeito de descobrir quem está cadastrado.
const MINUTOS_LINK_SENHA = 30;
const RESPOSTA_ESQUECI = {
  mensagem: 'Se este e-mail estiver cadastrado, você vai receber um link para criar uma nova senha. ' +
            'Confira também a caixa de spam.',
};

/** Base dos links que vão por e-mail. Em produção só o APP_URL: montar pelo
 *  cabeçalho Host deixaria quem forja o Host receber o link de outra pessoa. */
function baseDoLink(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  if (process.env.NODE_ENV === 'production') return null;
  return `${req.protocol}://${req.get('host')}`;
}

router.post('/esqueci-senha', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !val.validarEmail(email)) {
      return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    }

    const base = baseDoLink(req);
    if (!base) {
      console.error('esqueci-senha: APP_URL não definida em produção — o link não pode ser montado.');
      return res.json(RESPOSTA_ESQUECI);
    }

    // O mesmo e-mail pode estar num usuário do escritório e num motorista:
    // cada conta recebe o próprio link.
    const contas = [
      ...(await all(`SELECT id, nome, 'usuario' AS tipo FROM usuarios WHERE LOWER(email) = $1 AND ativo`, [email])),
      ...(await all(`SELECT id, nome, 'motorista' AS tipo FROM motoristas WHERE LOWER(email) = $1 AND status <> 'inativo'`, [email])),
    ];

    for (const conta of contas) {
      const token = seg.gerarToken(32);
      await run(
        `INSERT INTO senha_redefinicoes (dono_id, dono_tipo, token_hash, expira_em)
         VALUES ($1, $2, $3, NOW() + ($4 || ' minutes')::interval)`,
        [conta.id, conta.tipo, seg.hashToken(token), String(MINUTOS_LINK_SENHA)]
      );
      const link = `${base}/redefinir-senha?token=${encodeURIComponent(token)}`;
      const msg = emailLib.emailRedefinirSenha({ nome: conta.nome, link, minutos: MINUTOS_LINK_SENHA });
      try {
        await emailLib.enviar({ para: email, ...msg });
      } catch (e) {
        console.error('esqueci-senha: falha ao enviar o e-mail:', e.message);
      }
      await auditar(req, 'senha_link_enviado', {
        alvo_tipo: conta.tipo, alvo_id: conta.id, ator: { id: null, nome: conta.nome, perfil: conta.tipo },
      });
    }

    res.json(RESPOSTA_ESQUECI);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// ── POST /api/auth/redefinir-senha — usa o link do e-mail ─
router.post('/redefinir-senha', async (req, res) => {
  try {
    const { token, senha_nova } = req.body || {};
    if (!token) return res.status(400).json({ erro: 'Link inválido. Peça um novo em "Esqueci minha senha".' });
    const forca = val.validarSenha(senha_nova);
    if (!forca.ok) return res.status(400).json({ erro: forca.erro });

    // Marca como usado na mesma instrução que confere: dois envios do mesmo
    // link ao mesmo tempo não trocam a senha duas vezes.
    const pedido = await one(
      `UPDATE senha_redefinicoes SET usado_em = NOW()
        WHERE token_hash = $1 AND usado_em IS NULL AND expira_em > NOW()
        RETURNING dono_id, dono_tipo`,
      [seg.hashToken(String(token))]
    );
    if (!pedido) {
      return res.status(400).json({ erro: 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".' });
    }

    const tabela = pedido.dono_tipo === 'motorista' ? 'motoristas' : 'usuarios';
    // token_versao + 1 derruba as sessões abertas: quem esqueceu a senha pode
    // estar justamente tentando tirar alguém da conta.
    const dono = await one(
      `UPDATE ${tabela} SET senha_hash = $1, token_versao = token_versao + 1,
                            tentativas_falhas = 0, bloqueado_ate = NULL
        WHERE id = $2 RETURNING nome`,
      [await seg.hashSenha(senha_nova), pedido.dono_id]
    );
    // Os outros links pendentes da mesma conta deixam de valer.
    await run(
      `UPDATE senha_redefinicoes SET usado_em = NOW()
        WHERE dono_id = $1 AND dono_tipo = $2 AND usado_em IS NULL`,
      [pedido.dono_id, pedido.dono_tipo]
    );
    await run('DELETE FROM dispositivos_confiaveis WHERE dono_id = $1 AND dono_tipo = $2',
      [pedido.dono_id, pedido.dono_tipo]);
    await auditar(req, 'senha_redefinida_por_email', {
      alvo_tipo: pedido.dono_tipo, alvo_id: pedido.dono_id,
      ator: { id: null, nome: dono?.nome || null, perfil: pedido.dono_tipo },
    });

    res.json({ mensagem: 'Senha redefinida! Você já pode entrar com a nova senha.' });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// ── GET /api/auth/seguranca — painel do admin ─────────────
router.get('/seguranca', autenticar, soAdmin, async (req, res) => {
  try {
    const [u, m, logs] = await Promise.all([
      one(`SELECT COUNT(*)::int total, COUNT(*) FILTER (WHERE totp_ativo)::int com2fa FROM usuarios WHERE ativo`),
      one(`SELECT COUNT(*)::int total, COUNT(*) FILTER (WHERE totp_ativo)::int com2fa FROM motoristas WHERE status = 'aprovado'`),
      all(`SELECT ator_nome, ator_perfil, acao, detalhe, criado_em::text FROM auditoria ORDER BY criado_em DESC LIMIT 40`),
    ]);
    res.json({ cripto: seg.statusCripto(), usuarios: u, motoristas: m, auditoria: logs });
  } catch (e) {
    console.error('seguranca:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

module.exports = router;
