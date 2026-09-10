import type { NomeIcone } from '@/components/layout/Icone';

/**
 * O tutorial guiado — "Como usar o sistema".
 *
 * Os textos vieram do app.js sem mudar uma palavra: são a explicação que a
 * empresa escreveu para quem chega. `{TOTAL}` é trocado pelo número de passos
 * na hora de mostrar, porque a sequência muda com o perfil e as permissões.
 *
 * A marcação é só `<strong>` e `<br>` — o `TextoRico` desenha os dois sem
 * precisar injetar HTML na página.
 */

export interface PassoTutorial {
  icone: NomeIcone;
  titulo: string;
  texto: string;
  dica?: string;
}

export const TUTORIAL: Record<string, PassoTutorial> = {
  // ── Passos comuns de quem trabalha na empresa ───────────
  boasVindas: {
    icone: 'hand',
    titulo: 'Bem-vindo ao TransLog',
    texto: 'Este é o sistema de gestão de motoristas agregados da <strong>imediato nexway</strong>. Em poucos minutos você vai saber onde fica cada coisa. São <strong>{TOTAL} telas rápidas</strong> — dá para pular e rever depois pelo menu.',
    dica: 'Pode voltar a este tutorial quando quiser, em "Como usar o sistema", no fim do menu lateral.',
  },
  dashboard: {
    icone: 'layout-dashboard',
    titulo: 'Dashboard: o resumo do dia',
    texto: 'Os quatro cartões do topo mostram quantos motoristas estão <strong>ativos no Last</strong>, no <strong>First</strong>, quantos aguardam aprovação e quantos estão inativos. Clique em qualquer cartão para ir direto à lista já filtrada.<br><br> Logo abaixo ficam os motoristas ativos separados por operação, cada um com as pendências dele.',
    dica: 'As etiquetas coloridas apontam o que precisa de ação: treinamento incompleto, pagamento aguardando aprovação e ocorrência aberta.',
  },
  motoristas: {
    icone: 'users',
    titulo: 'Motoristas: o cadastro',
    texto: 'O jeito rápido é <strong>Convidar motorista</strong>: gere o link, mande no WhatsApp e o próprio motorista preenche a ficha dele — CPF, telefone, CNH e a senha que vai usar. O link vale 7 dias e serve para um cadastro só.<br><br> Se preferir cadastrar você mesmo, o botão <strong>Cadastro manual</strong> abre a ficha completa. Nos dois caminhos o sistema confere <strong>CPF, CNH, telefone e e-mail</strong>, e o <strong>CEP preenche o endereço sozinho</strong>.',
    dica: 'Quem se cadastra pelo link entra como PENDENTE. Aprovar continua sendo decisão de vocês — o link cadastra, não aprova. No First, lembre de definir o HUB: é ele que decide de qual tabela de frete sai o pagamento.',
  },
  rotas: {
    icone: 'map',
    titulo: 'Rotas e Veículos',
    texto: 'Em <strong>Veículos</strong> ficam os caminhões vinculados a cada motorista, com placa, modelo e tipo de carroceria.<br><br> Em <strong>Rotas</strong> você programa as viagens, acompanha o que está em trânsito e marca o que já foi entregue.',
  },
  prospeccao: {
    icone: 'target',
    titulo: 'Prospecção',
    texto: 'Área nova, reservada para a <strong>captação de novos agregados</strong>. Ela vai receber o cadastro de leads, o funil de captação e a integração com o <strong>BI da empresa</strong>.<br><br> Por enquanto ela mostra quais indicadores estão previstos e onde o painel vai aparecer.',
    dica: 'Os números aparecem em branco de propósito: nada de dado inventado até a integração estar ligada.',
  },
  financeiro: {
    icone: 'wallet',
    titulo: 'Financeiro e Fechamentos',
    texto: 'É aqui que o faturamento nasce. O caminho é:<br><br> <strong>1. Novo faturamento</strong> — escolha o motorista e o período (a quinzena sai sozinha).<br> <strong>2. Importe a planilha</strong> da operação com as rotas: rota, data, KM, paradas, frete, pedágio, dom/feriado. Aceita .csv e .xlsx.<br> <strong>3. Envie ao motorista</strong> — ele recebe o aviso e confere.<br> <strong>4. Se ele contestar</strong>, os ajustes chegam aqui para você aceitar ou recusar, um por um. Aceitar corrige o valor da rota na hora.<br> <strong>5. Aprove e marque como pago.</strong><br><br> As abas <strong>Last</strong> e <strong>First</strong> separam as duas operações, que se pagam por contas diferentes. Na mesma tela ficam os <strong>descontos</strong>.',
    dica: 'A importação confere a planilha inteira antes de gravar: se uma linha estiver errada, nada entra e o sistema diz qual é. Depois de enviado ao motorista, as rotas não podem mais ser alteradas.',
  },
  operacoes: {
    icone: 'briefcase',
    titulo: 'Operações e Tabela de Valores',
    texto: 'Em <strong>Operações</strong> você define horários, regras e local de cada CD, além do texto que os motoristas veem em Treinamentos, Política de Valores e Sobre a Empresa.<br><br> A <strong>Tabela de Valores</strong> guarda quanto se paga por região e perfil de veículo.',
  },
  acompanhamento: {
    icone: 'graduation-cap',
    titulo: 'Treinamentos, Cartões e Feedbacks',
    texto: '<strong>Treinamentos</strong> mostra quanto de cada módulo o motorista já concluiu.<br> <strong>Cartões</strong> acompanha o envio e a ativação do cartão de pagamento.<br> <strong>Feedbacks</strong> reúne elogios, reclamações e ocorrências — e é por ali que você responde ao motorista.',
    dica: 'A ocorrência aberta também aparece como etiqueta no card do motorista, para não passar batido.',
  },
  seguranca: {
    icone: 'shield-check',
    titulo: 'Sua conta e a segurança',
    texto: 'Em <strong>Configurações</strong> você ativa a <strong>verificação em duas etapas</strong>: além da senha, o sistema passa a pedir um código de 6 dígitos do seu celular.<br><br> Marcando "não pedir de novo neste computador", o código só volta a ser solicitado se você trocar de aparelho ou de rede.',
    dica: 'CPF e CNH aparecem mascarados para quem não é administrador. É proposital: cada perfil vê só o necessário.',
  },
  admin: {
    icone: 'user-cog',
    titulo: 'Administração (só para você)',
    texto: 'Em Configurações você <strong>cadastra usuários</strong> definindo função e senha inicial, redefine senha, desativa contas e desliga a verificação em duas etapas de quem perdeu o celular.<br><br> O painel de <strong>Segurança do sistema</strong> registra quem viu ou alterou dado sensível — inclusive quem exportou a planilha de motoristas.',
  },
  fim: {
    icone: 'check-circle-2',
    titulo: 'É isso. Bom trabalho!',
    texto: 'Você já sabe onde fica cada coisa. Se ficar em dúvida, o botão <strong>"Como usar o sistema"</strong> no fim do menu traz este tutorial de volta.',
  },

  // ── Passos do motorista ─────────────────────────────────
  motBoasVindas: {
    icone: 'hand',
    titulo: 'Bem-vindo ao TransLog',
    texto: 'Este é o aplicativo da <strong>imediato nexway</strong> para você, motorista agregado. Aqui você acompanha suas rotas, seus pagamentos e seus treinamentos.<br><br> São <strong>{TOTAL} telas rápidas</strong> para você conhecer tudo.',
  },
  motAtalhos: {
    icone: 'layout-dashboard',
    titulo: 'Sua tela inicial',
    texto: 'A tela inicial tem atalhos para o que você mais usa: valores das rotas, suas rotas, faturamento, ocorrências, sua operação e seus dados.<br><br> O botão <strong>verde no canto</strong> abre os atalhos rápidos de qualquer tela.<br><br> O <strong>sininho 🔔</strong> no topo avisa o que aconteceu com as suas solicitações: quando entram em análise, quando são aprovadas ou reprovadas — e, se reprovadas, o motivo.',
  },
  motPagamento: {
    icone: 'banknote',
    titulo: 'Meu Faturamento',
    texto: 'Quem monta o fechamento é o <strong>financeiro</strong>. Quando ficar pronto, ele chega em <strong>Meu Faturamento</strong> e o sininho 🔔 avisa você.<br><br> Abra e <strong>confira rota por rota</strong>: data, KM, paradas, frete, pedágio e dom/feriado. Se estiver tudo certo, toque em <strong>"Está tudo certo"</strong>.<br><br> Se algo estiver diferente, use <strong>"Tenho uma divergência"</strong>: para cada rota você informa o valor que acha correto e o motivo. O financeiro analisa cada ponto e responde — aceitando ou explicando por que não.<br><br> Na mesma tela ficam os <strong>descontos</strong> e os <strong>espelhos de pagamento</strong>.',
    dica: 'Todo valor que você ajustar precisa de um motivo escrito — é o que o financeiro lê para decidir. Não concordou com um desconto? O botão "Não concordo" abre a contestação.',
  },
  motOperacao: {
    icone: 'route',
    titulo: 'Minha Operação e Cartões',
    texto: '<strong>Minha Operação</strong> mostra o horário, o local e as regras do seu CD, além do valor da sua diária.<br><br> Em <strong>Cartões</strong> você acompanha o envio do cartão de pagamento e confirma o recebimento com uma foto.',
  },
  motTreinamento: {
    icone: 'graduation-cap',
    titulo: 'Treinamentos, Ocorrências e Feedbacks',
    texto: 'Os <strong>Treinamentos</strong> são obrigatórios: cinco módulos sobre início de operação, EPIs, pátio seguro, PNR e extravios. A empresa acompanha seu progresso.<br><br> <strong>Ocorrências</strong> é para problema que aconteceu <strong>na rota</strong> — atraso, avaria, acidente, problema com a carga ou com o veículo. Dá para anexar foto.<br><br> <strong>Feedbacks</strong> é para o que você acha do serviço: elogio, reclamação ou sugestão.',
    dica: 'Em Dúvidas você encontra as respostas sobre datas de pagamento, adiantamento e documentação — inclusive por que rotas SPOT e SDD caem em dias diferentes.',
  },
  motSeguranca: {
    icone: 'shield-check',
    titulo: 'Sua conta',
    texto: 'Em <strong>Configurações</strong> você mantém CNH, veículo e endereço atualizados, troca a senha e ativa a <strong>verificação em duas etapas</strong> — uma proteção a mais para os seus dados de pagamento.',
    dica: 'Esqueceu a senha? Na tela de login dá para redefinir com CPF + telefone cadastrados.',
  },
};

