// frontend/js/api.js — TransLog v3
const API = (() => {
  const BASE     = '/api';
  const getToken = ()  => localStorage.getItem('tl_token');
  const setToken = t   => localStorage.setItem('tl_token', t);
  const remToken = ()  => { localStorage.removeItem('tl_token'); localStorage.removeItem('tl_user'); };
  const getUser  = ()  => { try { return JSON.parse(localStorage.getItem('tl_user')); } catch { return null; } };
  const setUser  = u   => localStorage.setItem('tl_user', JSON.stringify(u));

  // Token do aparelho confiável. Fica separado do token de sessão de propósito:
  // sair do sistema NÃO deve fazer o computador esquecer que já foi verificado.
  const getDispositivo = ()  => { try { return localStorage.getItem('tl_dispositivo') || null; } catch { return null; } };
  const setDispositivo = t   => { try { localStorage.setItem('tl_dispositivo', t); } catch {} };
  const remDispositivo = ()  => { try { localStorage.removeItem('tl_dispositivo'); } catch {} };

  async function req(method, path, body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);

    const res  = await fetch(BASE + path, opts);
    const data = await res.json().catch(() => ({}));

    // Um 401 pode significar duas coisas bem diferentes:
    //   a) a sessão acabou de verdade (token expirado, conta desativada) — aí
    //      sim vale limpar e recarregar; o servidor marca isso com sessao_invalida;
    //   b) uma checagem falhou dentro de uma ação (código 2FA errado, senha
    //      atual incorreta). Antes esses casos também derrubavam a sessão e
    //      recarregavam a página, apagando o que a pessoa estava fazendo.
    if (res.status === 401) {
      if (token && data.sessao_invalida) {
        remToken(); location.reload();
        throw new Error('Sessão expirada.');
      }
      throw new Error(data.erro || 'CPF/e-mail ou senha incorretos.');
    }
    if (res.status === 403 && data.sessao_invalida) {
      remToken(); location.reload();
      throw new Error(data.erro || 'Acesso encerrado.');
    }
    if (!res.ok) {
      // O corpo do erro viaja junto: às vezes ele traz o que a tela precisa
      // para se recuperar sozinha (ex: o id da solicitação que já estava aberta).
      const err = new Error(data.erro || 'Erro ao comunicar com o servidor.');
      err.status = res.status;
      err.dados  = data;
      throw err;
    }
    return data;
  }

  return {
    getToken, setToken, remToken, getUser, setUser,
    getDispositivo, setDispositivo, remDispositivo,
    get:   (p)    => req('GET',    p),
    post:  (p, b) => req('POST',   p, b),
    put:   (p, b) => req('PUT',    p, b),
    patch: (p, b) => req('PATCH',  p, b),
    del:   (p)    => req('DELETE', p),

    // Auth
    // O token do aparelho vai junto no login: é ele que permite pular a
    // verificação em duas etapas neste navegador.
    login:       (email, senha) => req('POST', '/auth/login', { email, senha, dispositivo: getDispositivo() }),
    login2fa:    (token_parcial, codigo, lembrar = true) => req('POST', '/auth/login/2fa', { token_parcial, codigo, lembrar }),
    dispositivos:    ()   => req('GET', '/auth/dispositivos'),
    esquecerDispositivo: id => req('DELETE', `/auth/dispositivos/${id}`),
    tutorialVisto:   ()   => req('POST', '/auth/me/tutorial-visto'),
    tutorialRefazer: ()   => req('POST', '/auth/me/tutorial-refazer'),
    status2fa:   ()             => req('GET',  '/auth/2fa/status'),
    iniciar2fa:  ()             => req('POST', '/auth/2fa/iniciar'),
    ativar2fa:   codigo         => req('POST', '/auth/2fa/ativar', { codigo }),
    desativar2fa:(senha, codigo)=> req('POST', '/auth/2fa/desativar', { senha, codigo }),
    reset2fa:    (tipo, id)     => req('POST', `/auth/2fa/reset/${tipo}/${id}`),
    painelSeguranca: ()         => req('GET',  '/auth/seguranca'),
    registrar:   b              => req('POST', '/auth/registrar', b),
    esqueciSenha:b              => req('POST', '/auth/esqueci-senha', b),
    convite:     token          => req('GET',  `/auth/convite/${token}`),
    convidar:    (email, perfil, setor)=> req('POST', '/auth/convidar', { email, perfil, setor }),
    conviteMotorista:   token   => req('GET',  `/auth/convite-motorista/${token}`),
    convidarMotorista:  b       => req('POST', '/auth/convidar-motorista', b),
    convitesMotorista:  ()      => req('GET',  '/auth/convites-motorista'),
    cancelarConviteMot: id      => req('DELETE', `/auth/convites-motorista/${id}`),
    registrarMotorista: b       => req('POST', '/auth/registrar-motorista', b),
    usuarios:    ()             => req('GET',  '/auth/usuarios'),
    criarUsuario:  b            => req('POST', '/auth/usuarios', b),
    editarUsuario: (id, b)      => req('PATCH', `/auth/usuarios/${id}`, b),
    senhaUsuario:  (id, senha_nova) => req('PATCH', `/auth/usuarios/${id}/senha`, { senha_nova }),
    excluirUsuario: id          => req('DELETE', `/auth/usuarios/${id}`),
    meuPerfil:   ()             => req('GET',  '/auth/me'),
    trocarSenha: b              => req('PATCH','/auth/me/senha', b),
    msStatus:    ()             => req('GET',  '/auth/microsoft/status'),

    // Motoristas
    motoristas:      p          => req('GET',   '/motoristas?' + new URLSearchParams(p||{})),
    motorista:       id         => req('GET',   `/motoristas/${id}`),
    criarMot:        b          => req('POST',  '/motoristas', b),
    atualizarMot:    (id, b)    => req('PUT',   `/motoristas/${id}`, b),
    docsMot:         (id, b)    => req('POST',  `/motoristas/${id}/documentos`, b),
    senhaMot:        (id, b)    => req('PATCH', `/motoristas/${id}/senha`, b),

    // Dados
    veiculos:        p          => req('GET',   '/veiculos?'         + new URLSearchParams(p||{})),
    criarVei:        b          => req('POST',  '/veiculos', b),
    rotas:           p          => req('GET',   '/rotas?'            + new URLSearchParams(p||{})),
    dashboard:       ()         => req('GET',   '/rotas/dashboard'),
    criarRota:       b          => req('POST',  '/rotas', b),
    statusRota:      (id, s)    => req('PATCH', `/rotas/${id}/status`, { status: s }),
    feedbacks:       p          => req('GET',   '/feedbacks?'        + new URLSearchParams(p||{})),
    criarFb:         b          => req('POST',  '/feedbacks', b),
    statusFb:        (id, s)    => req('PATCH', `/feedbacks/${id}/status`, { status: s }),
    responderFb:     (id, resposta) => req('PATCH', `/feedbacks/${id}/resposta`, { resposta }),
    ocorrencias:     p          => req('GET',   '/ocorrencias?'      + new URLSearchParams(p||{})),
    fotoOcorrencia:  id         => req('GET',   `/ocorrencias/${id}/foto`),
    comprovanteDesconto: id     => req('GET',   `/descontos/${id}/comprovante`),
    notificacoes:    ()         => req('GET',   '/notificacoes'),
    marcarNotifLidas: ids       => req('POST',  '/notificacoes/lidas', ids ? { ids } : {}),
    hubsFirst:       ()         => req('GET',   '/hubs-first'),
    freteFirst:      tabela     => req('GET',   '/frete-first' + (tabela ? `?tabela=${tabela}` : '')),
    calcularFrete:   b          => req('POST',  '/frete-first/calcular', b),
    criarOcor:       b          => req('POST',  '/ocorrencias', b),
    statusOcor:      (id, s)    => req('PATCH', `/ocorrencias/${id}/status`, { status: s }),
    responderOcor:   (id, resposta) => req('PATCH', `/ocorrencias/${id}/resposta`, { resposta }),
    tabela:          p          => req('GET',   '/tabela-valores?'   + new URLSearchParams(p||{})),
    criarTabela:     b          => req('POST',  '/tabela-valores', b),
    delTabela:       id         => req('DELETE',`/tabela-valores/${id}`),
    financeiro:      p          => req('GET',   '/financeiro?'       + new URLSearchParams(p||{})),
    criarFin:        b          => req('POST',  '/financeiro', b),
    statusFin:       (id, s)    => req('PATCH', `/financeiro/${id}/status`, { status: s }),
    delFin:          id         => req('DELETE',`/financeiro/${id}`),
    getCfg:          ()         => req('GET',   '/config'),
    salvarCfg:       b          => req('POST',  '/config', b),
    testarWpp:       tel        => req('POST',  '/config/testar-whatsapp', { telefone: tel }),

    // Operação
    perfilOperacao:  p          => req('GET',   '/operacao/perfil?' + new URLSearchParams(p||{})),
    salvarPerfilOp:  b          => req('POST',  '/operacao/perfil', b),
    diarias:         p          => req('GET',   '/operacao/diarias?' + new URLSearchParams(p||{})),
    salvarDiarias:   b          => req('POST',  '/operacao/diarias', b),

    // Operações (Last/First/XD)
    operacoes:       ()         => req('GET',   '/operacoes'),
    minhaOperacao:   ()         => req('GET',   '/operacoes/minha'),
    atualizarOperacao: (id,b)   => req('PATCH', `/operacoes/${id}`, b),
    criarValorOp:    (id,b)     => req('POST',  `/operacoes/${id}/valores`, b),
    atualizarValorOp:(id,b)     => req('PATCH', `/operacoes/valores/${id}`, b),
    delValorOp:      id         => req('DELETE',`/operacoes/valores/${id}`),

    // Conteúdo editável (Treinamentos, Política de Valores, Sobre a Empresa)
    conteudo:        chave      => req('GET',   `/conteudo/${chave}`),
    salvarConteudo:  (chave,b)  => req('PATCH', `/conteudo/${chave}`, b),

    // Fechamentos (calculadora → aprovação)
    fechamentos:     p          => req('GET',   '/fechamentos?' + new URLSearchParams(p||{})),
    periodoFech:     (id,b)     => req('PATCH', `/fechamentos/${id}/periodo`, b),
    meusFechamentos: ()         => req('GET',   '/fechamentos/meus'),
    fechamento:      id         => req('GET',   `/fechamentos/${id}`),
    criarFechamento: b          => req('POST',  '/fechamentos', b),
    apagarFechamento: id        => req('DELETE',`/fechamentos/${id}`),
    importarRotas:   (id,b)     => req('POST',  `/fechamentos/${id}/importar`, b),
    addItemFech:     (id,b)     => req('POST',  `/fechamentos/${id}/itens`, b),
    editarItemFech:  (id,b)     => req('PATCH', `/fechamentos/itens/${id}`, b),
    delItemFech:     id         => req('DELETE',`/fechamentos/itens/${id}`),
    enviarFech:      id         => req('POST',  `/fechamentos/${id}/enviar`),
    conferirFech:    id         => req('POST',  `/fechamentos/${id}/conferir`),
    contestarFech:   (id,b)     => req('POST',  `/fechamentos/${id}/contestar`, b),
    responderAjuste: (id,b)     => req('PATCH', `/fechamentos/ajustes/${id}`, b),
    statusFech:      (id,b)     => req('PATCH', `/fechamentos/${id}/status`, b),
    // Indique e ganhe
    minhasIndicacoes: ()        => req('GET',   '/indicacoes/minhas'),
    indicacoes:      p          => req('GET',   '/indicacoes?' + new URLSearchParams(p||{})),
    criarIndicacao:  b          => req('POST',  '/indicacoes', b),
    atualizarIndicacao: (id,b)  => req('PATCH', `/indicacoes/${id}`, b),
    valorIndicacao:  ()         => req('GET',   '/indicacoes-valor'),
    salvarValorIndicacao: valor => req('PATCH', '/indicacoes-valor', { valor }),
    validarIndicacao: codigo    => req('GET',   `/indicacoes/validar/${encodeURIComponent(codigo)}`),

    anexarComprovante: (id,b)   => req('POST',  `/fechamentos/${id}/anexos`, b),
    anexoFech:       id         => req('GET',   `/fechamentos/anexos/${id}`),
    removerAnexoFech: id        => req('DELETE',`/fechamentos/anexos/${id}`),

    // Descontos do cooperado
    descontos:       p          => req('GET',   '/descontos?' + new URLSearchParams(p||{})),
    criarDesconto:   b          => req('POST',  '/descontos', b),
    editarDesconto:  (id,b)     => req('PATCH', `/descontos/${id}`, b),
    contestarDesconto: (id, contestacao) => req('POST', `/descontos/${id}/contestar`, { contestacao }),
    responderDesconto: (id,b)   => req('PATCH', `/descontos/${id}/responder`, b),

    // Cartões (status de envio/análise)
    meuCartao:       id         => req('GET',   `/motoristas/${id}/cartao`),
    atualizarCartao: (id,b)     => req('PATCH', `/motoristas/${id}/cartao`, b),
    confirmarCartao: (id,foto)  => req('PATCH', `/motoristas/${id}/cartao/confirmar`, { foto }),
    cartoes:         p          => req('GET',   '/cartoes?' + new URLSearchParams(p||{})),
    enviarFotoTreinamentoLogistic: (id,foto) => req('PATCH', `/motoristas/${id}/treinamento-logistic`, { foto }),
    avaliarTreinoLogistic: (id, status, observacao) => req('PATCH', `/motoristas/${id}/treinamento-logistic/avaliar`, { status, observacao }),
    avaliarFotoCartao:     (id, status, observacao) => req('PATCH', `/motoristas/${id}/cartao/avaliar`, { status, observacao }),
    progressoTreinamento:     ()   => req('GET',  '/treinamentos/progresso'),
    marcarModuloVisto:        (modulo_id) => req('POST', '/treinamentos/progresso', { modulo_id }),
    progressoTreinamentoTodos: ()  => req('GET',  '/treinamentos/progresso-todos'),
    exportarMotoristas: async () => {
      const token = getToken();
      const res = await fetch(BASE + '/motoristas/exportar', { headers: token ? { 'Authorization': `Bearer ${token}` } : {} });
      if (!res.ok) throw new Error('Erro ao exportar.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `motoristas_${new Date().toISOString().slice(0,10)}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    },

    // Espelhos de pagamento (PDF)
    espelhos:        p          => req('GET',   '/espelhos?' + new URLSearchParams(p||{})),
    espelhoArquivo:  id         => req('GET',   `/espelhos/${id}/arquivo`),
    enviarEspelho:   b          => req('POST',  '/espelhos', b),
    delEspelho:      id         => req('DELETE',`/espelhos/${id}`),

    // CEP — consultado pelo nosso servidor, que fala com o ViaCEP
    cep: c => req('GET', `/cep/${String(c || '').replace(/\D/g, '')}`),
  };
})();
