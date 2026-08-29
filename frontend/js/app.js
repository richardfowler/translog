/* TransLog v3 — app.js | imediato nexway */
'use strict';

// ── Estado ────────────────────────────────────────────────
const S = {
  user: null,
  filtroMot: '', filtroRota: '', filtroFin: '', filtroFb: '', filtroFech: '',
  pagMot: 1, pagRota: 1,
  linkConvite: '',
};
const LIMIT = 15;

// ── INIT ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const params   = new URLSearchParams(window.location.search);
  const token    = params.get('token');
  const msToken  = params.get('ms_token');
  const msErro   = params.get('erro');

  // Login com Microsoft retornou um token pronto
  if (msToken) {
    history.replaceState({}, '', '/');
    API.setToken(msToken);
    fetch('/api/auth/me', { headers: { Authorization: 'Bearer ' + msToken } })
      .then(r => r.json())
      .then(({ usuario }) => {
        API.setUser(usuario);
        S.user = usuario;
        toast('ok', `Bem-vindo, ${usuario.nome}!`);
        mostrarApp();
      })
      .catch(() => { iniciarParticulas(); prepararLogin(); });
    return;
  }

  // Login com Microsoft retornou erro
  if (msErro) {
    history.replaceState({}, '', '/');
    iniciarParticulas();
    prepararLogin();
    setTimeout(() => toast('erro', decodeURIComponent(msErro)), 200);
    return;
  }

  // Limpa URL suja (ex: ?email=...&password=...) de tentativas de submit antigas
  if (window.location.search && !token) {
    history.replaceState({}, '', '/');
  }

  if (token) {
    iniciarRegistro(token);
  } else if (API.getToken()) {
    S.user = API.getUser();
    mostrarApp();
  } else {
    iniciarParticulas();
    prepararLogin();
    verificarMicrosoftSSO();
  }
});

// ── MICROSOFT SSO ─────────────────────────────────────────
async function verificarMicrosoftSSO() {
  try {
    const { enabled } = await API.msStatus();
    if (enabled) document.getElementById('ms-login-wrap').style.display = '';
  } catch { /* silencioso — SSO é opcional */ }
}
function loginMicrosoft() {
  window.location.href = '/api/auth/microsoft';
}

// ── PARTÍCULAS ────────────────────────────────────────────
function iniciarParticulas() {
  const c   = document.getElementById('bg-canvas');
  const ctx = c.getContext('2d');
  const resize = () => { c.width = innerWidth; c.height = innerHeight; };
  resize(); addEventListener('resize', resize);

  const pts = Array.from({length: 45}, () => ({
    x: Math.random()*innerWidth, y: Math.random()*innerHeight,
    vx: (Math.random()-.5)*.25, vy: (Math.random()-.5)*.25,
    r:  Math.random()*1.5+.4,
    a:  Math.random()*.35+.08
  }));

  (function loop() {
    ctx.clearRect(0, 0, c.width, c.height);
    pts.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > c.width)  p.vx *= -1;
      if (p.y < 0 || p.y > c.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fillStyle = `rgba(0,170,128,${p.a})`;
      ctx.fill();
    });
    for (let i = 0; i < pts.length; i++) {
      for (let j = i+1; j < pts.length; j++) {
        const dx = pts[i].x-pts[j].x, dy = pts[i].y-pts[j].y;
        const d  = Math.sqrt(dx*dx+dy*dy);
        if (d < 100) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = `rgba(0,31,64,${.05*(1-d/100)})`;
          ctx.lineWidth = .5;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(loop);
  })();
}

// ── PROGRESSO ─────────────────────────────────────────────
function pStart() {
  const b = document.getElementById('progress-bar');
  b.style.transition = 'width .7s ease';
  b.style.width = '40%';
}
function pEnd() {
  const b = document.getElementById('progress-bar');
  b.style.width = '100%';
  setTimeout(() => { b.style.opacity='0'; b.style.width='0'; b.style.transition='none'; setTimeout(()=>b.style.opacity='1',200); }, 400);
}

// ── LOGIN ─────────────────────────────────────────────────
function prepararLogin() {
  const saved = localStorage.getItem('tl_email');
  if (saved) {
    document.getElementById('l-email').value = saved;
    document.getElementById('l-lembrar').checked = true;
    setTimeout(() => document.getElementById('l-senha').focus(), 80);
  } else {
    document.getElementById('l-email').focus();
  }
  document.getElementById('l-senha').addEventListener('keydown', e => {
    if (e.key === 'Enter') fazerLogin();
  });
  document.getElementById('l-email').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('l-senha').focus();
  });
  iniciarParalaxeLogin();
}

// Paralaxe sutil do fundo + leve inclinação do card, seguindo o mouse (desktop only)
function iniciarParalaxeLogin() {
  if (window.matchMedia('(hover: none)').matches) return; // pula em touch/mobile
  const bg   = document.querySelector('#pg-login .login-bg');
  const card = document.querySelector('#pg-login .login-card');
  if (!bg || !card || bg.dataset.paralaxe) return;
  bg.dataset.paralaxe = '1';
  bg.addEventListener('mousemove', e => {
    const { innerWidth: w, innerHeight: h } = window;
    const px = (e.clientX / w - .5), py = (e.clientY / h - .5);
    bg.style.backgroundPosition = `${50 + px * 6}% ${50 + py * 6}%`;
    card.style.transform = `rotateY(${px * 3}deg) rotateX(${-py * 3}deg)`;
  });
  bg.addEventListener('mouseleave', () => { card.style.transform = 'none'; });
}

async function fazerLogin() {
  const email = document.getElementById('l-email').value.trim();
  const senha = document.getElementById('l-senha').value;
  const erroEl = document.getElementById('l-erro');
  const btn    = document.getElementById('l-btn');
  const txt    = document.getElementById('l-txt');
  const spin   = document.getElementById('l-spin');

  if (!email || !senha) {
    erroEl.textContent = 'Preencha e-mail e senha.';
    erroEl.style.display = '';
    return;
  }

  erroEl.style.display = 'none';
  btn.disabled = true;
  txt.style.display = 'none';
  spin.style.display = 'block';

  try {
    const { token, usuario } = await API.login(email, senha);
    API.setToken(token);
    API.setUser(usuario);
    S.user = usuario;

    if (document.getElementById('l-lembrar').checked) {
      localStorage.setItem('tl_email', email);
    } else {
      localStorage.removeItem('tl_email');
    }

    toast('ok', `Bem-vindo, ${usuario.nome}!`);
    mostrarApp();
  } catch (e) {
    erroEl.textContent = '❌ ' + e.message;
    erroEl.style.display = '';
    const card = document.querySelector('.login-card');
    card.style.animation = 'none';
    void card.offsetHeight;
    card.style.animation = 'shake .4s ease';
  } finally {
    btn.disabled = false;
    txt.style.display = '';
    spin.style.display = 'none';
  }
}

function mostrarApp() {
  document.getElementById('pg-login').style.display    = 'none';
  document.getElementById('pg-registro').style.display = 'none';
  document.getElementById('pg-app').style.display      = '';
  document.getElementById('fab-wrap').classList.add('visivel');

  const u = S.user;
  if (u) {
    document.getElementById('topbar-nome').textContent = u.nome;
    document.getElementById('avatar').textContent      = u.nome[0].toUpperCase();
  }

  // Esconde elementos por perfil: admin-only some para motorista, e vice-versa
  if (u?.perfil === 'motorista') {
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
    document.getElementById('dash-admin').style.display    = 'none';
    document.getElementById('dash-motorista').style.display = '';
    if (u.status === 'pendente') {
      document.getElementById('banner-pendente').style.display = '';
    }
  } else {
    document.querySelectorAll('.motorista-only').forEach(el => el.style.display = 'none');
    document.getElementById('dash-admin').style.display    = '';
    document.getElementById('dash-motorista').style.display = 'none';
  }

  preencherMeses('fin-mes');
  preencherMeses('mf-mes');
  ir('dashboard');
}

function sair() { abrirModal('m-sair'); }

// ── PERFIL DO USUÁRIO ─────────────────────────────────────
async function abrirPerfil() {
  document.getElementById('pf-senha-atual').value = '';
  document.getElementById('pf-senha-nova').value  = '';
  document.getElementById('pf-erro').style.display = 'none';
  document.getElementById('pf-ok').style.display    = 'none';
  abrirModal('m-perfil');

  const u = S.user || {};
  document.getElementById('perfil-avatar').textContent = (u.nome||'?')[0].toUpperCase();
  document.getElementById('perfil-nome').textContent    = u.nome || '—';
  document.getElementById('perfil-tipo').textContent    = lPerfil(u.perfil);
  document.getElementById('perfil-email').textContent   = u.email || '—';

  try {
    const { usuario } = await API.meuPerfil();
    S.user = { ...S.user, ...usuario };
    document.getElementById('perfil-email').textContent = usuario.email || '—';
    if (usuario.telefone) {
      document.getElementById('perfil-linha-tel').style.display = '';
      document.getElementById('perfil-tel').textContent = usuario.telefone;
    }
    if (usuario.cidade_base) {
      document.getElementById('perfil-linha-cidade').style.display = '';
      document.getElementById('perfil-cidade').textContent = usuario.cidade_base;
    }
    if (usuario.criado_em) {
      document.getElementById('perfil-criado').textContent = fData(usuario.criado_em);
    }
    if (usuario.ultimo_login) {
      document.getElementById('perfil-linha-login').style.display = '';
      document.getElementById('perfil-login').textContent = fDataH(usuario.ultimo_login);
    }
  } catch { /* mantém os dados básicos já mostrados */ }
}

async function salvarNovaSenha() {
  const atual = document.getElementById('pf-senha-atual').value;
  const nova  = document.getElementById('pf-senha-nova').value;
  const erroEl = document.getElementById('pf-erro');
  const okEl   = document.getElementById('pf-ok');
  erroEl.style.display = 'none';
  okEl.style.display   = 'none';

  if (!nova || nova.length < 8) {
    erroEl.textContent = 'Nova senha deve ter no mínimo 8 caracteres.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.trocarSenha({ senha_atual: atual, senha_nova: nova });
    okEl.textContent = '✅ Senha atualizada com sucesso!';
    okEl.style.display = '';
    document.getElementById('pf-senha-atual').value = '';
    document.getElementById('pf-senha-nova').value  = '';
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

function lPerfil(p) {
  return { admin: 'Administrador', operador: 'Operador', motorista: 'Motorista' }[p] || p || '—';
}
function confirmarSair() { API.remToken(); S.user = null; location.reload(); }

function toggleOlho(id) {
  const el = document.getElementById(id);
  el.type  = el.type === 'password' ? 'text' : 'password';
}

// ── REGISTRO ──────────────────────────────────────────────
async function iniciarRegistro(token) {
  document.getElementById('pg-login').style.display    = 'none';
  document.getElementById('pg-registro').style.display = '';
  document.getElementById('reg-token').value = token;
  try {
    const c = await API.convite(token);
    document.getElementById('reg-sub').textContent = `Convite para: ${c.email}`;
  } catch {
    document.getElementById('reg-sub').textContent = 'Convite inválido ou expirado.';
  }
}

async function fazerRegistro() {
  const token = document.getElementById('reg-token').value;
  const nome  = document.getElementById('reg-nome').value.trim();
  const senha = document.getElementById('reg-senha').value;
  const erroEl = document.getElementById('reg-erro');
  erroEl.style.display = 'none';
  try {
    const { token: jwt, usuario } = await API.registrar({ token, nome, senha });
    API.setToken(jwt);
    API.setUser(usuario);
    S.user = usuario;
    history.replaceState({}, '', '/');
    mostrarApp();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

// ── NAVEGAÇÃO ─────────────────────────────────────────────
function ir(secao) {
  fecharMenu();
  document.querySelectorAll('.sec').forEach(s => s.classList.remove('ativa'));
  const sec = document.getElementById('s-' + secao);
  if (sec) sec.classList.add('ativa');

  document.querySelectorAll('.mi').forEach(m => {
    m.classList.toggle('ativo', (m.getAttribute('onclick') || '').includes(`'${secao}'`));
  });

  const titulos = {
    dashboard:'Dashboard', motoristas:'Motoristas', veiculos:'Veículos', rotas:'Rotas',
    financeiro:'Financeiro', 'tabela-valores':'Tabela de Valores',
    feedbacks:'Feedbacks', config:'Configurações',
    operacao:'Minha Operação', faq:'Dúvidas', faturamento:'Meu Faturamento',
<<<<<<< HEAD
    calculadora:'Valores das Rotas', 'config-mot':'Configurações',
=======
    calculadora:'Calculadora', 'config-mot':'Configurações', pagbem:'Cartão PagBem',
>>>>>>> c380fa9320ffd4e4daf3cdb61f1bb04574a1ed41
    fechamentos:'Fechamentos', treinamentos:'Treinamentos', 'politica-valores':'Política de Valores',
    'sobre-empresa':'Sobre a Empresa', 'operacoes-admin':'Operações',
  };
  document.getElementById('topbar-titulo').textContent = titulos[secao] || secao;

  const loaders = {
    dashboard: carregarDash,
    motoristas: () => carregarMot(1),
    veiculos: carregarVei,
    rotas: () => carregarRotas(1),
    financeiro: carregarFin,
    'tabela-valores': carregarVal,
    feedbacks: carregarFb,
    config:    carregarConfig,
    operacao:  carregarMinhaOperacao,
    faq:       () => {},
    faturamento: carregarMeuFaturamento,
    calculadora: carregarFechamentoAtual,
    'config-mot': carregarConfigMot,
<<<<<<< HEAD
=======
    pagbem: carregarPagbem,
>>>>>>> c380fa9320ffd4e4daf3cdb61f1bb04574a1ed41
    fechamentos: carregarFechamentos,
    treinamentos: carregarTreinamentos,
    'politica-valores': carregarPoliticaValores,
    'sobre-empresa': carregarSobreEmpresa,
    'operacoes-admin': carregarOperacoesEConteudo,
  };
  if (loaders[secao]) loaders[secao]();
}

function toggleMenu() {
  document.getElementById('sidebar').classList.toggle('aberto');
  document.getElementById('overlay').classList.toggle('visivel');
}
function fecharMenu() {
  document.getElementById('sidebar').classList.remove('aberto');
  document.getElementById('overlay').classList.remove('visivel');
}

// ── BOTÃO FLUTUANTE — menu radial de atalhos ──────────────
function toggleFab(forcar) {
  const wrap = document.getElementById('fab-wrap');
  const abrir = forcar !== undefined ? forcar : !wrap.classList.contains('aberto');
  wrap.classList.toggle('aberto', abrir);
}
function acaoFab(callback) {
  toggleFab(false);
  setTimeout(callback, 180); // espera o menu recolher antes de navegar
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleFab(false); });

// ── DASHBOARD ─────────────────────────────────────────────
async function carregarDash() {
  // Motorista vê a grade "Acesso Rápido" (já renderizada no HTML) — não tem
  // permissão para o endpoint de estatísticas administrativas, então nem chamamos.
  if (S.user?.perfil === 'motorista') return;

  pStart();
  try {
    const { stats, ultimas_rotas } = await API.dashboard();
    animN('st-mot',  stats.motoristas_ativos || 0);
    animN('st-tr',   stats.em_transito       || 0);
    animN('st-doc',  stats.docs_vencendo     || 0);
    document.getElementById('st-fr').textContent = moeda(stats.frete_mes || 0);

    const lista = document.getElementById('ultimas-rotas');
    if (!ultimas_rotas.length) {
      lista.innerHTML = '<div class="vazio"><div class="vazio-ic">🗺️</div><p>Nenhuma rota ainda.</p></div>';
    } else {
      lista.innerHTML = ultimas_rotas.map(r => `
        <div class="card ${r.status}">
          <div class="card-h">
            <div><div class="card-nome">📍 ${esc(r.origem)} → ${esc(r.destino)}</div><div class="card-sub">👤 ${esc(r.motorista||'–')}</div></div>
            <span class="badge ${r.status}">${lStatus(r.status)}</span>
          </div>
          <div class="card-meta">
            <span class="tag">📅 ${fData(r.data_viagem)}</span>
            <span class="tag lima">💰 ${moeda(r.valor_frete)}</span>
          </div>
        </div>`).join('');
    }
  } catch (e) { toast('erro', 'Erro no dashboard: ' + e.message); }
  finally { pEnd(); }
}

function animN(id, alvo) {
  const el = document.getElementById(id);
  let cur = 0;
  const step = Math.max(1, Math.ceil(alvo / 20));
  const t = setInterval(() => { cur = Math.min(cur + step, alvo); el.textContent = cur; if (cur >= alvo) clearInterval(t); }, 40);
}

// ── MOTORISTAS ────────────────────────────────────────────
function tabMot(btn, status) {
  S.filtroMot = status;
  document.querySelectorAll('#tabs-mot .tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarMot(1);
}

async function carregarMot(pag = 1) {
  S.pagMot = pag;
  const lista  = document.getElementById('lista-mot');
  const busca  = document.getElementById('busca-mot').value;
  lista.innerHTML = loading();
  pStart();
  try {
    const p = { page: pag, limit: LIMIT };
    if (S.filtroMot) p.status = S.filtroMot;
    if (busca)       p.busca  = busca;
    const { total, dados } = await API.motoristas(p);
    if (!dados.length) { lista.innerHTML = vazio('👤','Nenhum motorista encontrado.'); renderPag('pag-mot', 0, 0, carregarMot); return; }

    lista.innerHTML = dados.map(m => `
      <div class="card ${m.status}" onclick="editarMot('${m.id}')">
        <div class="card-h">
          <div><div class="card-nome">${esc(m.nome)}</div><div class="card-sub">CPF ${fCpf(m.cpf)} · ${esc(m.telefone)}</div></div>
          <span class="badge ${m.status}">${lStatus(m.status)}</span>
        </div>
        <div class="card-meta">
          <span class="tag">📍 ${esc(m.cidade_base)}</span>
          ${m.placa ? `<span class="tag">🚛 ${esc(m.placa)}</span>` : ''}
          ${alertaCnh(m.validade_cnh)}
        </div>
        <div class="card-acoes" onclick="event.stopPropagation()">
          <button class="btn ghost sm" onclick="editarMot('${m.id}')">✏️ Editar</button>
          ${m.status !== 'aprovado' ? `<button class="btn sm" style="background:var(--verde);color:#fff" onclick="aprovMot('${m.id}',event)">✅ Aprovar</button>` : ''}
          ${m.status === 'aprovado' ? `<button class="btn ghost sm" onclick="suspenderMot('${m.id}',event)">🚫 Suspender</button>` : ''}
        </div>
      </div>`).join('');

    renderPag('pag-mot', pag, Math.ceil(total / LIMIT), carregarMot);
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${e.message}</div>`; }
  finally { pEnd(); }
}

function abrirMot() {
  limpar(['mm-id','mm-nome','mm-cpf','mm-tel','mm-email','mm-cidade','mm-cnh','mm-cnh-val','mm-tox','mm-senha']);
  document.getElementById('mm-cpf').disabled = false;
  document.getElementById('mm-status-campo').style.display = 'none';
  document.getElementById('mm-pagbem-obs-campo').style.display = 'none';
  document.getElementById('mm-pagbem').value = 'nao_iniciado';
  document.getElementById('m-mot-titulo').innerHTML = 'Novo <span>Motorista</span>';
  document.getElementById('mm-erro').style.display = 'none';
  preencherSelectOperacoes();
  abrirModal('m-mot');
}

async function preencherSelectOperacoes() {
  const sel = document.getElementById('mm-operacao');
  if (sel.dataset.preenchido) return;
  try {
    const ops = await API.operacoes();
    ops.forEach(o => sel.insertAdjacentHTML('beforeend', `<option value="${o.id}">${esc(o.nome)}</option>`));
    sel.dataset.preenchido = '1';
  } catch {}
}

async function editarMot(id) {
  pStart();
  try {
    await preencherSelectOperacoes();
    const d = await API.motorista(id);
    document.getElementById('m-mot-titulo').innerHTML = 'Editar <span>Motorista</span>';
    document.getElementById('mm-status-campo').style.display = '';
    document.getElementById('mm-pagbem-obs-campo').style.display = '';
    v('mm-id').value       = d.id;
    v('mm-nome').value     = d.nome || '';
    v('mm-cpf').value      = fCpf(d.cpf);
    v('mm-cpf').disabled   = true;
    v('mm-tel').value      = d.telefone || '';
    v('mm-email').value    = d.email || '';
    v('mm-cidade').value   = d.cidade_base || '';
    v('mm-status').value   = d.status || 'pendente';
    v('mm-operacao').value = d.id_operacao || '';
<<<<<<< HEAD
=======
    v('mm-pagbem').value   = d.status_pagbem || 'nao_iniciado';
    v('mm-pagbem-obs').value = d.obs_pagbem || '';
>>>>>>> c380fa9320ffd4e4daf3cdb61f1bb04574a1ed41
    v('mm-cnh').value      = d.numero_cnh || '';
    v('mm-cat').value      = d.categoria_cnh || 'C';
    v('mm-cnh-val').value  = d.validade_cnh ? d.validade_cnh.split('T')[0] : '';
    v('mm-tox').value      = d.validade_toxicologico ? d.validade_toxicologico.split('T')[0] : '';
    document.getElementById('mm-erro').style.display = 'none';
    abrirModal('m-mot');
  } catch (e) { toast('erro', e.message); }
  finally { pEnd(); }
}

async function salvarMot() {
  const id     = v('mm-id').value;
  const erroEl = document.getElementById('mm-erro');
  erroEl.style.display = 'none';

  const body = {
    nome:        v('mm-nome').value.trim(),
    telefone:    v('mm-tel').value.trim(),
    email:       v('mm-email').value.trim() || undefined,
    cidade_base: v('mm-cidade').value.trim(),
  };
  if (id) {
    body.status = v('mm-status').value;
  } else {
    body.cpf = v('mm-cpf').value.trim();
  }
  body.id_operacao = v('mm-operacao').value || null;

  const senha = v('mm-senha').value;
  if (senha && senha.length < 8) {
    erroEl.textContent = 'Senha mínimo 8 caracteres.';
    erroEl.style.display = '';
    return;
  }

  try {
    let mot;
    if (id) mot = await API.atualizarMot(id, body);
    else    mot = await API.criarMot(body);

    const motId = mot.id || id;

    // Salvar documentos se preenchidos
    const cnh    = v('mm-cnh').value.trim();
    const cnhVal = v('mm-cnh-val').value;
    if (cnh && cnhVal) {
      await API.docsMot(motId, {
        numero_cnh:            cnh,
        categoria_cnh:         v('mm-cat').value,
        validade_cnh:          cnhVal,
        validade_toxicologico: v('mm-tox').value || undefined,
      }).catch(() => {});
    }

    // Salvar senha se preenchida
    if (senha) {
      await API.senhaMot(motId, { senha }).catch(() => {});
    }

    // Salvar status do PagBem (novo motorista também pode já vir com status setado)
    await API.atualizarPagbem(motId, {
      status_pagbem: v('mm-pagbem').value,
      obs_pagbem: v('mm-pagbem-obs').value.trim() || undefined,
    }).catch(() => {});

    fecharModal('m-mot');
    toast('ok', id ? 'Motorista atualizado!' : 'Motorista cadastrado!');
    carregarMot(S.pagMot);
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

async function aprovMot(id, e) { e.stopPropagation(); await API.atualizarMot(id, { status: 'aprovado' }); toast('ok','Aprovado!'); carregarMot(S.pagMot); }
async function suspenderMot(id, e) { e.stopPropagation(); await API.atualizarMot(id, { status: 'suspenso' }); toast('aviso','Suspenso.'); carregarMot(S.pagMot); }

// ── VEÍCULOS ──────────────────────────────────────────────
async function carregarVei() {
  const lista = document.getElementById('lista-vei');
  const busca = document.getElementById('busca-vei').value.toLowerCase();
  lista.innerHTML = loading();
  pStart();
  try {
    let vs = await API.veiculos();
    if (busca) vs = vs.filter(v => v.placa.toLowerCase().includes(busca) || v.modelo.toLowerCase().includes(busca));
    if (!vs.length) { lista.innerHTML = vazio('🚛','Nenhum veículo.'); return; }
    lista.innerHTML = vs.map(v => `
      <div class="card">
        <div class="card-h">
          <div><div class="card-nome">🚛 ${esc(v.placa)} – ${esc(v.modelo)}</div><div class="card-sub">👤 ${esc(v.motorista_nome||'–')}</div></div>
          ${v.ano ? `<span class="tag">${v.ano}</span>` : ''}
        </div>
        <div class="card-meta"><span class="tag">${lVei(v.tipo_veiculo)}</span><span class="tag">${lCar(v.tipo_carroceria)}</span></div>
      </div>`).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${e.message}</div>`; }
  finally { pEnd(); }
}

async function abrirVei() {
  const sel = v('mv-mot');
  sel.innerHTML = '<option>Carregando…</option>';
  abrirModal('m-vei');
  try {
    const { dados } = await API.motoristas({ status: 'aprovado', limit: 500 });
    sel.innerHTML = dados.map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join('');
  } catch { sel.innerHTML = '<option>Erro ao carregar</option>'; }
}

async function salvarVei() {
  const erroEl = document.getElementById('mv-erro');
  erroEl.style.display = 'none';
  try {
    await API.criarVei({
      id_motorista:    v('mv-mot').value,
      placa:           v('mv-placa').value.toUpperCase(),
      modelo:          v('mv-modelo').value.trim(),
      ano:             v('mv-ano').value || undefined,
      tipo_veiculo:    v('mv-tipo').value,
      tipo_carroceria: v('mv-car').value,
    });
    fecharModal('m-vei');
    toast('ok','Veículo cadastrado!');
    carregarVei();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── ROTAS ─────────────────────────────────────────────────
function tabRota(btn, status) {
  S.filtroRota = status;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarRotas(1);
}

async function carregarRotas(pag = 1) {
  S.pagRota = pag;
  const lista = document.getElementById('lista-rotas');
  lista.innerHTML = loading();
  pStart();
  try {
    const p = { page: pag, limit: LIMIT };
    if (S.filtroRota) p.status = S.filtroRota;
    const { total, dados } = await API.rotas(p);
    if (!dados.length) { lista.innerHTML = vazio('🗺️','Nenhuma rota.'); renderPag('pag-rotas',0,0,carregarRotas); return; }

    lista.innerHTML = dados.map(r => `
      <div class="card ${r.status}">
        <div class="card-h">
          <div><div class="card-nome">📍 ${esc(r.origem)} → ${esc(r.destino)}</div><div class="card-sub">👤 ${esc(r.motorista_nome||'–')}</div></div>
          <span class="badge ${r.status}">${lStatus(r.status)}</span>
        </div>
        <div class="card-meta">
          <span class="tag">📅 ${fData(r.data_viagem)}</span>
          <span class="tag lima">💰 ${moeda(r.valor_frete)}</span>
          ${r.veiculo_placa ? `<span class="tag">🚛 ${esc(r.veiculo_placa)}</span>` : ''}
          ${r.distancia_km  ? `<span class="tag">📏 ${r.distancia_km}km</span>` : ''}
        </div>
        ${acoesRota(r)}
      </div>`).join('');

    renderPag('pag-rotas', pag, Math.ceil(total / LIMIT), carregarRotas);
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${e.message}</div>`; }
  finally { pEnd(); }
}

function acoesRota(r) {
  if (!['admin','operador'].includes(S.user?.perfil)) return '';
  if (r.status === 'agendada')    return `<div class="card-acoes"><button class="btn primario sm" onclick="mudarRota('${r.id}','em_transito')">▶ Iniciar</button><button class="btn sm vermelho" onclick="mudarRota('${r.id}','cancelada')">✕ Cancelar</button></div>`;
  if (r.status === 'em_transito') return `<div class="card-acoes"><button class="btn sm" style="background:var(--verde);color:#fff" onclick="mudarRota('${r.id}','entregue')">✅ Confirmar Entrega</button></div>`;
  return '';
}

async function mudarRota(id, status) {
  try { await API.statusRota(id, status); toast('ok', lStatus(status)); carregarRotas(S.pagRota); }
  catch (e) { toast('erro', e.message); }
}

async function abrirRota() {
  const sel = v('mr-mot');
  sel.innerHTML = '<option>Carregando…</option>';
  v('mr-data').value = new Date().toISOString().split('T')[0];
  document.getElementById('mr-erro').style.display = 'none';
  abrirModal('m-rota');
  try {
    const { dados } = await API.motoristas({ status: 'aprovado', limit: 500 });
    sel.innerHTML = '<option value="">Selecione</option>' + dados.map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join('');
  } catch { sel.innerHTML = '<option>Erro</option>'; }
}

async function carregarVeicDoMot() {
  const id  = v('mr-mot').value;
  const sel = v('mr-vei');
  sel.innerHTML = '<option value="">Sem veículo</option>';
  if (!id) return;
  try {
    const vs = await API.veiculos({ id_motorista: id });
    vs.forEach(v2 => sel.insertAdjacentHTML('beforeend', `<option value="${v2.id}">${esc(v2.placa)} – ${esc(v2.modelo)}</option>`));
  } catch {}
}

async function salvarRota() {
  const erroEl = document.getElementById('mr-erro');
  erroEl.style.display = 'none';
  try {
    await API.criarRota({
      id_motorista: v('mr-mot').value,
      id_veiculo:   v('mr-vei').value || undefined,
      data_viagem:  v('mr-data').value,
      origem:       v('mr-orig').value.trim(),
      destino:      v('mr-dest').value.trim(),
      regiao:       v('mr-reg').value.trim() || undefined,
      distancia_km: v('mr-km').value || undefined,
      valor_frete:  v('mr-frete').value,
      observacoes:  v('mr-obs').value.trim() || undefined,
    });
    fecharModal('m-rota');
    toast('ok','Rota criada!');
    carregarRotas(1);
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── FINANCEIRO ────────────────────────────────────────────
function tabFin(btn, tipo) {
  S.filtroFin = tipo;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarFin();
}

function preencherMeses(id = 'fin-mes') {
  const sel = document.getElementById(id);
  if (!sel) return;
  sel.innerHTML = '<option value="">Todo período</option>';
  const hoje = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const val = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    const lbl = d.toLocaleString('pt-BR',{month:'long',year:'numeric'});
    sel.insertAdjacentHTML('beforeend', `<option value="${val}">${lbl.charAt(0).toUpperCase()+lbl.slice(1)}</option>`);
  }
}

async function carregarFin() {
  const lista = document.getElementById('lista-fin');
  lista.innerHTML = loading();
  pStart();
  try {
    const p = {};
    const mes = document.getElementById('fin-mes')?.value;
    if (mes)            p.mes    = mes;
    if (S.filtroFin === 'receita' || S.filtroFin === 'despesa') p.tipo = S.filtroFin;
    if (S.filtroFin === 'pendente') p.status = 'pendente';

    const { totais, registros } = await API.financeiro(p);

    document.getElementById('fin-totais').innerHTML = `
      <div class="fin-card receita"><div class="fin-label">Receitas</div><div class="fin-valor" style="color:var(--verde)">${moeda(totais.receitas)}</div></div>
      <div class="fin-card despesa"><div class="fin-label">Despesas</div><div class="fin-valor" style="color:var(--verm)">${moeda(totais.despesas)}</div></div>
      <div class="fin-card lucro"><div class="fin-label">Lucro</div><div class="fin-valor" style="color:${totais.lucro>=0?'var(--lima)':'var(--verm)'}">${moeda(totais.lucro)}</div></div>`;

    if (!registros.length) { lista.innerHTML = vazio('💰','Nenhum lançamento.'); return; }
    lista.innerHTML = registros.map(r => `
      <div class="card" style="border-left-color:${r.tipo==='receita'?'var(--verde)':'var(--verm)'}">
        <div class="card-h">
          <div><div class="card-nome">${r.tipo==='receita'?'💚':'🔴'} ${esc(r.descricao)}</div><div class="card-sub">${esc(r.categoria)} · ${fData(r.data)}</div></div>
          <div style="text-align:right"><div style="font-size:17px;font-weight:800;color:${r.tipo==='receita'?'var(--verde)':'var(--verm)'}">${moeda(r.valor)}</div>
          <span class="badge ${r.status==='pago'?'pago':'pendente-b'}">${r.status}</span></div>
        </div>
        <div class="card-acoes">
          ${r.status==='pendente'?`<button class="btn sm" style="background:var(--verde);color:#fff" onclick="pagarFin('${r.id}')">✅ Pago</button>`:''}
          <button class="btn ghost sm" onclick="delFin('${r.id}')">🗑️</button>
        </div>
      </div>`).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${e.message}</div>`; }
  finally { pEnd(); }
}

function abrirFin() {
  v('mf-data').value = new Date().toISOString().split('T')[0];
  document.getElementById('mf-erro').style.display = 'none';
  abrirModal('m-fin');
}
async function salvarFin() {
  const erroEl = document.getElementById('mf-erro'); erroEl.style.display = 'none';
  try {
    await API.criarFin({ tipo: v('mf-tipo').value, categoria: v('mf-cat').value.trim(), descricao: v('mf-desc').value.trim(), valor: v('mf-valor').value, data: v('mf-data').value, status: v('mf-status').value });
    fecharModal('m-fin'); toast('ok','Lançamento salvo!'); carregarFin();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}
async function pagarFin(id) { try { await API.statusFin(id,'pago'); toast('ok','Marcado como pago!'); carregarFin(); } catch (e) { toast('erro',e.message); } }
async function delFin(id) { if (!confirm('Remover lançamento?')) return; try { await API.delFin(id); toast('ok','Removido.'); carregarFin(); } catch (e) { toast('erro',e.message); } }

// ── FECHAMENTOS (admin — revisão dos envios dos motoristas) ──
async function tabFech(btn, status) {
  S.filtroFech = status;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarFechamentos();
}

async function carregarFechamentos() {
  const lista = document.getElementById('lista-fech');
  lista.innerHTML = loading();
  pStart();
  try {
    const p = {};
    if (S.filtroFech) p.status = S.filtroFech;
    const registros = await API.fechamentos(p);
    if (!registros.length) { lista.innerHTML = vazio('🧾','Nenhum fechamento.'); return; }
    lista.innerHTML = registros.map(f => `
      <div class="card" onclick="abrirDetalheFechamento('${f.id}')" style="cursor:pointer">
        <div class="card-h">
          <div><div class="card-nome">👤 ${esc(f.motorista_nome)}</div><div class="card-sub">${fCpf(f.motorista_cpf)} · ${f.mes_ref} · ${f.total_itens} rota(s)</div></div>
          <div style="text-align:right"><div style="font-size:17px;font-weight:800;color:var(--lima)">${moeda(f.valor_total)}</div>
          <span class="badge ${f.status}">${lFechStatus(f.status)}</span></div>
        </div>
      </div>`).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${e.message}</div>`; }
  finally { pEnd(); }
}

async function abrirDetalheFechamento(id) {
  pStart();
  try {
    const f = await API.fechamento(id);
    const corpo = document.getElementById('mfe-corpo');
    corpo.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <div>
          <div style="font-weight:700;font-size:15px">${esc(f.motorista_nome)}</div>
          <div style="font-size:12px;color:var(--txt-sec)">${fCpf(f.motorista_cpf)} · ${f.mes_ref}</div>
        </div>
        <span class="badge ${f.status}">${lFechStatus(f.status)}</span>
      </div>
      <div style="font-size:22px;font-weight:800;color:var(--lima);margin-bottom:14px">${moeda(f.valor_total)}</div>
      <div style="display:grid;gap:10px;max-height:320px;overflow-y:auto">
        ${f.itens.map(it => `
          <div class="card" style="margin:0">
            <div class="card-h">
              <div><div class="card-nome">📍 ${esc(it.origem||'—')} → ${esc(it.destino||'—')}</div><div class="card-sub">${fData(it.data_viagem)}${it.observacoes?' · '+esc(it.observacoes):''}</div></div>
              <div style="text-align:right"><div style="font-weight:700;color:var(--verde)">${moeda(it.valor_frete)}</div>${it.valor_pedagio>0?`<div style="font-size:12px;color:var(--txt-sec)">+ ${moeda(it.valor_pedagio)} pedágio</div>`:''}</div>
            </div>
            ${it.comprovante_pedagio ? `<div class="card-meta"><a href="${it.comprovante_pedagio}" target="_blank" class="tag" style="text-decoration:none">📎 Ver comprovante</a></div>` : ''}
          </div>`).join('') || '<p style="font-size:13px;color:var(--txt-sec)">Nenhuma rota.</p>'}
      </div>
      ${f.status === 'reprovado' && f.obs_admin ? `<div class="alerta erro" style="margin-top:14px">Motivo: ${esc(f.obs_admin)}</div>` : ''}
      <div id="mfe-obs-campo" class="campo" style="margin-top:14px;display:none"><label>Motivo da reprovação</label><input type="text" id="mfe-obs"></div>
      <div id="mfe-erro" class="alerta erro" style="display:none;margin-top:10px"></div>`;

    const acoes = document.getElementById('mfe-acoes');
    if (f.status === 'enviado') {
      acoes.innerHTML = `<button class="btn ghost" onclick="fechar('m-fech-det')">Fechar</button>
        <button class="btn primario" onclick="avancarStatusFechamento('${f.id}','em_analise')">🔍 Colocar em Análise</button>`;
    } else if (f.status === 'em_analise') {
      acoes.innerHTML = `<button class="btn ghost" onclick="fechar('m-fech-det')">Fechar</button>
        <button class="btn" style="background:var(--verm);color:#fff" onclick="mostrarCampoObs('${f.id}')">❌ Reprovar</button>
        <button class="btn primario" onclick="avancarStatusFechamento('${f.id}','aprovado')">✅ Aprovar</button>`;
    } else {
      acoes.innerHTML = `<button class="btn ghost" onclick="fechar('m-fech-det')">Fechar</button>`;
    }

    abrirModal('m-fech-det');
  } catch (e) { toast('erro', e.message); }
  finally { pEnd(); }
}

function mostrarCampoObs(id) {
  document.getElementById('mfe-obs-campo').style.display = '';
  const acoes = document.getElementById('mfe-acoes');
  acoes.innerHTML = `<button class="btn ghost" onclick="fechar('m-fech-det')">Cancelar</button>
    <button class="btn" style="background:var(--verm);color:#fff" onclick="avancarStatusFechamento('${id}','reprovado')">Confirmar Reprovação</button>`;
}

async function avancarStatusFechamento(id, status) {
  const erroEl = document.getElementById('mfe-erro');
  if (erroEl) erroEl.style.display = 'none';
  try {
    const obs_admin = status === 'reprovado' ? v('mfe-obs').value.trim() : undefined;
    if (status === 'reprovado' && !obs_admin) {
      erroEl.textContent = 'Informe o motivo da reprovação.';
      erroEl.style.display = '';
      return;
    }
    await API.statusFech(id, { status, obs_admin });
    fechar('m-fech-det');
    toast('ok', 'Fechamento atualizado!');
    carregarFechamentos();
  } catch (e) { if (erroEl) { erroEl.textContent = e.message; erroEl.style.display = ''; } else toast('erro', e.message); }
}

// ── ESPELHOS DE PAGAMENTO (admin envia PDF) ────────────────
let espelhoPdfAtual = null;

function prepararEspelhoPdf(input) {
  const f = input.files[0];
  if (!f) { espelhoPdfAtual = null; return; }
  if (f.size > 5 * 1024 * 1024) {
    toast('erro', 'Arquivo muito grande (máx. 5MB).');
    input.value = '';
    espelhoPdfAtual = null;
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    espelhoPdfAtual = reader.result;
    document.getElementById('esp-arquivo-nome').textContent = `📎 ${f.name}`;
  };
  reader.readAsDataURL(f);
}

async function abrirEnvioEspelho() {
  document.getElementById('esp-erro').style.display = 'none';
  v('esp-titulo').value = '';
  v('esp-arquivo').value = '';
  document.getElementById('esp-arquivo-nome').textContent = '';
  espelhoPdfAtual = null;
  const sel = document.getElementById('esp-mot');
  if (!sel.dataset.preenchido) {
    try {
      const { dados } = await API.motoristas({ limit: 500 });
      sel.innerHTML = dados.map(m => `<option value="${m.id}">${esc(m.nome)} — ${fCpf(m.cpf)}</option>`).join('');
      sel.dataset.preenchido = '1';
    } catch (e) { toast('erro', e.message); }
  }
  abrirModal('m-espelho');
}

async function enviarEspelhoAdmin() {
  const erroEl = document.getElementById('esp-erro');
  erroEl.style.display = 'none';
  const id_motorista = v('esp-mot').value;
  const titulo = v('esp-titulo').value.trim();
  if (!id_motorista || !titulo || !espelhoPdfAtual) {
    erroEl.textContent = 'Selecione o motorista, o título e o arquivo PDF.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.enviarEspelho({ id_motorista, titulo, arquivo_pdf: espelhoPdfAtual });
    fechar('m-espelho');
    toast('ok', 'Espelho enviado!');
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── OPERAÇÕES (admin — gerenciar Last/First/XD e seus CDs) ────
let operacoesCache = [];

async function carregarOperacoesAdmin() {
  const lista = document.getElementById('lista-operacoes-admin');
  lista.innerHTML = loading();
  pStart();
  try {
    operacoesCache = await API.operacoes();
<<<<<<< HEAD
    renderGruposOperacao();
=======
    const grupos = {};
    operacoesCache.forEach(op => {
      const [grupo, ...resto] = op.nome.split(' - ');
      (grupos[grupo] ||= []).push({ ...op, subnome: resto.join(' - ') || null });
    });

    lista.innerHTML = Object.keys(grupos).sort().map(grupo => `
      <div style="margin-bottom:18px">
        <div class="bloco-titulo" style="margin-bottom:8px">${esc(grupo)} <span style="font-weight:400;color:var(--txt-sec)">(${grupos[grupo].length})</span></div>
        <div class="acesso-rapido">
          ${grupos[grupo].map(op => `
            <div class="nav-card" onclick="abrirOperacaoAdmin('${op.id}')">
              <div class="nav-card-ic nc-verde">🗂️</div>
              <div class="nav-card-txt"><div class="nav-card-titulo">${esc(op.subnome || op.nome)}</div><div class="nav-card-sub">${op.valores.length} valor(es)${op.ativo?'':' · inativa'}</div></div>
              <div class="nav-card-chev">›</div>
            </div>`).join('')}
        </div>
      </div>`).join('');
>>>>>>> c380fa9320ffd4e4daf3cdb61f1bb04574a1ed41
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${e.message}</div>`; }
  finally { pEnd(); }
}

<<<<<<< HEAD
function agruparOperacoes() {
  const grupos = {};
  operacoesCache.forEach(op => {
    const [grupo, ...resto] = op.nome.split(' - ');
    (grupos[grupo] ||= []).push({ ...op, subnome: resto.join(' - ') || null });
  });
  return grupos;
}

// Passo 1: escolher a operação (First / Last / XD)
function renderGruposOperacao() {
  const lista = document.getElementById('lista-operacoes-admin');
  const grupos = agruparOperacoes();
  const icones = { Last: '🚚', First: '🥇', XD: '🔀' };
  lista.innerHTML = `
    <div class="acesso-rapido">
      ${Object.keys(grupos).sort().map(grupo => `
        <div class="nav-card" onclick="abrirGrupoOperacao('${esc(grupo)}')">
          <div class="nav-card-ic nc-verde">${icones[grupo] || '🗂️'}</div>
          <div class="nav-card-txt"><div class="nav-card-titulo">${esc(grupo)}</div><div class="nav-card-sub">${grupos[grupo].length} região(ões)</div></div>
          <div class="nav-card-chev">›</div>
        </div>`).join('')}
    </div>`;
}

// Passo 2: dentro do grupo escolhido, mostra as regiões atendidas
function abrirGrupoOperacao(grupo) {
  const grupos = agruparOperacoes();
  const itens = grupos[grupo] || [];

  // Só uma operação nesse grupo (ex: First, XD) → vai direto pra edição
  if (itens.length === 1) { abrirOperacaoAdmin(itens[0].id); return; }

  const lista = document.getElementById('lista-operacoes-admin');
  lista.innerHTML = `
    <button class="btn ghost sm" style="margin-bottom:14px" onclick="renderGruposOperacao()">‹ Voltar</button>
    <div class="bloco-titulo" style="margin-bottom:10px">${esc(grupo)} — regiões atendidas</div>
    <div class="acesso-rapido">
      ${itens.map(op => `
        <div class="nav-card" onclick="abrirOperacaoAdmin('${op.id}')">
          <div class="nav-card-ic nc-verde">📍</div>
          <div class="nav-card-txt"><div class="nav-card-titulo">${esc(op.subnome || op.nome)}</div><div class="nav-card-sub">${op.valores.length} valor(es)${op.ativo?'':' · inativa'}</div></div>
          <div class="nav-card-chev">›</div>
        </div>`).join('')}
    </div>`;
}

=======
>>>>>>> c380fa9320ffd4e4daf3cdb61f1bb04574a1ed41
function abrirOperacaoAdmin(id) {
  const op = operacoesCache.find(o => o.id === id);
  if (!op) return;
  v('opa-id').value = op.id;
  document.getElementById('opa-titulo').textContent = op.nome;
  v('opa-local').value = op.local || '';
  v('opa-manha').value = op.horario_manha || '';
  v('opa-tarde').value = op.horario_tarde || '';
  v('opa-sla').value = op.sla_minimo || '';
  v('opa-regras').value = op.regras || '';
  document.getElementById('opa-erro').style.display = 'none';
  renderValoresOpAdmin(op.valores);
  abrirModal('m-op-admin');
}

function renderValoresOpAdmin(valores) {
  const el = document.getElementById('opa-valores');
  el.innerHTML = (valores || []).map(vl => `
    <div class="card" style="margin-bottom:8px" data-valor-id="${vl.id}">
      <div style="display:grid;grid-template-columns:1.4fr 1fr 1fr 32px;gap:6px;align-items:center">
        <input type="text" value="${esc(vl.perfil_veiculo)}" class="opv-perfil" placeholder="Perfil do veículo" style="min-width:0;width:100%">
        <input type="number" step="0.01" value="${vl.valor_fixo_mensal||''}" class="opv-fixo" placeholder="Fixo mensal" style="min-width:0;width:100%">
        <input type="number" step="0.01" value="${vl.valor_diaria}" class="opv-diaria" placeholder="Diária" style="min-width:0;width:100%">
        <button class="btn ghost sm" style="padding:6px;min-width:0" onclick="this.closest('[data-valor-id]').remove()">🗑️</button>
      </div>
    </div>`).join('') || '<p style="font-size:13px;color:var(--txt-sec)">Nenhum valor cadastrado.</p>';
}

function addLinhaValorOpAdmin() {
  const el = document.getElementById('opa-valores');
  const div = document.createElement('div');
  div.className = 'card';
  div.style.marginBottom = '8px';
  div.innerHTML = `
    <div style="display:grid;grid-template-columns:1.4fr 1fr 1fr 32px;gap:6px;align-items:center">
      <input type="text" class="opv-perfil" placeholder="Perfil do veículo" style="min-width:0;width:100%">
      <input type="number" step="0.01" class="opv-fixo" placeholder="Fixo mensal" style="min-width:0;width:100%">
      <input type="number" step="0.01" class="opv-diaria" placeholder="Diária" style="min-width:0;width:100%">
      <button class="btn ghost sm" style="padding:6px;min-width:0" onclick="this.closest('div.card').remove()">🗑️</button>
    </div>`;
  el.appendChild(div);
}

async function salvarOperacaoAdmin() {
  const erroEl = document.getElementById('opa-erro');
  erroEl.style.display = 'none';
  const id = v('opa-id').value;
  try {
    await API.atualizarOperacao(id, {
      local: v('opa-local').value.trim() || null,
      horario_manha: v('opa-manha').value.trim() || null,
      horario_tarde: v('opa-tarde').value.trim() || null,
      sla_minimo: v('opa-sla').value.trim() || null,
      regras: v('opa-regras').value.trim() || null,
    });

    // Valores: linhas existentes (têm data-valor-id) → atualiza; linhas novas → cria
    const linhas = document.querySelectorAll('#opa-valores > div.card');
    for (const linha of linhas) {
      const perfil = linha.querySelector('.opv-perfil').value.trim();
      const diaria = parseFloat(linha.querySelector('.opv-diaria').value);
      const fixo   = linha.querySelector('.opv-fixo').value;
      if (!perfil || isNaN(diaria)) continue;
      const valorId = linha.dataset.valorId;
      if (valorId) {
        await API.atualizarValorOp(valorId, { perfil_veiculo: perfil, valor_diaria: diaria, valor_fixo_mensal: fixo || null });
      } else {
        await API.criarValorOp(id, { perfil_veiculo: perfil, valor_diaria: diaria, valor_fixo_mensal: fixo || null });
      }
    }

    fechar('m-op-admin');
    toast('ok', 'Operação atualizada!');
<<<<<<< HEAD
    const nomeAtual = operacoesCache.find(o => o.id === id)?.nome || '';
    const grupoAtual = nomeAtual.split(' - ')[0];
    operacoesCache = await API.operacoes();
    grupoAtual && agruparOperacoes()[grupoAtual]?.length > 1 ? abrirGrupoOperacao(grupoAtual) : renderGruposOperacao();
=======
    carregarOperacoesAdmin();
>>>>>>> c380fa9320ffd4e4daf3cdb61f1bb04574a1ed41
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── CONTEÚDO PARA MOTORISTAS (admin edita) ─────────────────
let conteudoChaveAtual = 'treinamentos';

function tabConteudo(btn, chave) {
  conteudoChaveAtual = chave;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarConteudoAdmin();
}

async function carregarConteudoAdmin() {
  const ta = document.getElementById('conteudo-texto');
  ta.value = '...';
  document.getElementById('conteudo-ok').style.display = 'none';
  document.getElementById('conteudo-erro').style.display = 'none';
  try {
    const { valor } = await API.conteudo(conteudoChaveAtual);
    ta.value = valor || '';
  } catch (e) {
    ta.value = '';
    toast('erro', e.message);
  }
}

async function salvarConteudo() {
  const erroEl = document.getElementById('conteudo-erro');
  const okEl   = document.getElementById('conteudo-ok');
  erroEl.style.display = 'none';
  okEl.style.display = 'none';
  try {
    await API.salvarConteudo(conteudoChaveAtual, { valor: v('conteudo-texto').value });
    okEl.textContent = '✅ Conteúdo salvo!';
    okEl.style.display = '';
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

async function carregarOperacoesEConteudo() {
  await carregarOperacoesAdmin();
  await carregarConteudoAdmin();
}

// ── TABELA DE VALORES ─────────────────────────────────────
async function carregarVal() {
  const lista = document.getElementById('lista-val');
  const busca = document.getElementById('busca-val').value;
  lista.innerHTML = loading();
  pStart();
  try {
    const p = {};
    if (busca) p.regiao = busca;
    const vs = await API.tabela(p);
    if (!vs.length) { lista.innerHTML = vazio('📋','Nenhum valor.'); return; }
    lista.innerHTML = vs.map(r => `
      <div class="card">
        <div class="card-h">
          <div><div class="card-nome">📍 ${esc(r.regiao)}</div><div class="card-sub">${lVei(r.tipo_veiculo)}${r.tipo_carroceria?' · '+lCar(r.tipo_carroceria):''}</div></div>
          <div style="text-align:right"><div style="font-size:18px;font-weight:800;color:var(--lima)">${moeda(r.valor_base)}</div>${r.valor_por_km?`<div style="font-size:12px;color:var(--txt-sec)">${moeda(r.valor_por_km)}/km</div>`:''}</div>
        </div>
        ${r.descricao?`<div class="card-body">${esc(r.descricao)}</div>`:''}
        <div class="card-acoes"><button class="btn ghost sm" onclick="delVal('${r.id}')">🗑️ Remover</button></div>
      </div>`).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${e.message}</div>`; }
  finally { pEnd(); }
}
function abrirVal() { document.getElementById('mv2-erro').style.display='none'; abrirModal('m-val'); }
async function salvarVal() {
  const erroEl = document.getElementById('mv2-erro'); erroEl.style.display='none';
  try {
    await API.criarTabela({ regiao: v('mv2-reg').value.trim(), tipo_veiculo: v('mv2-tipo').value, tipo_carroceria: v('mv2-car').value||undefined, valor_base: v('mv2-base').value, valor_por_km: v('mv2-km').value||undefined, descricao: v('mv2-desc').value.trim()||undefined });
    fecharModal('m-val'); toast('ok','Valor cadastrado!'); carregarVal();
  } catch (e) { erroEl.textContent=e.message; erroEl.style.display=''; }
}
async function delVal(id) { if(!confirm('Remover?')) return; try { await API.delTabela(id); toast('ok','Removido.'); carregarVal(); } catch (e) { toast('erro',e.message); } }

// ── FEEDBACKS ─────────────────────────────────────────────
function tabFb(btn,status) { S.filtroFb=status; btn.closest('.tabs').querySelectorAll('.tab').forEach(t=>t.classList.remove('ativo')); btn.classList.add('ativo'); carregarFb(); }

async function carregarFb() {
  const lista = document.getElementById('lista-fb');
  lista.innerHTML = loading();
  pStart();
  try {
    const p = {};
    if (S.filtroFb) p.status = S.filtroFb;
    const fbs = await API.feedbacks(p);
    if (!fbs.length) { lista.innerHTML = vazio('💬','Nenhum feedback.'); return; }
    const icons = {elogio:'👍',reclamacao:'👎',sugestao:'💡',ocorrencia:'🚨'};
    lista.innerHTML = fbs.map(f => `
      <div class="card">
        <div class="card-h">
          <div><span class="badge ${f.tipo}">${icons[f.tipo]||''} ${f.tipo}</span><div class="card-sub" style="margin-top:6px">👤 ${esc(f.motorista_nome||'–')}</div></div>
          <span class="badge ${f.status}">${lStatus(f.status)}</span>
        </div>
        <div class="card-body" style="margin-top:8px;padding:10px;background:var(--surface);border-radius:8px">${esc(f.mensagem)}</div>
        <div class="card-meta"><span class="tag">📅 ${fDataH(f.criado_em)}</span></div>
        ${f.status!=='resolvido'&&S.user?.perfil!=='motorista'?`<div class="card-acoes">${f.status==='aberto'?`<button class="btn ghost sm" onclick="mudaFb('${f.id}','em_analise')">🔍 Analisar</button>`:''}<button class="btn sm" style="background:var(--verde);color:#fff" onclick="mudaFb('${f.id}','resolvido')">✅ Resolver</button></div>`:''}
      </div>`).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${e.message}</div>`; }
  finally { pEnd(); }
}
async function abrirFb() {
  const sel=v('mfb-mot'); const motDiv=document.querySelector('#m-fb .admin-only');
  document.getElementById('mfb-erro').style.display='none';
  abrirModal('m-fb');
  if (S.user?.perfil!=='motorista') {
    sel.innerHTML='<option>Carregando…</option>';
    try{const{dados}=await API.motoristas({limit:500}); sel.innerHTML=dados.map(m=>`<option value="${m.id}">${esc(m.nome)}</option>`).join(''); }catch{sel.innerHTML='<option>Erro</option>';}
  }
}
async function salvarFb() {
  const erroEl=document.getElementById('mfb-erro'); erroEl.style.display='none';
  const id_motorista = S.user?.perfil==='motorista' ? S.user.id : v('mfb-mot').value;
  try { await API.criarFb({id_motorista,tipo:v('mfb-tipo').value,mensagem:v('mfb-msg').value.trim()}); fecharModal('m-fb'); toast('ok','Feedback enviado!'); carregarFb(); }
  catch (e) { erroEl.textContent=e.message; erroEl.style.display=''; }
}
async function mudaFb(id,status) { try{await API.statusFb(id,status); carregarFb();}catch(e){toast('erro',e.message);} }

// ── CONFIG ────────────────────────────────────────────────
async function carregarConfig() {
  try {
    const cfg = await API.getCfg().catch(()=>({}));
    if (cfg.zapi_instance) document.getElementById('cfg-inst').value = cfg.zapi_instance;
    if (cfg.numero_admin)  document.getElementById('cfg-num').value  = cfg.numero_admin;
    carregarUsuarios();
  } catch {}
}
async function salvarCfg() {
  const res=document.getElementById('cfg-res');
  try {
    await API.salvarCfg({zapi_instance:document.getElementById('cfg-inst').value.trim(),zapi_token:document.getElementById('cfg-tok').value.trim()||undefined,zapi_client_token:document.getElementById('cfg-ctok').value.trim()||undefined,numero_admin:document.getElementById('cfg-num').value.trim()||undefined});
    res.className='alerta ok'; res.textContent='✅ Configuração salva!'; res.style.display='';
  } catch(e){ res.className='alerta erro'; res.textContent='❌ '+e.message; res.style.display=''; }
}
async function testarWpp() {
  const res=document.getElementById('cfg-res');
  res.className='alerta aviso'; res.textContent='⏳ Enviando…'; res.style.display='';
  try { const r=await API.testarWpp(document.getElementById('cfg-num').value); res.className=r.ok?'alerta ok':'alerta erro'; res.textContent=r.ok?'✅ Mensagem enviada!':'❌ Falha: '+JSON.stringify(r); }
  catch(e){ res.className='alerta erro'; res.textContent='❌ '+e.message; }
}
async function carregarUsuarios() {
  const lista=document.getElementById('lista-usuarios');
  try {
    const us=await API.usuarios();
    lista.innerHTML=us.map(u=>`<div class="card"><div class="card-h"><div><div class="card-nome">👤 ${esc(u.nome)}</div><div class="card-sub">${esc(u.email)}</div></div><span class="badge ${u.ativo?'aprovado':'inativo'}">${u.perfil}</span></div></div>`).join('');
  } catch{}
}
async function gerarConvite() {
  const email=document.getElementById('conv-email').value; const perfil=document.getElementById('conv-perfil').value;
  if(!email){ toast('aviso','Informe o e-mail.'); return; }
  try {
    const r=await API.convidar(email,perfil);
    S.linkConvite=r.link;
    document.getElementById('conv-res').textContent=`Link: ${r.link}`;
    document.getElementById('conv-link').style.display='';
    toast('ok','Convite gerado! Copie e envie para o usuário.');
  } catch(e){ toast('erro',e.message); }
}
function copiarConvite() { if(!S.linkConvite) return; navigator.clipboard.writeText(S.linkConvite).then(()=>toast('ok','Link copiado!')).catch(()=>toast('aviso','Copie: '+S.linkConvite)); }

// ── MODAIS ────────────────────────────────────────────────
function abrirModal(id) { document.getElementById(id).style.display='flex'; document.body.style.overflow='hidden'; }
function fecharModal(id) { document.getElementById(id).style.display='none'; document.body.style.overflow=''; }
function fechar(id) { fecharModal(id); }
function fecharSe(e, id) { if(e.target.id===id) fecharModal(id); }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay').forEach(m => { if(m.style.display!=='none') fecharModal(m.id); });
  }
});

// ── TOASTS ────────────────────────────────────────────────
function toast(tipo, titulo, msg) {
  const c = document.getElementById('toasts');
  const icons = { ok:'✅', erro:'❌', aviso:'⚠️' };
  const el = document.createElement('div');
  el.className = `toast ${tipo==='ok'?'ok':tipo==='erro'?'erro':''}`;
  el.innerHTML = `<div>${icons[tipo]||'ℹ️'}</div><div class="toast-corpo"><div class="titulo">${esc(titulo)}</div>${msg?`<div class="msg">${esc(msg)}</div>`:''}</div>`;
  el.onclick = () => { el.classList.add('saindo'); setTimeout(()=>el.remove(),220); };
  c.appendChild(el);
  setTimeout(() => { el.classList.add('saindo'); setTimeout(()=>el.remove(),220); }, 4500);
}

// ── PAGINAÇÃO ─────────────────────────────────────────────
function renderPag(containerId, atual, total, fn) {
  const el = document.getElementById(containerId);
  if (!el || total <= 1) { if(el) el.innerHTML=''; return; }
  el.innerHTML = Array.from({length: Math.min(total, 8)}, (_,i) => i+1)
    .map(i => `<button class="${i===atual?'ativo':''}" onclick="${fn.name}(${i})">${i}</button>`).join('')
    + (total > 8 ? `<button onclick="${fn.name}(${total})">${total} →</button>` : '');
}

// ── DEBOUNCE ──────────────────────────────────────────────
function debounce(fn, ms) {
  let timer;
  return function(...args) { clearTimeout(timer); timer = setTimeout(() => fn.apply(this, args), ms); };
}

// ── HELPERS ───────────────────────────────────────────────
const v     = id => document.getElementById(id) || {value:'',innerHTML:''};
const esc   = s  => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const moeda = n  => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n||0);
const fData = d  => { if(!d) return '–'; const s=d.split('T')[0]; const[y,m,dd]=s.split('-'); return `${dd}/${m}/${y}`; };
const fDataH= d  => { if(!d) return '–'; return new Date(d).toLocaleString('pt-BR'); };
const fCpf  = c  => { if(!c) return ''; const s=String(c).replace(/\D/g,''); return s.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4'); };

const lStatus = s => ({
  pendente:'Pendente', aprovado:'Aprovado', suspenso:'Suspenso', inativo:'Inativo',
  agendada:'Agendada', em_transito:'Em Trânsito', entregue:'Entregue', cancelada:'Cancelada',
  aberto:'Aberto', em_analise:'Em Análise', resolvido:'Resolvido',
  em_andamento:'Em Andamento', atingida:'Atingida', nao_atingida:'Não Atingida',
  pago:'Pago', pendente_b:'Pendente',
})[s] || s;

const lVei = t => ({caminhao:'🚛 Caminhão',carreta:'🚛 Carreta',bitruck:'🚛 Bitruck',van:'🚐 Van',utilitario:'🚙 Utilitário',outros:'Outros'})[t]||t;
const lCar = t => ({bau:'📦 Baú',sider:'Sider',grade_baixa:'Grade Baixa',frigorifico:'❄️ Frigorífico',graneleiro:'Graneleiro',porta_carro:'Porta-Carro',outros:'Outros'})[t]||t;

const alertaCnh = d => {
  if (!d) return '';
  const dias = Math.ceil((new Date(d) - new Date()) / 86400000);
  if (dias < 0)   return `<span class="tag verm">⚠️ CNH vencida</span>`;
  if (dias <= 30) return `<span class="tag lar">⚠️ CNH ${dias}d</span>`;
  return '';
};

const loading = () => `<div class="loading"><div class="loading-spin"></div>Carregando…</div>`;
const vazio   = (ic, msg) => `<div class="vazio"><div class="vazio-ic">${ic}</div><p>${msg}</p></div>`;

function mascaraCpf(el) {
  let s = el.value.replace(/\D/g,'').slice(0,11);
  s = s.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
  el.value = s;
}
function mascaraTel(el) {
  let s = el.value.replace(/\D/g,'').slice(0,11);
  el.value = s.length<=10 ? s.replace(/(\d{2})(\d{4})(\d{0,4})/,'($1) $2-$3') : s.replace(/(\d{2})(\d{5})(\d{0,4})/,'($1) $2-$3');
}
function limpar(ids) { ids.forEach(id => { const el=document.getElementById(id); if(el){el.value='';if(el.disabled)el.disabled=false;} }); }

// Shake animation
const sty = document.createElement('style');
sty.textContent = '@keyframes shake{0%,100%{transform:none}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}';
document.head.appendChild(sty);

// ── OPERAÇÃO / DIÁRIAS ────────────────────────────────────
// ── FAQ / DÚVIDAS ─────────────────────────────────────────
async function enviarDuvida() {
  const msg = document.getElementById('faq-duvida')?.value.trim();
  const res = document.getElementById('faq-res');
  if (!msg || msg.length < 5) {
    res.className = 'alerta aviso'; res.textContent = 'Digite sua dúvida antes de enviar.'; res.style.display = '';
    return;
  }
  try {
    const id_motorista = S.user?.perfil === 'motorista' ? S.user.id : null;
    await API.criarFb({ id_motorista, tipo: 'sugestao', mensagem: `❓ DÚVIDA: ${msg}` });
    res.className = 'alerta ok'; res.textContent = '✅ Dúvida enviada! Nossa equipe vai responder em breve.';
    res.style.display = '';
    document.getElementById('faq-duvida').value = '';
  } catch (e) {
    res.className = 'alerta erro'; res.textContent = '❌ ' + e.message; res.style.display = '';
  }
}

// ── LOGIN / ESQUECI SENHA — navegação ─────────────────────
function mostrarEsqueciSenha() {
  document.getElementById('pg-login').style.display = 'none';
  document.getElementById('pg-esqueci-senha').style.display = '';
  document.getElementById('es-erro').style.display = 'none';
  document.getElementById('es-ok').style.display = 'none';
}
function voltarParaLogin() {
  document.getElementById('pg-esqueci-senha').style.display = 'none';
  document.getElementById('pg-login').style.display = '';
}

// ── CEP — máscara e autopreenchimento (ViaCEP) ────────────
function mascaraCep(el) {
  let s = el.value.replace(/\D/g, '').slice(0, 8);
  el.value = s.length > 5 ? s.replace(/(\d{5})(\d{0,3})/, '$1-$2') : s;
}

async function buscarCep(cepRaw) {
  const cep = (cepRaw || '').replace(/\D/g, '');
  if (cep.length !== 8) return null;
  try {
    const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const data = await res.json();
    if (data.erro) return null;
    return data;
  } catch { return null; }
}

async function autofillCepConfig() {
  const data = await buscarCep(document.getElementById('cf-cep').value);
  if (!data) return;
  const endereco = [data.logradouro, data.bairro].filter(Boolean).join(', ');
  document.getElementById('cf-endereco').value = endereco;
  if (!document.getElementById('cf-cidade').value) {
    document.getElementById('cf-cidade').value = data.localidade ? `${data.localidade} - ${data.uf}` : '';
  }
}

// ── ESQUECI MINHA SENHA (motorista: CPF + telefone) ───────
async function redefinirSenha() {
  const erroEl = document.getElementById('es-erro');
  const okEl   = document.getElementById('es-ok');
  const btn    = document.getElementById('es-btn');
  const txt    = document.getElementById('es-txt');
  const spin   = document.getElementById('es-spin');
  erroEl.style.display = 'none';
  okEl.style.display   = 'none';

  const cpf     = v('es-cpf').value.trim();
  const tel     = v('es-tel').value.trim();
  const senha   = v('es-senha').value;
  const senha2  = v('es-senha2').value;

  if (!cpf || !tel || !senha || !senha2) {
    erroEl.textContent = 'Preencha todos os campos.';
    erroEl.style.display = '';
    return;
  }
  if (senha.length < 8) {
    erroEl.textContent = 'A nova senha deve ter no mínimo 8 caracteres.';
    erroEl.style.display = '';
    return;
  }
  if (senha !== senha2) {
    erroEl.textContent = 'As senhas não conferem.';
    erroEl.style.display = '';
    return;
  }

  btn.disabled = true; txt.style.display = 'none'; spin.style.display = 'block';
  try {
    await API.esqueciSenha({ cpf, telefone: tel, senha_nova: senha });
    okEl.textContent = '✅ Senha redefinida! Você já pode entrar.';
    okEl.style.display = '';
    setTimeout(() => {
      voltarParaLogin();
      document.getElementById('l-email').value = cpf;
      document.getElementById('l-senha').focus();
    }, 1200);
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  } finally {
    btn.disabled = false; txt.style.display = ''; spin.style.display = 'none';
  }
}

// ── CONFIGURAÇÕES (motorista edita os próprios dados) ─────
async function carregarConfigMot() {
  document.getElementById('cf-erro').style.display = 'none';
  document.getElementById('cf-ok').style.display    = 'none';
  try {
    const m = await API.motorista(S.user.id);
    v('cf-cep').value      = m.cep || '';
    v('cf-cidade').value   = m.cidade_base || '';
    v('cf-endereco').value = m.endereco || '';
    v('cf-tel').value      = m.telefone || '';
    v('cf-email').value    = m.email || '';
    v('cf-cnh').value      = m.numero_cnh || '';
    v('cf-cnh-cat').value  = m.categoria_cnh || 'C';
    v('cf-cnh-val').value  = m.validade_cnh ? m.validade_cnh.split('T')[0] : '';
    v('cf-tox').value      = m.validade_toxicologico ? m.validade_toxicologico.split('T')[0] : '';

    const veicDiv  = document.getElementById('cf-veiculo-existente');
    const veicForm = document.getElementById('cf-veiculo-form');
    if (m.veiculos && m.veiculos.length) {
      veicDiv.innerHTML = m.veiculos.map(v2 => `
        <div class="card" style="margin-bottom:10px">
          <div class="card-h"><div class="card-nome">🚛 ${esc(v2.placa)} – ${esc(v2.modelo)}</div></div>
          <div class="card-meta"><span class="tag">${lVei(v2.tipo_veiculo)}</span><span class="tag">${lCar(v2.tipo_carroceria)}</span></div>
        </div>`).join('');
      veicForm.style.display = 'none';
    } else {
      veicDiv.innerHTML = '<p style="font-size:13px;color:var(--txt-sec);margin-bottom:10px">Nenhum veículo cadastrado ainda.</p>';
      veicForm.style.display = '';
    }
  } catch (e) {
    document.getElementById('cf-erro').textContent = e.message;
    document.getElementById('cf-erro').style.display = '';
  }
}

async function salvarConfigMot() {
  const erroEl = document.getElementById('cf-erro');
  const okEl   = document.getElementById('cf-ok');
  erroEl.style.display = 'none';
  okEl.style.display   = 'none';
  try {
    await API.atualizarMot(S.user.id, {
      telefone:    v('cf-tel').value.trim(),
      email:       v('cf-email').value.trim()    || undefined,
      cidade_base: v('cf-cidade').value.trim(),
      cep:         v('cf-cep').value.trim()       || undefined,
      endereco:    v('cf-endereco').value.trim()  || undefined,
    });
    const cnh = v('cf-cnh').value.trim();
    const cnhVal = v('cf-cnh-val').value;
    if (cnh && cnhVal) {
      await API.docsMot(S.user.id, {
        numero_cnh: cnh,
        categoria_cnh: v('cf-cnh-cat').value,
        validade_cnh: cnhVal,
        validade_toxicologico: v('cf-tox').value || undefined,
      });
    }
    S.user.nome && (document.getElementById('topbar-nome').textContent = S.user.nome);
    okEl.textContent = '✅ Dados atualizados!';
    okEl.style.display = '';
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

async function salvarVeiculoConfig() {
  const erroEl = document.getElementById('cf-erro');
  const okEl   = document.getElementById('cf-ok');
  erroEl.style.display = 'none';
  okEl.style.display   = 'none';
  const placa = v('cf-placa').value.trim();
  const modelo = v('cf-modelo').value.trim();
  const tipo_veiculo = v('cf-tipo-veiculo').value;
  const tipo_carroceria = v('cf-tipo-carroceria').value;
  if (!placa || !modelo || !tipo_veiculo || !tipo_carroceria) {
    erroEl.textContent = 'Preencha placa, modelo, tipo e carroceria.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.criarVei({ id_motorista: S.user.id, placa, modelo, ano: v('cf-ano').value || undefined, tipo_veiculo, tipo_carroceria });
    okEl.textContent = '✅ Veículo cadastrado!';
    okEl.style.display = '';
    carregarConfigMot();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

// ── MINHA OPERAÇÃO (dinâmica — Last / First / XD) ─────────
async function carregarMinhaOperacao() {
  const el = document.getElementById('op-conteudo');
  el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    const op = await API.minhaOperacao();
    if (!op) {
      document.getElementById('op-titulo').textContent = '🚛 Minha Operação';
      el.innerHTML = '<div class="alerta erro">Você ainda não foi vinculado a uma operação. Fale com o administrador.</div>';
      return;
    }
    document.getElementById('op-titulo').textContent = `🚛 Minha Operação – ${esc(op.nome)}`;

    const linhasValores = (op.valores || []).map(vl => `
      <tr style="border-bottom:1px solid var(--border)">
        <td style="padding:10px">🚐 ${esc(vl.perfil_veiculo)}</td>
        <td style="padding:10px;text-align:right;color:var(--verde);font-weight:700">${vl.valor_fixo_mensal ? moeda(vl.valor_fixo_mensal) : '–'}</td>
        <td style="padding:10px;text-align:right">${moeda(vl.valor_diaria)}</td>
      </tr>`).join('');

    el.innerHTML = `
      <div class="bloco" style="border-left:3px solid var(--lima)">
        <div class="bloco-titulo">📋 Como Funciona</div>
        <div style="display:grid;gap:10px;font-size:14px;color:var(--txt-sec)">
          <div>📍 <strong style="color:var(--txt)">Local:</strong> ${esc(op.local || '—')}</div>
          <div>📅 <strong style="color:var(--txt)">Escala:</strong> ${esc(op.escala || '—')}</div>
          <div>🌅 <strong style="color:var(--txt)">Manhã:</strong> ${esc(op.horario_manha || '—')}</div>
          <div>🌆 <strong style="color:var(--txt)">Tarde:</strong> ${esc(op.horario_tarde || '—')}</div>
          <div>⚠️ <strong style="color:var(--txt)">SLA mínimo:</strong> ${esc(op.sla_minimo || '—')}</div>
        </div>
      </div>
      <div class="bloco">
        <div class="bloco-titulo">💰 Remuneração por Perfil</div>
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:13px">
            <thead><tr style="background:var(--surface);color:var(--lima)">
              <th style="padding:10px;text-align:left;border-bottom:1px solid var(--border)">Veículo</th>
              <th style="padding:10px;text-align:right;border-bottom:1px solid var(--border)">Fixo Mensal</th>
              <th style="padding:10px;text-align:right;border-bottom:1px solid var(--border)">Valor Diária</th>
            </tr></thead>
            <tbody>${linhasValores || '<tr><td colspan="3" style="padding:14px;text-align:center;color:var(--txt-sec)">Nenhum valor cadastrado ainda.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
      <div class="bloco">
        <div class="bloco-titulo">⚠️ Regras Importantes</div>
        <div style="font-size:13px;color:var(--txt-sec);white-space:pre-line">${esc(op.regras || 'Nenhuma regra cadastrada ainda.')}</div>
      </div>`;
  } catch (e) {
    el.innerHTML = `<div class="alerta erro">${e.message}</div>`;
  }
}

// ── CALCULADORA / FECHAMENTO MENSAL ────────────────────────
let comprovanteAtual = null;
let fechamentoAtualId = null;

function prepararComprovante(input) {
  const f = input.files[0];
  if (!f) { comprovanteAtual = null; return; }
  if (f.size > 5 * 1024 * 1024) {
    toast('erro', 'Arquivo muito grande (máx. 5MB).');
    input.value = '';
    comprovanteAtual = null;
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    comprovanteAtual = reader.result;
    document.getElementById('ci-comprovante-nome').textContent = `📎 ${f.name}`;
  };
  reader.readAsDataURL(f);
}

function preencherMesesCalc() {
  const sel = document.getElementById('calc-mes');
  if (!sel || sel.options.length) return;
  const hoje = new Date();
  for (let i = 0; i < 6; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const val = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    const label = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    sel.insertAdjacentHTML('beforeend', `<option value="${val}">${label}</option>`);
  }
}

const lFechStatus = s => ({ rascunho:'Rascunho', enviado:'Enviado', em_analise:'Em Análise', aprovado:'Aprovado', reprovado:'Reprovado' }[s] || s);

async function carregarFechamentoAtual() {
  preencherMesesCalc();
  const mes = document.getElementById('calc-mes').value;
  const lista = document.getElementById('lista-itens-fech');
  lista.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    const fech = await API.fechamentoAtual(mes);
    fechamentoAtualId = fech.id;

    document.getElementById('calc-status-badge').className = `badge ${fech.status}`;
    document.getElementById('calc-status-badge').textContent = lFechStatus(fech.status);
    document.getElementById('calc-total').textContent = moeda(fech.valor_total);

    const obsEl = document.getElementById('calc-obs-admin');
    if (fech.status === 'reprovado' && fech.obs_admin) {
      obsEl.textContent = '❌ Motivo da reprovação: ' + fech.obs_admin;
      obsEl.style.display = '';
    } else {
      obsEl.style.display = 'none';
    }

    const editavel = fech.status === 'rascunho';
    document.getElementById('calc-form-bloco').style.display = editavel ? '' : 'none';
    document.getElementById('calc-btn-enviar').style.display = editavel ? '' : 'none';

    if (!fech.itens.length) {
      lista.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Nenhuma rota lançada ainda.</p>';
    } else {
      lista.innerHTML = fech.itens.map(it => `
        <div class="card">
          <div class="card-h">
            <div>
              <div class="card-nome">📍 ${esc(it.origem||'—')} → ${esc(it.destino||'—')}</div>
              <div class="card-sub">${fData(it.data_viagem)}${it.observacoes ? ' · ' + esc(it.observacoes) : ''}</div>
            </div>
            <div style="text-align:right">
              <div style="font-weight:700;color:var(--verde)">${moeda(it.valor_frete)}</div>
              ${it.valor_pedagio > 0 ? `<div style="font-size:12px;color:var(--txt-sec)">+ ${moeda(it.valor_pedagio)} pedágio</div>` : ''}
            </div>
          </div>
          <div class="card-meta">
            ${it.comprovante_pedagio ? '<span class="tag">📎 Comprovante anexado</span>' : ''}
            ${editavel ? `<span class="tag" style="cursor:pointer;color:var(--verm)" onclick="removerItemFechamento('${it.id}')">🗑️ Remover</span>` : ''}
          </div>
        </div>`).join('');
    }
  } catch (e) {
    lista.innerHTML = `<div class="alerta erro">${e.message}</div>`;
  }
}

async function adicionarItemFechamento() {
  const erroEl = document.getElementById('calc-item-erro');
  erroEl.style.display = 'none';
  const data_viagem = v('ci-data').value;
  const valor_frete  = parseFloat(v('ci-frete').value);
  if (!data_viagem || isNaN(valor_frete) || valor_frete < 0) {
    erroEl.textContent = 'Preencha ao menos a data e o valor do frete.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.addItemFech(fechamentoAtualId, {
      data_viagem,
      origem: v('ci-origem').value.trim() || undefined,
      destino: v('ci-destino').value.trim() || undefined,
      valor_frete,
      valor_pedagio: parseFloat(v('ci-pedagio').value) || 0,
      comprovante_pedagio: comprovanteAtual || undefined,
      observacoes: v('ci-obs').value.trim() || undefined,
    });
    v('ci-data').value = ''; v('ci-frete').value = ''; v('ci-origem').value = '';
    v('ci-destino').value = ''; v('ci-pedagio').value = ''; v('ci-obs').value = '';
    v('ci-comprovante').value = ''; document.getElementById('ci-comprovante-nome').textContent = '';
    comprovanteAtual = null;
    toast('ok', 'Rota adicionada!');
    carregarFechamentoAtual();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

async function removerItemFechamento(id) {
  if (!confirm('Remover esta rota do fechamento?')) return;
  try {
    await API.delItemFech(id);
    carregarFechamentoAtual();
  } catch (e) { toast('erro', e.message); }
}

async function enviarFechamentoAtual() {
  if (!confirm('Enviar este fechamento para análise do administrador? Depois de enviado você não poderá mais editar as rotas.')) return;
  try {
    await API.enviarFech(fechamentoAtualId);
    toast('ok', 'Fechamento enviado para análise!');
    carregarFechamentoAtual();
  } catch (e) { toast('erro', e.message); }
}

<<<<<<< HEAD
=======
// ── CARTÃO PAGBEM (motorista) ──────────────────────────────
const lPagbem = s => ({ nao_iniciado:'Não iniciado', em_analise:'Em análise', aprovado:'Aprovado', recusado:'Recusado' }[s] || s);

async function carregarPagbem() {
  const el = document.getElementById('pagbem-conteudo');
  el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    const { status_pagbem, obs_pagbem } = await API.pagbem(S.user.id);
    const etapas = ['nao_iniciado', 'em_analise', 'aprovado'];
    const idxAtual = status_pagbem === 'recusado' ? -1 : etapas.indexOf(status_pagbem);

    const passos = status_pagbem === 'recusado'
      ? `<div class="alerta erro">❌ Cadastro recusado.${obs_pagbem ? ' Motivo: ' + esc(obs_pagbem) : ' Fale com o administrador para mais detalhes.'}</div>`
      : `<div style="display:flex;align-items:center;gap:8px;margin:10px 0 16px">
          ${etapas.map((et, i) => `
            <div style="flex:1;text-align:center">
              <div style="width:28px;height:28px;border-radius:50%;margin:0 auto 6px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;
                background:${i<=idxAtual?'var(--brand-green)':'var(--surface)'};color:${i<=idxAtual?'#fff':'var(--txt-muted)'};border:1px solid ${i<=idxAtual?'var(--brand-green)':'var(--border)'}">${i<idxAtual?'✓':i+1}</div>
              <div style="font-size:11px;color:${i<=idxAtual?'var(--txt)':'var(--txt-sec)'};font-weight:${i===idxAtual?'700':'400'}">${lPagbem(et)}</div>
            </div>
            ${i < etapas.length-1 ? `<div style="flex:0 0 30px;height:2px;background:${i<idxAtual?'var(--brand-green)':'var(--border)'};margin-bottom:20px"></div>` : ''}
          `).join('')}
        </div>
        ${obs_pagbem ? `<div class="alerta ok">${esc(obs_pagbem)}</div>` : ''}`;

    el.innerHTML = `
      <span class="badge ${status_pagbem}" style="margin-bottom:14px">${lPagbem(status_pagbem)}</span>
      ${passos}
      <p style="font-size:12px;color:var(--txt-sec);margin-top:14px">O cartão PagBem é usado para receber adiantamentos e pagamentos. Em caso de dúvida sobre esse processo, fale com o administrador pela aba Dúvidas ou Feedbacks.</p>`;
  } catch (e) {
    el.innerHTML = `<div class="alerta erro">${e.message}</div>`;
  }
}

>>>>>>> c380fa9320ffd4e4daf3cdb61f1bb04574a1ed41
// ── CONTEÚDO PARA MOTORISTAS (Treinamentos / Política de Valores / Sobre a Empresa) ──
async function carregarConteudoMotorista(chave, elId, vazio) {
  const el = document.getElementById(elId);
  el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    const { valor } = await API.conteudo(chave);
    el.innerHTML = valor && valor.trim()
      ? `<div style="font-size:14px;color:var(--txt);white-space:pre-line;line-height:1.6">${esc(valor)}</div>`
      : `<p style="font-size:13px;color:var(--txt-sec)">${vazio}</p>`;
  } catch (e) {
    el.innerHTML = `<div class="alerta erro">${e.message}</div>`;
  }
}
const carregarTreinamentos     = () => carregarConteudoMotorista('treinamentos', 'treinamentos-conteudo', 'Nenhum treinamento publicado ainda.');
const carregarPoliticaValores  = () => carregarConteudoMotorista('politica_valores', 'politica-valores-conteudo', 'Nenhuma política publicada ainda.');
const carregarSobreEmpresa     = () => carregarConteudoMotorista('sobre_empresa', 'sobre-empresa-conteudo', 'Nenhum conteúdo publicado ainda.');

// ── ESPELHOS DE PAGAMENTO (motorista vê os seus) ───────────
async function carregarEspelhos() {
  const el = document.getElementById('lista-espelhos');
  if (!el) return;
  try {
    const lista = await API.espelhos();
    if (!lista.length) {
      el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Nenhum espelho de pagamento enviado ainda.</p>';
      return;
    }
    el.innerHTML = lista.map(e => `
      <div class="card">
        <div class="card-h">
          <div><div class="card-nome">📄 ${esc(e.titulo)}</div><div class="card-sub">${fData(e.criado_em)} · ${e.tamanho_kb||0} KB</div></div>
          <button class="btn ghost sm" onclick="baixarEspelho('${e.id}','${esc(e.titulo)}')">⬇️ Baixar</button>
        </div>
      </div>`).join('');
  } catch (e) {
    el.innerHTML = `<div class="alerta erro">${e.message}</div>`;
  }
}

async function baixarEspelho(id, titulo) {
  try {
    const { arquivo_pdf } = await API.espelhoArquivo(id);
    const a = document.createElement('a');
    a.href = arquivo_pdf;
    a.download = `${titulo}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (e) { toast('erro', e.message); }
}

// ── MEU FATURAMENTO (motorista) ───────────────────────────
async function carregarMeuFaturamento() {
  carregarEspelhos();
  const lista = document.getElementById('lista-meu-faturamento');
  lista.innerHTML = loading();
  pStart();
  try {
    const p = {};
    const mes = document.getElementById('mf-mes')?.value;
    if (mes) p.mes = mes;
    const { totais, registros } = await API.financeiro(p);

    document.getElementById('mf-totais').innerHTML = `
      <div class="fin-card receita"><div class="fin-label">Recebido</div><div class="fin-valor" style="color:var(--verde)">${moeda(totais.receitas)}</div></div>
      <div class="fin-card lucro"><div class="fin-label">Pendente</div><div class="fin-valor" style="color:var(--laranja)">${moeda(totais.pendentes)}</div></div>
      <div class="fin-card despesa"><div class="fin-label">Descontos</div><div class="fin-valor" style="color:var(--verm)">${moeda(totais.despesas)}</div></div>`;

    if (!registros.length) { lista.innerHTML = vazio('💰','Nenhum lançamento ainda.'); return; }
    lista.innerHTML = registros.map(r => `
      <div class="card" style="border-left-color:${r.tipo==='receita'?'var(--verde)':'var(--verm)'}">
        <div class="card-h">
          <div><div class="card-nome">${r.tipo==='receita'?'💚':'🔴'} ${esc(r.descricao)}</div><div class="card-sub">${esc(r.categoria)} · ${fData(r.data)}</div></div>
          <div style="text-align:right"><div style="font-size:17px;font-weight:800;color:${r.tipo==='receita'?'var(--verde)':'var(--verm)'}">${moeda(r.valor)}</div>
          <span class="badge ${r.status==='pago'?'pago':'pendente-b'}">${r.status}</span></div>
        </div>
      </div>`).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${e.message}</div>`; }
  finally { pEnd(); }
}
