// backend/db/schema.js
// Cria todas as tabelas no PostgreSQL se não existirem
const { pool } = require('./index');

const POLITICA_VALORES = `POLÍTICA DE VALORES — OPERAÇÃO LAST (MERCADO LIVRE)

Esta política se aplica a todas as operações Last. Os valores específicos de cada CD (fixo mensal e diária) estão na aba "Minha Operação".


COMO FUNCIONA O FLUXO DE PAGAMENTO

1. Execução das rotas — você realiza as entregas conforme programação e escala da operação.
2. Fechamento mensal — as viagens são consolidadas de acordo com o período de fechamento.
3. Emissão de contrato — relatórios de entregas e indicadores são gerados e validados pela operação.
4. Pagamento no cartão — o pagamento é realizado no cartão corporativo, conforme calendário.
5. Adiantamento (opcional) — é possível solicitar até 80% do valor a receber, semanalmente.
6. Continuidade da operação — com o pagamento realizado, você segue na operação conforme sua escala.


CALENDÁRIO DE PAGAMENTO (FECHAMENTO QUINZENAL)

• Viagens do dia 01 a 15 → recebimento no dia 05 do mês seguinte
• Viagens do dia 16 a 31 → recebimento no dia 20 do mês seguinte
• Sem adiantamento semanal solicitado, o pagamento é feito integralmente na data de fechamento correspondente ao período das viagens.


ADIANTAMENTO SEMANAL (OPCIONAL)

• Até 80% do valor a receber, mediante análise e liberação.
• Solicitação opcional, de acordo com o perfil do parceiro.
• Ajuda no fluxo de caixa para o dia a dia.
• Os 20% restantes ficam retidos e são pagos no fechamento (dia 5 ou dia 20, conforme o período das viagens).


FORMA DE PAGAMENTO

Pagamento via cartão corporativo. O cadastro do cartão é feito durante o processo de admissão — em caso de dúvida sobre esse cadastro, fale com o time de Gestão do Imediato Nexway.


PESSOA FÍSICA x PESSOA JURÍDICA

• Pessoa Física (PF): incide desconto de aproximadamente 3% referente a SEST/SENAT sobre o valor bruto a receber.
• Pessoa Jurídica (PJ): sem esse desconto — é necessário apresentar Cadastro de Contribuintes de ICMS no ato do cadastro.


REGRAS GERAIS

• Pedágios: todos os pedágios das rotas são pagos à parte, não saem do valor fixo.
• Faltas: em caso de não realizar a entrega no dia da escala, o valor da diária correspondente será descontado.
• Meta de sucesso (SLA): é obrigatório realizar no mínimo 90% das entregas da rota. O não cumprimento pode gerar desconto no valor da diária por insucesso nas entregas.


DOCUMENTAÇÃO NECESSÁRIA PARA CADASTRO

• CNH do proprietário e do motorista (necessário exercer atividade remunerada)
• Ajudantes: RG/CPF ou CNH
• CNH nas categorias C, D ou E: exame toxicológico atualizado (obrigatório)
• CRLV com exercício do ano atual
• ANTT e extrato — veja aviso importante abaixo
• Comprovante de residência
• PIS do proprietário e do motorista
• RG, frente e verso
• Pessoa Jurídica: Cadastro de Contribuintes de ICMS
• Veículos até 20 anos de fabricação


AVISO IMPORTANTE — ANTT (RNTRC)

O Imediato Nexway não realiza pagamento sem vínculo na ANTT. O registro (RNTRC) é obrigatório para todo veículo de carga com capacidade útil igual ou superior a 500 kg, e para o condutor que trabalha no transporte de carga.

Em caso de venda ou troca do veículo, ou alteração para placa Mercosul, contate nossa equipe imediatamente para as orientações necessárias de movimentação de cadastro e registro na ANTT.


Valores e regras podem ser atualizados conforme a política de cada operação. Em caso de dúvidas, fale com o time de Gestão do Imediato Nexway.`;

const TREINAMENTOS = `TREINAMENTOS — LAST MILE IMEDIATO NEXWAY


1. INÍCIO DE OPERAÇÃO — LOGIN E ENTRADA NO CD

Login na rota
Para iniciar a rota é preciso fazer o login no dia da rota — esse login pode ser feito de casa.
Sempre clicar em "Brasil" → clicar em "Entrar" → digitar o e-mail → digitar a senha (a mesma conta do Mercado Livre).

Iniciando a rota
No app, clique em "Iniciar nova rota" → "Inserir placa de carreta" → digite a placa e clique em "Seguinte".

Entrada no CD
Para a entrada no CD é preciso ter feito o login e mostrar a CNH para confirmação. Após a entrada, espere no bolsão até ser chamado pelo Dispacher.
Quando chamado, mostre o QR de identificação: clique em "Mais" → "Minha identificação" → mostre o QR code na entrada do armazém e siga até a vaga destinada.

O que é o "TMC"?
TMC = Tempo Médio de Carregamento: o tempo que temos para realizar a conferência e o carregamento da carga. São 30 minutos para isso.
Os CDs têm um fluxo de circulação para facilitar o deslocamento dentro do armazém, com vagas pré-estabelecidas. Ao enviar o romaneio da rota, também enviamos o nome da rota e a sua vaga de carregamento — aguarde o Dispacher chamá-lo. O TMC conta a partir da entrada no armazém até a saída dele.

Passo a passo do carregamento
• Ao estacionar na vaga, trave a roda com o trava-rodas do local e deixe a chave em cima do para-brisa, do lado de fora do veículo.
• Inicie a conferência da carga bipando o QRcode da gaiola — confira que é a mesma rota informada pelo Dispacher.
• Após bipar, conte a quantidade de pacotes e digite no aplicativo. Se a quantidade bater, a rota inicia. Se não bater, o app aponta erro e é necessário fazer uma "Aduana" — um funcionário do Mercado Livre bipa pacote por pacote para conferir.
• Com a rota correta, é só iniciar as entregas.


2. EPIs OBRIGATÓRIOS

Uso obrigatório:
• Proteção de mão — luva de segurança
• Proteção de pé — calçado de segurança
• Proteção de cabeça — casquete (quando aplicável)
• Visibilidade — colete de alta visibilidade

Acessórios e itens PROIBIDOS (risco de enroscar em carrocerias, pacotes ou paleteiras, causando cortes, fraturas ou mutilações):
• Anéis e joias
• Brincos, piercings e adornos de corpo — proibido o uso visível de qualquer adereço de orelha, nariz, lábios ou outro local onde o enroscamento seja um risco
• Bonés comuns — apenas no formato de casquete, para segurança em caso de queda de pacotes
• Colete em X — risco de enroscar em veículos em movimento, causando queda ou atropelamento


3. PÁTIO SEGURO — ACESSO ÀS OPERAÇÕES

O que fazer:
• Utilize os EPIs obrigatórios: calçado de segurança, colete, capa de chuva e calça com refletivo
• Circule somente nas áreas destinadas a pedestres ou à sua atividade
• Pratique o "ver e ser visto"
• Respeite a velocidade de 10 km/h
• Respeite todos os sinais e instruções de segurança
• Toque a buzina ao sair com o veículo da vaga
• Ao entrar no CD (MELI), ligue o pisca-alerta
• Realize engate e desengate conforme o procedimento padrão
• Ao estacionar o caminhão, sempre utilize o calço de rodas
• Desligue o veículo uma vez estacionado e puxe o freio de mão
• Antes de movimentar o veículo, realize um check 360°

O que NÃO fazer:
• Não fique de costas para o fluxo de veículos
• Não use celular ou tablet enquanto caminha, nem fora da área permitida
• Não circule entre os caminhões
• Não auxilie os motoristas durante a manobra do veículo
• Não pare o veículo fora das vagas demarcadas
• Não conduza sem utilizar o cinto de segurança
• Nunca deixe de utilizar a iluminação do veículo (farol, seta e lanternas)
• Proibida a realização de manutenções mecânicas nos pátios
• Nunca movimente o veículo sem estar atento e olhando para frente

Regras específicas para motoristas:
• Fique atento ao acessar os sites — pode haver pessoas distraídas transitando
• Ao manobrar, certifique-se de que não há ninguém nos pontos cegos do veículo
• Proibido utilizar o celular enquanto dirige, mesmo em distâncias curtas e baixa velocidade
• Circule somente em locais autorizados, respeitando as faixas de pedestres
• Uso obrigatório do cinto de segurança enquanto o veículo estiver em movimento
• Respeite as velocidades e regras de condução indicadas
• Proibido efetuar manobras de risco, reparos mecânicos e transferência de carga entre baterias
• Mantenha o pisca-alerta e a lanterna ligados enquanto o veículo estiver em movimento; desligue ao estacionar e ligue novamente ao sair
• Visitantes e ajudantes devem permanecer dentro do veículo quando o site não tiver sala para motoristas
• Mantenha distância segura do veículo da frente para evitar colisão
• Nem todos os sites têm sinalizações iguais — redobre a atenção ao acessar cada pátio


4. PNR — "PAGUEI E NÃO RECEBI"

Conceito
PNR é a reclamação que o cliente abre alegando que não recebeu o pacote, apesar da notificação de que ele foi entregue. PNR causa insatisfação do cliente e pode gerar desconto para o motorista.

Como evitar — situações que geram PNR:
• Não preencha os dados de quem recebeu com seus próprios dados pessoais ou com documentos fictícios. Isso pode gerar desconto automático da PNR, e o comprador pode se aproveitar da situação para alegar fraude mesmo tendo recebido o pacote.
• Ao entregar para empresas, não realize a baixa automática do app — ela repetiria o nome de quem está cadastrado como comprador. O correto é solicitar à recepção/portaria/segurança o nome e sobrenome completos + um documento válido de quem está recebendo, para identificação correta.
• Em caso de falha na entrega, abra um insucesso e não fique com o pacote para entregar em outro dia — o comprador recebe o aviso de entrega e, sem ter recebido o pacote, pode abrir uma reclamação. Nesses casos o CX pode reembolsar automaticamente o comprador, e mesmo que você entregue depois ou devolva o pacote na base, ainda sofrerá o desconto da PNR.


5. EXTRAVIOS E BPP (POTENCIAL EXTRAVIO)

• O potencial extravio (BPP) é atualizado diariamente, visando um tratamento rápido para que não haja desconto.
• O envio é feito para motoristas/proprietários quando há algum potencial de encontrar o pacote ou entender o que houve com ele.
• As informações enviadas incluem: número do pacote, descrição do produto, CD de descarga, valor do produto em R$, nome do seller e data da coleta — é essencial responder rápido para evitar descontos, já que a responsabilidade do motorista é garantir a coleta e entrega até um HUB.`;

const SOBRE_EMPRESA = `IMEDIATO NEXWAY


NOSSA HISTÓRIA

A jornada da Imediato Nexway é pautada pelo empreendedorismo, inovação logística e relacionamentos de confiança construídos ao longo de décadas.


1977 — A FUNDAÇÃO E O PROÁLCOOL

O fundador Roberto Zampini deixou seu cargo de Gerente Regional em uma empresa de transportes para iniciar seu próprio negócio em Sertãozinho-SP. Com apenas 2 caminhões, aproveitou o incentivo governamental do Proálcool para realizar o transporte de equipamentos pesados para a expansão das Usinas de Açúcar e Álcool.

Consolidação no setor sucroalcooleiro
Com a expansão da frota e da equipe, a empresa passou a atender diretamente as Usinas, realizando o transporte de açúcar para o Porto de Santos e para indústrias alimentícias. Na mesma época, os filhos do fundador ingressaram na operação.

Anos 90 — Transição e grande parceria
Ocorreu a transição na liderança para Beto Zampini, filho mais velho. O período marcou o início de uma longa e sólida parceria com a Brahma (atual Ambev), realizando o transporte de bebidas das fábricas para os Centros de Distribuição.

2022 — 45 anos e a nova era (Imediato Nexway)
Ao completar 45 anos, a empresa realizou uma parceria estratégica com a Nexway (braço de inovação tecnológica da Ambev). A união deu origem à marca Imediato Nexway, consolidando uma logística colaborativa e tornando-se referência em tecnologia, segurança, qualidade e gestão.


PROPÓSITO

Servir com Paixão, conectando caminhos, pessoas e sonhos.


MISSÃO

Gerar valor para os clientes e parceiros através de serviços e soluções logísticas inovadoras e com excelência.


VISÃO

Ser reconhecida como uma plataforma logística, contribuindo com o desenvolvimento do ecossistema, entregando a melhor experiência para os clientes.


#SOUIN — NOSSA IDENTIDADE

Nossa jornada é feita por pessoas que vivem nosso propósito diariamente. #SOUIN significa fazer parte e reflete o que nos une para compartilhar caminhos e atingir sonhos. Promovemos ambientes informais, leves e descontraídos, acreditando no trabalho em equipe, na simplicidade, na objetividade e na ação rápida para gerar oportunidades de crescimento para todos.


NOSSOS VALORES

• Respeito à Vida — a segurança é inegociável em todas as nossas operações.
• Foco no Cliente — o cliente é a razão da nossa existência.
• Nossa Gente — essencial, faz a diferença e impulsiona os resultados.
• Rentabilidade — vital para a sustentabilidade e crescimento do nosso negócio.
• Ética — fazemos o certo do jeito certo, sem atalhos.
• Simplicidade — respeito e simplicidade são a nossa essência.
• Inovação — inovar para fazer mais e melhor continuamente.
• Autonomia — autonomia acompanhada de responsabilidade.
• Sustentabilidade — compromisso e visão voltados para o longo prazo.`;


async function initSchema() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Na Vercel várias instâncias sobem juntas depois de um deploy, e cada uma
    // chamaria initSchema ao mesmo tempo. A trava faz a segunda esperar a
    // primeira terminar — e aí tudo é IF NOT EXISTS e passa direto — em vez de
    // duas transações disputando os mesmos ALTER TABLE.
    await client.query('SELECT pg_advisory_xact_lock(7300110)');

    // Usuários do sistema (admins e operadores)
    await client.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nome        TEXT NOT NULL,
        email       TEXT NOT NULL UNIQUE,
        senha_hash  TEXT NOT NULL,
        perfil      TEXT NOT NULL DEFAULT 'operador'
                      CHECK(perfil IN ('admin','operador')),
        ativo       BOOLEAN NOT NULL DEFAULT true,
        criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        ultimo_login TIMESTAMPTZ
      )
    `);

    // Convites para novos usuários
    await client.query(`
      CREATE TABLE IF NOT EXISTS convites (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email       TEXT NOT NULL,
        token       TEXT NOT NULL UNIQUE,
        perfil      TEXT NOT NULL DEFAULT 'operador',
        usado       BOOLEAN NOT NULL DEFAULT false,
        expira_em   TIMESTAMPTZ NOT NULL,
        criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Motoristas
    await client.query(`
      CREATE TABLE IF NOT EXISTS motoristas (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nome            TEXT NOT NULL,
        cpf             TEXT NOT NULL UNIQUE,
        telefone        TEXT NOT NULL,
        email           TEXT UNIQUE,
        cidade_base     TEXT NOT NULL,
        cep             TEXT,
        endereco        TEXT,
        senha_hash      TEXT,
        status          TEXT NOT NULL DEFAULT 'pendente'
                          CHECK(status IN ('pendente','aprovado','suspenso','inativo')),
        criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Migração aditiva — garante as colunas em bancos já existentes
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS cep TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS endereco TEXT`);

    // Documentos do motorista
    await client.query(`
      CREATE TABLE IF NOT EXISTS documentos (
        id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista          UUID NOT NULL UNIQUE REFERENCES motoristas(id) ON DELETE CASCADE,
        numero_cnh            TEXT NOT NULL,
        categoria_cnh         TEXT NOT NULL DEFAULT 'C',
        validade_cnh          DATE NOT NULL,
        validade_toxicologico DATE,
        criado_em             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em         TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Veículos
    await client.query(`
      CREATE TABLE IF NOT EXISTS veiculos (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista    UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        placa           TEXT NOT NULL UNIQUE,
        modelo          TEXT NOT NULL,
        ano             INT,
        tipo_veiculo    TEXT NOT NULL
                          CHECK(tipo_veiculo IN ('caminhao','carreta','bitruck','van','utilitario','outros')),
        tipo_carroceria TEXT NOT NULL
                          CHECK(tipo_carroceria IN ('bau','sider','grade_baixa','frigorifico','graneleiro','porta_carro','outros')),
        ativo           BOOLEAN NOT NULL DEFAULT true,
        criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Rotas / viagens
    await client.query(`
      CREATE TABLE IF NOT EXISTS rotas (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista  UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        id_veiculo    UUID REFERENCES veiculos(id),
        data_viagem   DATE NOT NULL,
        origem        TEXT NOT NULL,
        destino       TEXT NOT NULL,
        regiao        TEXT,
        distancia_km  NUMERIC(10,2),
        status        TEXT NOT NULL DEFAULT 'agendada'
                        CHECK(status IN ('agendada','em_transito','entregue','cancelada')),
        valor_frete   NUMERIC(12,2) NOT NULL DEFAULT 0,
        observacoes   TEXT,
        criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Feedbacks/ocorrências
    await client.query(`
      CREATE TABLE IF NOT EXISTS feedbacks (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista  UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        tipo          TEXT NOT NULL
                        CHECK(tipo IN ('elogio','reclamacao','sugestao','ocorrencia')),
        mensagem      TEXT NOT NULL,
        status        TEXT NOT NULL DEFAULT 'aberto'
                        CHECK(status IN ('aberto','em_analise','resolvido')),
        criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS resposta TEXT`);
    await client.query(`ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS respondido_em TIMESTAMPTZ`);

    // Tabela de valores de frete
    await client.query(`
      CREATE TABLE IF NOT EXISTS tabela_valores (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tipo_veiculo    TEXT NOT NULL,
        tipo_carroceria TEXT,
        regiao          TEXT NOT NULL,
        valor_base      NUMERIC(12,2) NOT NULL,
        valor_por_km    NUMERIC(8,4),
        descricao       TEXT,
        ativo           BOOLEAN NOT NULL DEFAULT true,
        criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Metas dos motoristas
    await client.query(`
      CREATE TABLE IF NOT EXISTS metas (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista  UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        titulo        TEXT NOT NULL,
        tipo          TEXT NOT NULL CHECK(tipo IN ('rotas','frete','km','entregas')),
        valor_meta    NUMERIC(12,2) NOT NULL,
        valor_atual   NUMERIC(12,2) NOT NULL DEFAULT 0,
        mes_ref       CHAR(7) NOT NULL,
        status        TEXT NOT NULL DEFAULT 'em_andamento'
                        CHECK(status IN ('em_andamento','atingida','nao_atingida')),
        criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Financeiro
    await client.query(`
      CREATE TABLE IF NOT EXISTS financeiro (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tipo          TEXT NOT NULL CHECK(tipo IN ('receita','despesa')),
        categoria     TEXT NOT NULL,
        descricao     TEXT NOT NULL,
        valor         NUMERIC(12,2) NOT NULL,
        data          DATE NOT NULL,
        id_motorista  UUID REFERENCES motoristas(id),
        status        TEXT NOT NULL DEFAULT 'pendente'
                        CHECK(status IN ('pendente','pago','cancelado')),
        criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Configurações do sistema (WhatsApp etc.)
    await client.query(`
      CREATE TABLE IF NOT EXISTS config (
        chave         TEXT PRIMARY KEY,
        valor         TEXT NOT NULL,
        atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);


    // Perfil de operação do motorista (Mercado Livre)
    await client.query(`
      CREATE TABLE IF NOT EXISTS operacao_perfil (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista    UUID NOT NULL UNIQUE REFERENCES motoristas(id) ON DELETE CASCADE,
        tipo_veiculo    TEXT,
        valor_diaria    NUMERIC(10,2) NOT NULL DEFAULT 0,
        turno           TEXT CHECK(turno IN ('manha','tarde','ambos')),
        criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Registro de diárias por mês
    await client.query(`
      CREATE TABLE IF NOT EXISTS operacao_diarias (
        id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista     UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        mes_ref          CHAR(7) NOT NULL,
        dias_trabalhados INT NOT NULL DEFAULT 0,
        valor_diaria     NUMERIC(10,2) NOT NULL DEFAULT 0,
        total_bruto      NUMERIC(12,2) NOT NULL DEFAULT 0,
        total_liquido    NUMERIC(12,2) NOT NULL DEFAULT 0,
        observacoes      TEXT,
        criado_em        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(id_motorista, mes_ref)
      )
    `);

    // Índices para performance
    await client.query(`CREATE INDEX IF NOT EXISTS idx_motoristas_status ON motoristas(status)`);
    // Chave estrangeira NÃO ganha índice sozinha no Postgres. Estes dois
    // passaram a ser lidos por motorista na listagem do dashboard (veículo
    // ativo e "está em rota agora"); sem eles cada linha da lista provoca
    // varredura na tabela inteira, e `rotas` é a que mais cresce.
    await client.query(`CREATE INDEX IF NOT EXISTS idx_veiculos_motorista ON veiculos(id_motorista, ativo)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_rotas_motorista_status ON rotas(id_motorista, status)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_motoristas_cpf    ON motoristas(cpf)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_rotas_motorista   ON rotas(id_motorista)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_rotas_status      ON rotas(status)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_feedbacks_mot     ON feedbacks(id_motorista)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_financeiro_tipo   ON financeiro(tipo)`);

    // ── Operações (Last / First / XD) ─────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS operacoes (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nome            TEXT NOT NULL UNIQUE,
        local           TEXT,
        escala          TEXT,
        horario_manha   TEXT,
        horario_tarde   TEXT,
        sla_minimo      TEXT,
        regras          TEXT,
        ativo           BOOLEAN NOT NULL DEFAULT true,
        criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Tabela de valores por operação (perfil de veículo → diária)
    await client.query(`
      CREATE TABLE IF NOT EXISTS operacao_valores (
        id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_operacao       UUID NOT NULL REFERENCES operacoes(id) ON DELETE CASCADE,
        perfil_veiculo    TEXT NOT NULL,
        valor_diaria      NUMERIC(10,2) NOT NULL DEFAULT 0,
        valor_fixo_mensal NUMERIC(10,2),
        criado_em         TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Vincula o motorista a uma das operações + status do cadastro PagBem
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS id_operacao UUID REFERENCES operacoes(id)`);
    // Carroceria deixou de ser obrigatória no cadastro do veículo
    await client.query(`ALTER TABLE veiculos ALTER COLUMN tipo_carroceria DROP NOT NULL`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS status_pagbem TEXT NOT NULL DEFAULT 'nao_iniciado'`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS obs_pagbem TEXT`);

    // Seed inicial (só roda em banco novo, sem nenhuma operação ainda)
    const opCount = await client.query('SELECT COUNT(*)::int AS n FROM operacoes');
    if (opCount.rows[0].n === 0) {
      const seed = await client.query(`
        INSERT INTO operacoes (nome, local, escala, horario_manha, horario_tarde, sla_minimo, regras) VALUES
        ('First', 'A definir pelo administrador', '6 dias por semana, folgas intercaladas', 'Início às 07h00', 'Início às 13h30', 'Mínimo 90% da rota entregue', 'Pedágios pagos à parte · Adiantamento de até 80% semanal')
        RETURNING id, nome
      `);
      // Sem linha de diária: o First é pago pela tabela de frete por faixa de
      // KM (frete_first, mais abaixo). Copiar a diária do Last aqui foi o que
      // fez a operação aparecer com a régua errada para o motorista.
      void seed;
      console.log('✅ Operação First criada — pagamento pela tabela de frete por KM.');
    }

    // ── Migração: expande "Last" nas 14 operações reais por CD (Mercado Livre) ──
    // Idempotente: só roda uma vez, na primeira vez que subir esta versão.
    const lastGenericoR = await client.query('SELECT id FROM operacoes WHERE nome = $1', ['Last']);
    const lastGenerico  = lastGenericoR.rows[0] || null;
    const jaExpandiuR   = await client.query('SELECT id FROM operacoes WHERE nome = $1', ['Last - Curitiba']);
    const jaExpandiu    = jaExpandiuR.rows[0] || null;
    if (!jaExpandiu) {
      if (lastGenerico) {
        // Motoristas que estavam no "Last" genérico ficam sem operação — admin reatribui ao CD certo.
        await client.query('UPDATE motoristas SET id_operacao = NULL WHERE id_operacao = $1', [lastGenerico.id]);
        await client.query('DELETE FROM operacao_valores WHERE id_operacao = $1', [lastGenerico.id]);
        await client.query('DELETE FROM operacoes WHERE id = $1', [lastGenerico.id]);
      }

      const regrasPadrao = 'Pedágios pagos à parte · Adiantamento de até 80% semanal · Meta obrigatória: mínimo 90% da rota entregue (desconto por insucesso abaixo da meta) · Faltas: valor da diária descontado no fechamento.';
      const escalaPadrao = '6 dias por semana, folgas intercaladas conforme escala da equipe (meio de semana ou fins de semana).';

      const lastOps = [
        { nome:'Last - Curitiba', local:'CD de Curitiba', manha:'06h00, 08h45, 12h30 e 14h45 · até 110 paradas', tarde:'16h00 às 17h00 · até 110 paradas', v:[[9000,346.15],[10000,384.62],[13700,526.92]] },
        { nome:'Last - Campina Grande do Sul', local:'CD de Campina Grande do Sul', manha:'06h00, 08h45, 12h30 e 14h45 · até 110 paradas', tarde:'16h00 às 17h00 · até 110 paradas', v:[[9000,346.15],[10000,384.62],[13700,526.92]] },
        { nome:'Last - Cravinhos', local:'CD de Cravinhos', manha:'09h30 e 12h00 · até 110 paradas', tarde:'16h30 · até 100 paradas', v:[[9000,346.16],[10500,403.85],[13700,526.92]] },
        { nome:'Last - Franca', local:'CD de Franca', manha:'09h00, 09h30 e 10h00 · até 110 paradas', tarde:'16h30 · até 100 paradas', v:[[9000,346.16],[10500,403.85],[13700,526.92]] },
        { nome:'Last - Contagem', local:'CD de Contagem', manha:'06h30 · 0 a 110 paradas (dias excepcionais pode ultrapassar)', tarde:'13h00 · 0 a 80 paradas (dias excepcionais pode ultrapassar)', v:[[9000,346.19],[10000,384.69],[13156,506.02]] },
        { nome:'Last - Cascavel', local:'CD de Cascavel', manha:'06h00, 08h45, 12h30 e 14h45 · até 110 paradas', tarde:'16h00 às 17h00 · até 110 paradas', v:[[9000,346.15],[10000,384.62],[13700,526.92]] },
        { nome:'Last - Brasília', local:'CD de Brasília', manha:null, tarde:'14h00 · até 110 paradas', v:[[8961.38,344.67],[10108.10,388.77],[13103.01,503.96]] },
        { nome:'Last - São Carlos', local:'CD de São Carlos', manha:'08h30 · até 120 paradas (dias excepcionais pode ultrapassar)', tarde:'Última onda 12h30 · até 80 paradas (dias excepcionais pode ultrapassar)', v:[[9000,346.16],[10500,403.85],[13700,526.92]] },
        { nome:'Last - Flores da Cunha', local:'CD de Flores da Cunha (entregas em Caxias do Sul)', manha:'07h45 · até 100 paradas (dias excepcionais pode ultrapassar)', tarde:'11h45 · até 70 paradas (dias excepcionais pode ultrapassar)', v:[[9500,366.23],[10500,405.46],[14200,546.24]] },
        { nome:'Last - Joinville', local:'CD de Joinville', manha:'06h00 · até 140 paradas (dias excepcionais pode ultrapassar)', tarde:'11h30 · até 140 paradas (dias excepcionais pode ultrapassar)', v:[[9500,366.23],[10500,405.46],[14200,546.24]] },
        { nome:'Last - Itajaí', local:'CD de Itajaí', manha:'06h00 · 0 a 110 paradas', tarde:'11h50 · 0 a 110 paradas', v:[[9500,365.38],[10500,403.84],[14200,546.15]] },
        { nome:'Last - Gaspar', local:'CD de Gaspar', manha:'07h00 · até 100 paradas (dias excepcionais pode ultrapassar)', tarde:'11h30 · até 80 paradas (dias excepcionais pode ultrapassar)', v:[[9500,365.38],[10500,403.84],[14200,546.15]] },
        { nome:'Last - Ribeirão Preto', local:'CD de Ribeirão Preto', manha:'09h30 e 12h00 · até 110 paradas', tarde:'16h30 · até 100 paradas', v:[[9000,346.16],[10500,403.85],[13700,526.92]] },
        { nome:'Last - Governador Celso Ramos', local:'CD de Governador Celso Ramos', manha:'07h00 · até 100 paradas (dias excepcionais pode ultrapassar)', tarde:'11h30 · até 80 paradas (dias excepcionais pode ultrapassar)', v:[[9500,365.38],[10500,403.84],[14200,546.15]] },
      ];

      for (const op of lastOps) {
        const rowR = await client.query(
          `INSERT INTO operacoes (nome, local, escala, horario_manha, horario_tarde, sla_minimo, regras)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
          [op.nome, op.local, escalaPadrao, op.manha, op.tarde, 'Mínimo 90% da rota entregue', regrasPadrao]
        );
        const row = rowR.rows[0];
        await client.query(
          `INSERT INTO operacao_valores (id_operacao, perfil_veiculo, valor_diaria, valor_fixo_mensal) VALUES
           ($1,'Fiorino / Utilitário',$2,$3), ($1,'Van',$4,$5), ($1,'VUC',$6,$7)`,
          [row.id, op.v[0][1], op.v[0][0], op.v[1][1], op.v[1][0], op.v[2][1], op.v[2][0]]
        );
      }
      console.log('✅ 14 operações "Last" criadas a partir da proposta Mercado Livre (uma por CD).');
    }

    // ── Fechamentos (calculadora de rotas do motorista → aprovação admin) ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS fechamentos (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista    UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        mes_ref         CHAR(7) NOT NULL,
        status          TEXT NOT NULL DEFAULT 'rascunho'
                          CHECK(status IN ('rascunho','enviado','em_analise','aprovado','reprovado')),
        valor_total     NUMERIC(12,2) NOT NULL DEFAULT 0,
        obs_admin       TEXT,
        enviado_em      TIMESTAMPTZ,
        analisado_em    TIMESTAMPTZ,
        analisado_por   UUID REFERENCES usuarios(id),
        criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(id_motorista, mes_ref)
      )
    `);
    // Liga um lançamento financeiro automático a cada fechamento aprovado (evita duplicar)
    await client.query(`ALTER TABLE financeiro ADD COLUMN IF NOT EXISTS id_fechamento UUID REFERENCES fechamentos(id)`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS fechamento_itens (
        id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_fechamento         UUID NOT NULL REFERENCES fechamentos(id) ON DELETE CASCADE,
        data_viagem           DATE NOT NULL,
        origem                TEXT,
        destino               TEXT,
        valor_frete           NUMERIC(12,2) NOT NULL DEFAULT 0,
        valor_pedagio         NUMERIC(12,2) NOT NULL DEFAULT 0,
        comprovante_pedagio   TEXT,
        observacoes           TEXT,
        criado_em             TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS tipo_solicitacao TEXT`);

    // ── Espelhos de pagamento (PDF enviado pelo admin ao motorista) ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS espelhos_pagamento (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista  UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        titulo        TEXT NOT NULL,
        arquivo_pdf   TEXT NOT NULL,
        tamanho_kb    INT,
        enviado_por   UUID REFERENCES usuarios(id),
        criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    // O período que o espelho cobre, escolhido no calendário ao enviar. Nulo
    // nos espelhos antigos, que só tinham o título.
    await client.query(`ALTER TABLE espelhos_pagamento ADD COLUMN IF NOT EXISTS periodo_inicio DATE`);
    await client.query(`ALTER TABLE espelhos_pagamento ADD COLUMN IF NOT EXISTS periodo_fim DATE`);

    // ── Pedido de espelho (o motorista pede; o financeiro atende) ──
    // Até aqui o espelho só existia se o escritório resolvesse mandar. Quem
    // precisava de um mês antigo — para financiamento, para o contador, para
    // conferir um desconto — pedia por WhatsApp, e o pedido não ficava em
    // lugar nenhum. Agora ele é um registro com dono, data e desfecho.
    await client.query(`
      CREATE TABLE IF NOT EXISTS solicitacoes_espelho (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista  UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        referencia    CHAR(7) NOT NULL,
        observacao    TEXT,
        status        TEXT NOT NULL DEFAULT 'pendente'
                        CHECK(status IN ('pendente','atendida','recusada')),
        resposta      TEXT,
        id_espelho    UUID REFERENCES espelhos_pagamento(id) ON DELETE SET NULL,
        atendida_por  UUID REFERENCES usuarios(id),
        atendida_em   TIMESTAMPTZ,
        criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await client.query(`CREATE INDEX IF NOT EXISTS idx_fechamentos_mot    ON fechamentos(id_motorista)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_fechamentos_status ON fechamentos(status)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_fech_itens_fech    ON fechamento_itens(id_fechamento)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_espelhos_mot       ON espelhos_pagamento(id_motorista)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_solic_espelho_mot  ON solicitacoes_espelho(id_motorista)`);

    // ── O pedido passou a ser por PERÍODO, não por mês ──
    // O motorista escolhe no calendário de que dia a que dia quer o espelho:
    // quinzena, semana, um mês inteiro, o intervalo que ele precisar. A
    // coluna `referencia` continua, preenchida com o mês do primeiro dia —
    // é o que os pedidos antigos usam e o que ordena a lista.
    await client.query(`ALTER TABLE solicitacoes_espelho ADD COLUMN IF NOT EXISTS periodo_inicio DATE`);
    await client.query(`ALTER TABLE solicitacoes_espelho ADD COLUMN IF NOT EXISTS periodo_fim    DATE`);

    // Pedido antigo (feito quando só havia mês) ganha o período do mês inteiro,
    // para as duas gerações aparecerem iguais na tela.
    await client.query(`
      UPDATE solicitacoes_espelho
         SET periodo_inicio = to_date(referencia || '-01', 'YYYY-MM-DD'),
             periodo_fim    = (to_date(referencia || '-01', 'YYYY-MM-DD') + INTERVAL '1 month - 1 day')::date
       WHERE periodo_inicio IS NULL AND referencia ~ '^\d{4}-\d{2}$'
    `);

    // O índice antigo travava dois pedidos abertos do MESMO MÊS — regra que
    // deixou de valer quando o pedido virou período: a 1ª e a 2ª quinzena de
    // agosto são dois pedidos legítimos, e o índice recusava o segundo. Quem
    // impede pedido repetido agora é a conferência de sobreposição de datas,
    // em POST /espelhos/solicitacoes. Só o índice sai; nenhum dado é tocado.
    await client.query(`DROP INDEX IF EXISTS idx_solic_espelho_aberta`);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_solic_espelho_periodo
        ON solicitacoes_espelho(id_motorista, periodo_inicio, periodo_fim)
    `);

    // ── Material em PDF, subido pelo escritório ─────────────
    // O texto das abas já era editável (tabela `config`). O que continuava
    // preso ao código era o MATERIAL: os slides dos cinco módulos são
    // `/img/slides/<modulo>-<n>.jpg` versionados no repositório, e trocar um
    // deles exigia commit e deploy. Esta tabela tira essa exigência: quem
    // cuida do treinamento sobe o PDF pela própria tela.
    //
    // `arquivo` guarda a MESMA coisa que as colunas de foto do sistema — o
    // data URL, ou `r2://chave` quando o R2 está configurado. É o que permite
    // o material nascer já sabendo viver fora do banco, sem tratamento
    // especial em lugar nenhum.
    //
    // Nada aqui substitui o material que já existe: o que está no repositório
    // continua aparecendo. O PDF entra ao lado, e é isso que torna a mudança
    // reversível — apagar o material devolve a tela ao que ela era.
    await client.query(`
      CREATE TABLE IF NOT EXISTS materiais (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chave         TEXT NOT NULL,
        titulo        TEXT NOT NULL,
        descricao     TEXT,
        arquivo       TEXT NOT NULL,
        nome_arquivo  TEXT,
        bytes         INTEGER,
        ordem         INTEGER NOT NULL DEFAULT 0,
        criado_por    UUID REFERENCES usuarios(id),
        criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_materiais_chave ON materiais(chave, ordem, criado_em)
    `);

    // ── Conteúdo inicial das abas do motorista (só grava se ainda não existir) ──
    const seedConteudo = [
      ['politica_valores_last', POLITICA_VALORES],
      ['politica_valores_first', ''],
      ['treinamentos', TREINAMENTOS],
      ['sobre_empresa', SOBRE_EMPRESA],
    ];
    for (const [chave, valor] of seedConteudo) {
      await client.query(
        `INSERT INTO config (chave, valor) VALUES ($1,$2) ON CONFLICT (chave) DO NOTHING`,
        [chave, valor]
      );
    }

    // Migração: renomeia a chave antiga "politica_valores" (era só do Last, genérica)
    // para "politica_valores_last", preservando o conteúdo já editado pelo admin.
    await client.query(`
      UPDATE config SET chave = 'politica_valores_last'
      WHERE chave = 'politica_valores'
        AND NOT EXISTS (SELECT 1 FROM config WHERE chave = 'politica_valores_last')
    `);

    // Migração pontual: remove a marca "PagBem" do texto já salvo (não sobrescreve
    // o resto do conteúdo — só troca essa frase específica, preservando edições do admin).
    await client.query(
      `UPDATE config SET valor = REPLACE(valor, 'Cartão PagBem Visa', 'cartão corporativo'), atualizado_em = NOW()
       WHERE chave = 'politica_valores_last' AND valor LIKE '%PagBem Visa%'`
    );
    await client.query(
      `UPDATE config SET valor = REPLACE(valor, 'PagBem', 'Cartão'), atualizado_em = NOW()
       WHERE chave IN ('politica_valores_last','treinamentos') AND valor LIKE '%PagBem%'`
    );

    // ── Cartão: confirmação de recebimento pelo motorista (com foto obrigatória) ──
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS cartao_foto_frente TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS cartao_confirmado_em TIMESTAMPTZ`);

    // ── Treinamentos: progresso por módulo, visível pro motorista e pro admin ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS treinamento_progresso (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista  UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        modulo_id     TEXT NOT NULL,
        visualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(id_motorista, modulo_id)
      )
    `);
    // Comprovante do treinamento externo (app Logistic) + aviso de bloqueio
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS foto_treinamento_logistic TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS foto_treinamento_enviada_em TIMESTAMPTZ`);

    // ── Preferência de pagamento do motorista (quinzenal ou semanal) ──
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS preferencia_pagamento TEXT NOT NULL DEFAULT 'quinzenal'`);

    // ── Feedback: setor de destino ──
    await client.query(`ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS setor TEXT NOT NULL DEFAULT 'operacao'`);

    // ── Feedback: quem abriu e quem fechou ──
    // `feedbacks` era a única tabela de fluxo do sistema sem coluna de autor:
    // `id_motorista` diz sobre QUEM é o feedback, não quem digitou. Quando o
    // escritório abre um em nome do motorista, o usuário real sumia — e por
    // isso não havia como impedir que a mesma pessoa abrisse e resolvesse.
    // `ocorrencias`, `fechamentos`, `descontos` e `indicacoes` já têm o
    // equivalente; aqui é a mesma coluna, com o mesmo nome.
    //
    // Nulo em tudo que já existe: registro antigo não trava ninguém, e
    // feedback aberto pelo motorista segue resolvível por qualquer um do
    // escritório.
    await client.query(`ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS criado_por UUID REFERENCES usuarios(id)`);
    await client.query(`ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS resolvido_por UUID REFERENCES usuarios(id)`);
    await client.query(`ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS resolvido_em TIMESTAMPTZ`);

    // ── Motorista esporádico (dias avulsos, com observação e resposta do admin) ──
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS tipo_motorista TEXT NOT NULL DEFAULT 'regular'`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS dias_esporadico TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS obs_esporadico TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS obs_admin_esporadico TEXT`);

    // ── Remove a operação XD (mantém o motorista sem operação, admin reatribui) ──
    const xdR = await client.query("SELECT id FROM operacoes WHERE nome = 'XD'");
    const xd = xdR.rows[0];
    if (xd) {
      await client.query('UPDATE motoristas SET id_operacao = NULL WHERE id_operacao = $1', [xd.id]);
      await client.query('DELETE FROM operacao_valores WHERE id_operacao = $1', [xd.id]);
      await client.query('DELETE FROM operacoes WHERE id = $1', [xd.id]);
    }

    // ── Novo perfil "colaborador" (mesmo acesso do admin, exceto convidar) ──
    await client.query(`
      DO $$
      DECLARE nome_constraint text;
      BEGIN
        SELECT con.conname INTO nome_constraint
        FROM pg_constraint con JOIN pg_class rel ON rel.oid = con.conrelid
        WHERE rel.relname = 'usuarios' AND con.contype = 'c' AND pg_get_constraintdef(con.oid) LIKE '%perfil%';
        IF nome_constraint IS NOT NULL THEN
          EXECUTE 'ALTER TABLE usuarios DROP CONSTRAINT ' || nome_constraint;
        END IF;
      END $$;
    `);
    await client.query(`ALTER TABLE usuarios ADD CONSTRAINT usuarios_perfil_check CHECK(perfil IN ('admin','operador','colaborador'))`);
    await client.query(`ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS setor TEXT`);
    await client.query(`ALTER TABLE convites ADD COLUMN IF NOT EXISTS setor TEXT`);

    // ══════════════════════════════════════════════════════
    //  SEGURANÇA
    // ══════════════════════════════════════════════════════

    // ── Convites: guardar só o hash do token ──────────────
    // Antes o token ficava em claro. Se o banco vazasse, qualquer convite
    // pendente virava uma conta. Agora o banco guarda o SHA-256 e o token
    // original só existe no link que o admin copia.
    await client.query(`ALTER TABLE convites ADD COLUMN IF NOT EXISTS token_hash TEXT`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_convites_hash ON convites(token_hash)`);
    await client.query(`ALTER TABLE convites ALTER COLUMN token DROP NOT NULL`);
    // Convite vale 72h, então não vale a pena migrar os antigos: os pendentes
    // são descartados e o admin gera de novo. O importante é que nenhum token
    // em claro fique guardado.
    await client.query(`DELETE FROM convites WHERE token_hash IS NULL AND usado = false`);
    await client.query(`UPDATE convites SET token = NULL WHERE token IS NOT NULL`);

    // ── 2FA (TOTP) para usuários e motoristas ─────────────
    for (const tabela of ['usuarios', 'motoristas']) {
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS totp_segredo TEXT`);
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS totp_ativo BOOLEAN NOT NULL DEFAULT false`);
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS totp_ativado_em TIMESTAMPTZ`);
      // Quando o relógio do prazo começou para esta conta — gravado no
      // primeiro login depois que a verificação virou obrigatória. Nulo
      // enquanto a pessoa não entrar; sem relógio não há prazo a cobrar.
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS totp_exigido_em TIMESTAMPTZ`);
      // Ciência da Política de Privacidade. A VERSÃO fica junto da data
      // porque o registro só vale para o texto que a pessoa leu: mudou a
      // política, o aceite antigo não cobre o texto novo. É isso que
      // permite demonstrar o que foi informado, e quando.
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS politica_aceita_em TIMESTAMPTZ`);
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS politica_versao TEXT`);
      // Invalida todos os tokens de sessão emitidos antes: qualquer troca de
      // senha, reset de 2FA ou desativação de conta incrementa este número.
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS token_versao INT NOT NULL DEFAULT 1`);
      // Bloqueio temporário após tentativas erradas seguidas.
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS tentativas_falhas INT NOT NULL DEFAULT 0`);
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS bloqueado_ate TIMESTAMPTZ`);
    }

    // Códigos de recuperação do 2FA — um uso cada, guardados só como hash.
    await client.query(`
      CREATE TABLE IF NOT EXISTS totp_recuperacao (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        dono_id     UUID NOT NULL,
        dono_tipo   TEXT NOT NULL CHECK(dono_tipo IN ('usuario','motorista')),
        codigo_hash TEXT NOT NULL,
        usado_em    TIMESTAMPTZ,
        criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_totp_rec_dono ON totp_recuperacao(dono_id, dono_tipo)`);

    // ── Colunas cifradas + índice cego ────────────────────
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS cpf_enc TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS cpf_hash TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS telefone_enc TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS telefone_hash TEXT`);
    await client.query(`ALTER TABLE documentos ADD COLUMN IF NOT EXISTS numero_cnh_enc TEXT`);
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_mot_cpf_hash ON motoristas(cpf_hash) WHERE cpf_hash IS NOT NULL`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_mot_tel_hash ON motoristas(telefone_hash)`);

    // As colunas antigas passam a aceitar NULL: depois da migração o texto puro
    // é apagado e quem manda é a coluna cifrada.
    await client.query(`ALTER TABLE motoristas ALTER COLUMN cpf DROP NOT NULL`);
    await client.query(`ALTER TABLE motoristas ALTER COLUMN telefone DROP NOT NULL`);
    await client.query(`ALTER TABLE documentos ALTER COLUMN numero_cnh DROP NOT NULL`);

    // ── Trilha de auditoria ───────────────────────────────
    // Quem viu ou mudou dado sensível, quando e de onde. Sem isso, "mascarar"
    // é só enfeite: é este log que mostra se alguém abusou do próprio acesso.
    await client.query(`
      CREATE TABLE IF NOT EXISTS auditoria (
        id          BIGSERIAL PRIMARY KEY,
        ator_id     UUID,
        ator_nome   TEXT,
        ator_perfil TEXT,
        acao        TEXT NOT NULL,
        alvo_tipo   TEXT,
        alvo_id     UUID,
        detalhe     TEXT,
        ip          TEXT,
        criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_auditoria_data ON auditoria(criado_em DESC)`);

    // ── Dispositivos confiáveis (pular o 2FA no aparelho de sempre) ──
    // Guarda o hash de um token que fica no navegador, junto com o IP daquele
    // acesso. Só pula a verificação quando os dois batem: token do navegador E
    // mesmo IP. Amarrar só no IP deixaria qualquer colega da mesma rede entrar
    // sem código.
    await client.query(`
      CREATE TABLE IF NOT EXISTS dispositivos_confiaveis (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        dono_id     UUID NOT NULL,
        dono_tipo   TEXT NOT NULL CHECK(dono_tipo IN ('usuario','motorista')),
        token_hash  TEXT NOT NULL UNIQUE,
        ip          TEXT NOT NULL,
        apelido     TEXT,
        criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        ultimo_uso  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expira_em   TIMESTAMPTZ NOT NULL
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_disp_dono ON dispositivos_confiaveis(dono_id, dono_tipo)`);
    // Limpeza dos vencidos a cada boot — a tabela não cresce para sempre.
    await client.query(`DELETE FROM dispositivos_confiaveis WHERE expira_em < NOW()`);

    // ── Redefinição de senha por link no e-mail ──
    // Só o hash do token fica no banco: quem ler a tabela não consegue usar
    // um link. Vale 30 minutos e uma vez só (usado_em).
    await client.query(`
      CREATE TABLE IF NOT EXISTS senha_redefinicoes (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        dono_id     UUID NOT NULL,
        dono_tipo   TEXT NOT NULL CHECK(dono_tipo IN ('usuario','motorista')),
        token_hash  TEXT NOT NULL UNIQUE,
        expira_em   TIMESTAMPTZ NOT NULL,
        usado_em    TIMESTAMPTZ,
        criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`DELETE FROM senha_redefinicoes WHERE expira_em < NOW() - INTERVAL '1 day'`);

    // ── Validação do comprovante do treinamento do app Logistic ──
    // A foto sozinha não bastava: ninguém do escritório via o que o motorista
    // mandou. Agora ela tem status e passa por aprovação.
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS treino_logistic_status TEXT NOT NULL DEFAULT 'nao_enviado'`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS treino_logistic_obs TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS treino_logistic_avaliado_em TIMESTAMPTZ`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS treino_logistic_avaliado_por UUID`);
    // Quem já tinha mandado a foto antes desta versão entra como "em análise".
    await client.query(`
      UPDATE motoristas SET treino_logistic_status = 'em_analise'
       WHERE foto_treinamento_logistic IS NOT NULL AND treino_logistic_status = 'nao_enviado'
    `);

    // ── Validação da foto do cartão ─────────────────────────
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS cartao_foto_status TEXT NOT NULL DEFAULT 'nao_enviado'`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS cartao_foto_obs TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS cartao_foto_avaliado_em TIMESTAMPTZ`);
    await client.query(`
      UPDATE motoristas SET cartao_foto_status = 'em_analise'
       WHERE cartao_foto_frente IS NOT NULL AND cartao_foto_status = 'nao_enviado'
    `);

    // ── Período de referência do fechamento ─────────────────
    // Sem isto o financeiro recebia um valor sem saber de quais dias ele era.
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS periodo_inicio DATE`);
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS periodo_fim DATE`);
    // Preenche o histórico com o intervalo real das viagens já lançadas.
    await client.query(`
      UPDATE fechamentos f SET
        periodo_inicio = sub.ini,
        periodo_fim    = sub.fim
      FROM (SELECT id_fechamento, MIN(data_viagem) AS ini, MAX(data_viagem) AS fim
              FROM fechamento_itens GROUP BY id_fechamento) sub
      WHERE sub.id_fechamento = f.id AND f.periodo_inicio IS NULL
    `);

    // ── Mais de um fechamento por motorista ─────────────────
    // Antes só cabia UM fechamento por mês. Na prática o motorista pede
    // adiantamento semanal, pede o quinzenal, e quando o financeiro reprova ele
    // precisa mandar outro no mesmo mês. A restrição travava tudo isso.
    await client.query(`ALTER TABLE fechamentos DROP CONSTRAINT IF EXISTS fechamentos_id_motorista_mes_ref_key`);

    // ── Convites de motorista (cadastro pelo próprio motorista) ──
    // O escritório gera um link e manda no WhatsApp; quem preenche os dados é o
    // motorista. Igual ao convite de usuário, só que sem e-mail obrigatório —
    // motorista se identifica por CPF.
    await client.query(`
      CREATE TABLE IF NOT EXISTS convites_motorista (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        token_hash    TEXT NOT NULL UNIQUE,
        id_operacao   UUID REFERENCES operacoes(id),
        observacao    TEXT,
        usado         BOOLEAN NOT NULL DEFAULT false,
        id_motorista  UUID REFERENCES motoristas(id) ON DELETE SET NULL,
        criado_por    UUID REFERENCES usuarios(id),
        expira_em     TIMESTAMPTZ NOT NULL,
        usado_em      TIMESTAMPTZ,
        criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_conv_mot_usado ON convites_motorista(usado, expira_em)`);
    await client.query(`DELETE FROM convites_motorista WHERE usado = false AND expira_em < NOW() - INTERVAL '30 days'`);

    // ── Ocorrências de rota ─────────────────────────────────
    // Feedback e ocorrência viraram coisas diferentes: feedback é o que o
    // motorista acha do serviço; ocorrência é problema NA ROTA (atraso, avaria,
    // acidente, carga, veículo). Misturados, ninguém achava nada.
    await client.query(`
      CREATE TABLE IF NOT EXISTS ocorrencias (
        id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista     UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        id_rota          UUID REFERENCES rotas(id) ON DELETE SET NULL,
        tipo             TEXT NOT NULL DEFAULT 'outro'
                           CHECK(tipo IN ('atraso','avaria','acidente','carga','veiculo','via','cliente','roubo','outro')),
        gravidade        TEXT NOT NULL DEFAULT 'media'
                           CHECK(gravidade IN ('baixa','media','alta')),
        data_ocorrencia  DATE NOT NULL,
        local            TEXT,
        descricao        TEXT NOT NULL,
        foto             TEXT,
        status           TEXT NOT NULL DEFAULT 'aberta'
                           CHECK(status IN ('aberta','em_analise','resolvida')),
        resposta         TEXT,
        respondido_em    TIMESTAMPTZ,
        respondido_por   UUID REFERENCES usuarios(id),
        criado_em        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em    TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_ocorrencias_mot    ON ocorrencias(id_motorista)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_ocorrencias_status ON ocorrencias(status)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_ocorrencias_data   ON ocorrencias(data_ocorrencia DESC)`);

    // Autor e resolução, como em `feedbacks`. Fica DEPOIS do CREATE TABLE:
    // num banco novo a tabela ainda não existe antes daqui, e o ALTER
    // derrubava a inicialização inteira.
    //
    // Ocorrência tem o mesmo problema, e ficou de fora da primeira passada:
    // ela já guardava `respondido_por`, mas não QUEM ABRIU — e o escritório
    // abre ocorrência em nome do motorista. Sem o autor não há como impedir
    // que a mesma pessoa abra e feche o próprio chamado.
    await client.query(`ALTER TABLE ocorrencias ADD COLUMN IF NOT EXISTS criado_por UUID REFERENCES usuarios(id)`);
    await client.query(`ALTER TABLE ocorrencias ADD COLUMN IF NOT EXISTS resolvido_por UUID REFERENCES usuarios(id)`);
    await client.query(`ALTER TABLE ocorrencias ADD COLUMN IF NOT EXISTS resolvido_em TIMESTAMPTZ`);


    // O que já tinha sido registrado como feedback do tipo "ocorrência" muda de
    // lugar em vez de sumir. Roda uma vez só: a segunda vez não acha mais nada.
    await client.query(`
      INSERT INTO ocorrencias (id_motorista, tipo, data_ocorrencia, descricao, status, resposta, respondido_em, criado_em)
      SELECT f.id_motorista, 'outro', f.criado_em::date, f.mensagem,
             CASE f.status WHEN 'resolvido' THEN 'resolvida'
                           WHEN 'em_analise' THEN 'em_analise'
                           ELSE 'aberta' END,
             f.resposta, f.respondido_em, f.criado_em
        FROM feedbacks f
       WHERE f.tipo = 'ocorrencia'
    `);
    await client.query(`DELETE FROM feedbacks WHERE tipo = 'ocorrencia'`);
    // Fecha a porta: feedback novo não é mais "ocorrência".
    await client.query(`ALTER TABLE feedbacks DROP CONSTRAINT IF EXISTS feedbacks_tipo_check`);
    await client.query(`ALTER TABLE feedbacks ADD CONSTRAINT feedbacks_tipo_check
                          CHECK(tipo IN ('elogio','reclamacao','sugestao'))`);

    // ══════════════════════════════════════════════════════
    //  LAST × FIRST — duas operações, dois jeitos de pagar
    // ══════════════════════════════════════════════════════
    // Last: rota fixa, ganho fixo mensal e diária por perfil de veículo.
    // First: coleta, e o frete sai de uma TABELA POR FAIXA DE KM. São contas
    // diferentes, então a operação precisa dizer de que tipo ela é — senão o
    // financeiro analisa um fechamento de coleta com a régua da rota fixa.
    await client.query(`ALTER TABLE operacoes ADD COLUMN IF NOT EXISTS tipo TEXT NOT NULL DEFAULT 'last'`);
    await client.query(`UPDATE operacoes SET tipo = 'first' WHERE nome ILIKE 'First%' AND tipo <> 'first'`);
    await client.query(`UPDATE operacoes SET tipo = 'last'  WHERE nome ILIKE 'Last%'  AND tipo <> 'last'`);

    // ── Hubs do First ───────────────────────────────────────
    // O First não se divide por CD como o Last: o pagamento é por KM rodado,
    // não por centro de distribuição. O hub serve para saber de onde o
    // motorista sai e qual tabela de frete vale (Minas tem tabela própria).
    await client.query(`
      CREATE TABLE IF NOT EXISTS hubs_first (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        cod_hub     TEXT NOT NULL UNIQUE,
        cidade_hub  TEXT NOT NULL,
        uf          TEXT NOT NULL,
        ativo       BOOLEAN NOT NULL DEFAULT true,
        criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const HUBS_FIRST = [
      ['BA','SIMÕES FILHO','BA'],            ['BAU','BAURU','SP'],
      ['BRMG02','BETIM','MG'],               ['BRMG03','EXTREMA','MG'],
      ['BRRC02','SUMARÉ','SP'],              ['BRXCE1','FORTALEZA','CE'],
      ['BRXES1','VITÓRIA','ES'],             ['BRXMG2','UBERLÂNDIA','MG'],
      ['BRXMG3','POUSO ALEGRE','MG'],        ['CPS','SUMARÉ','SP'],
      ['GERAL','GERAL','GERAL'],             ['GO','GOIÂNIA','GO'],
      ['GRU','GUARULHOS','SP'],              ['LON','LONDRINA','PR'],
      ['MAR','MARÍLIA','SP'],                ['MG','MINAS GERAIS','MG'],
      ['MGF','MARINGÁ','PR'],                ['MS','CAMPO GRANDE','MS'],
      ['PPY','POUSO ALEGRE','MG'],           ['PRU','PRESIDENTE PRUDENTE','SP'],
      ['RAO','CRAVINHOS','SP'],              ['RC01','PERUS','SP'],
      ['RC02','SUMARÉ','SP'],                ['SDF1','BRASÍLIA','DF'],
      ['SMG1','CONTAGEM','MG'],              ['SMG2','JUIZ DE FORA','MG'],
      ['SMG3','POUSO ALEGRE','MG'],          ['SMG4','IPATINGA','MG'],
      ['SP06','ARAÇARIGUAMA','SP'],          ['SP10','FRANCO DA ROCHA','SP'],
      ['SPR1','CURITIBA','PR'],              ['SPR3','CASCAVEL','PR'],
      ['SPR8','CAMPINA GRANDE DO SUL','PR'], ['SRJ2','QUEIMADOS','RJ'],
      ['SRS4','FLORES DA CUNHA','RS'],       ['SSC1','JOINVILLE','SC'],
      ['SSC3','GASPAR','SC'],                ['SSC8','ITAJAÍ','SC'],
      ['SSC9','GOVERNADOR CELSO RAMOS','SC'],['SSP4','CRAVINHOS','SP'],
      ['SSP11','PRESIDENTE PRUDENTE','SP'],  ['SSP12','SÃO JOSÉ DO RIO PRETO','SP'],
      ['SSP14','BAURU','SP'],                ['SSP22','SÃO CARLOS','SP'],
      ['SSP26','FRANCA','SP'],               ['SSP55','RIBEIRÃO PRETO','SP'],
      ['UDI','UBERLÂNDIA','MG'],             ['ZN','SÃO PAULO','SP'],
    ];
    for (const [cod, cidade, uf] of HUBS_FIRST) {
      await client.query(
        `INSERT INTO hubs_first (cod_hub, cidade_hub, uf) VALUES ($1,$2,$3)
         ON CONFLICT (cod_hub) DO UPDATE SET cidade_hub = $2, uf = $3`,
        [cod, cidade, uf]
      );
    }
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS id_hub_first UUID REFERENCES hubs_first(id)`);

    // ── Tabela de frete do First (faixa de KM × perfil do veículo) ──
    // Duas tabelas: uma exclusiva de Minas Gerais e outra para as demais
    // regiões. A faixa vem do KM total rodado (ida + volta).
    await client.query(`
      CREATE TABLE IF NOT EXISTS frete_first (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tabela        TEXT NOT NULL CHECK(tabela IN ('mg','geral')),
        km_min        INT NOT NULL,
        km_max        INT NOT NULL,
        perfil        TEXT NOT NULL,
        valor         NUMERIC(12,2) NOT NULL,
        UNIQUE(tabela, km_min, perfil)
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_frete_first_faixa ON frete_first(tabela, km_min, km_max)`);

    // Perfis de cada tabela, na ordem das colunas das planilhas oficiais.
    // Minas não tem Fiorino e tem CAR (carreta); as demais regiões, o inverso.
    const PERFIS_GERAL = ['Fiorino', 'Van', 'HR', 'VUC', '3/4 - Médio', 'Toco', 'Truck'];
    const PERFIS_MG    = ['Van', 'HR', 'VUC', '3/4 - Médio', 'Toco', 'Truck', 'Carreta'];

    const FAIXAS = [
      [0,25],[26,50],[51,75],[76,100],[101,150],[151,200],[201,300],[301,400],
      [401,500],[501,600],[601,700],[701,800],[801,900],[901,1000],[1001,1100],
      [1101,1200],[1201,1300],[1301,1400],[1401,1500],
    ];

    // Tabela DEMAIS REGIÕES — Fiorino, Van, HR, VUC, 3/4-Médio, Toco, Truck
    const TAB_GERAL = [
      [231.80,290.00,290.00,340.00,480.00,533.61,605.98],
      [244.96,310.00,310.00,355.00,520.00,543.14,618.35],
      [258.13,325.00,325.00,370.00,550.00,557.43,645.00],
      [271.29,340.00,340.00,380.00,565.00,575.14,660.00],
      [297.63,370.00,370.00,420.00,580.00,600.12,700.00],
      [323.97,392.00,392.00,450.00,618.00,645.87,750.00],
      [382.55,465.00,465.00,520.00,850.00,865.41,1001.00],
      [423.64,535.00,535.00,610.00,1009.05,1052.93,1236.70],
      [474.31,570.00,570.00,694.01,1085.76,1132.97,1319.14],
      [532.07,648.35,648.35,772.54,1240.09,1294.00,1475.79],
      [607.51,794.46,794.46,901.30,1400.81,1461.71,1731.37],
      [709.42,894.91,894.91,1022.75,1559.70,1627.51,1896.27],
      [772.08,1004.49,1004.49,1104.94,1776.12,1853.34,2143.61],
      [848.42,1152.73,1152.73,1281.84,2028.81,2117.02,2484.27],
      [899.71,1280.81,1280.81,1424.26,2254.23,2352.24,2760.30],
      [977.46,1369.76,1369.76,1523.17,2410.77,2515.59,3067.01],
      [1338.98,1876.38,1876.38,2086.54,3302.43,3446.01,4201.38],
      [1834.22,2570.38,2570.38,2858.27,4523.88,4720.57,5755.31],
      [2512.64,3521.07,3521.07,3915.43,6197.09,6466.53,7883.99],
    ];

    // Tabela MINAS GERAIS — Van, HR, VUC, Médio, Toco, Truck, Carreta
    const TAB_MG = [
      [305.00,305.00,360.00,510.00,550.00,610.00,771.44],
      [330.00,330.00,385.00,550.00,570.00,630.00,791.53],
      [345.00,345.00,405.00,575.00,590.00,645.00,908.05],
      [365.00,365.00,415.00,595.00,610.00,670.00,924.12],
      [385.00,385.00,435.00,630.00,635.00,720.00,1125.02],
      [418.00,418.00,470.00,670.00,690.00,760.00,1366.10],
      [478.00,478.00,555.00,838.00,920.00,1005.00,1767.90],
      [548.00,548.00,640.00,1100.00,1150.00,1250.00,2410.77],
      [600.00,600.00,735.00,1180.00,1260.00,1330.00,3053.64],
      [670.00,670.00,829.00,1340.00,1450.00,1500.00,3696.51],
      [820.00,820.00,935.00,1530.00,1620.00,1800.00,4339.39],
      [930.00,930.00,1035.00,1630.00,1750.00,1920.00,4901.90],
      [1080.00,1080.00,1165.00,1850.00,1935.00,2200.00,5303.70],
      [1170.00,1170.00,1320.00,2100.00,2200.00,2500.00,5410.32],
      [1350.00,1350.00,1480.00,2300.00,2400.00,2800.00,6011.47],
      [1470.00,1470.00,1570.00,2480.00,2630.00,3067.01,6428.93],
      [1900.00,1900.00,2150.00,3302.43,3500.00,4201.38,8366.15],
      [2600.00,2600.00,2950.00,4523.88,4720.57,5755.31,9398.73],
      [3521.07,3521.07,3950.00,6197.09,6466.53,7883.99,10397.77],
    ];

    for (const [tabela, perfis, linhas] of [['geral', PERFIS_GERAL, TAB_GERAL], ['mg', PERFIS_MG, TAB_MG]]) {
      for (let i = 0; i < FAIXAS.length; i++) {
        const [kmMin, kmMax] = FAIXAS[i];
        for (let c = 0; c < perfis.length; c++) {
          await client.query(
            `INSERT INTO frete_first (tabela, km_min, km_max, perfil, valor) VALUES ($1,$2,$3,$4,$5)
             ON CONFLICT (tabela, km_min, perfil) DO UPDATE SET km_max = $3, valor = $5`,
            [tabela, kmMin, kmMax, perfis[c], linhas[i][c]]
          );
        }
      }
    }

    // ── Colunas do fechamento no modelo First ───────────────
    // O item de coleta guarda a conta inteira: quanto foi a ida, quanto deu o
    // total, em que faixa caiu e qual valor a tabela devolveu. Sem isso o
    // financeiro recebe um número e não tem como conferir de onde ele saiu.
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS km_ida NUMERIC(10,2)`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS km_total NUMERIC(10,2)`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS perfil_veiculo TEXT`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS faixa_km TEXT`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS tabela_frete TEXT`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS pontos_coleta INT`);
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS modelo TEXT NOT NULL DEFAULT 'last'`);

    // ── Valores do Last conferidos contra as políticas oficiais ──
    // As diárias tinham sido carregadas a partir da proposta comercial. Ao
    // cruzar com os PDFs de Política de Valores de cada região apareceram
    // diferenças (Paraná e Joinville estavam com a tabela de outra região).
    // Quem manda é o PDF: é o documento que o motorista assina e cobra.
    const VALORES_OFICIAIS = [
      // [ CDs, [fixo Fiorino, diária], [fixo Van, diária], [fixo VUC, diária] ]
      [['Last - São Carlos','Last - Franca','Last - Ribeirão Preto','Last - Cravinhos'],
       [9000, 346.16], [10500, 403.85], [13700, 526.92]],
      [['Last - Contagem'],
       [9000, 346.15], [10000, 384.69], [13156, 506.02]],
      [['Last - Curitiba','Last - Campina Grande do Sul','Last - Cascavel'],
       [9000, 346.15], [10000, 384.69], [13156, 506.02]],
      [['Last - Joinville','Last - Gaspar','Last - Itajaí','Last - Governador Celso Ramos'],
       [9500, 365.38], [10500, 403.84], [14200, 546.15]],
    ];
    for (const [cds, fio, van, vuc] of VALORES_OFICIAIS) {
      for (const [perfil, [fixo, diaria]] of [['Fiorino / Utilitário', fio], ['Van', van], ['VUC', vuc]]) {
        await client.query(
          `UPDATE operacao_valores ov
              SET valor_fixo_mensal = $1, valor_diaria = $2
             FROM operacoes o
            WHERE o.id = ov.id_operacao AND o.nome = ANY($3::text[]) AND ov.perfil_veiculo = $4`,
          [fixo, diaria, cds, perfil]
        );
      }
    }

    // ── Notificações do motorista ───────────────────────────
    // O motorista mandava o fechamento e ficava no escuro: só descobria a
    // reprovação se entrasse na tela certa. O sininho resolve isso.
    await client.query(`
      CREATE TABLE IF NOT EXISTS notificacoes (
        id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        dono_id      UUID NOT NULL,
        dono_tipo    TEXT NOT NULL CHECK(dono_tipo IN ('usuario','motorista')),
        tipo         TEXT NOT NULL,
        titulo       TEXT NOT NULL,
        mensagem     TEXT,
        secao        TEXT,
        lida         BOOLEAN NOT NULL DEFAULT false,
        lida_em      TIMESTAMPTZ,
        criado_em    TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_notif_dono ON notificacoes(dono_id, dono_tipo, lida, criado_em DESC)`);
    // Notificação lida com mais de 90 dias não interessa a ninguém.
    await client.query(`DELETE FROM notificacoes WHERE lida = true AND criado_em < NOW() - INTERVAL '90 days'`);

    // ══════════════════════════════════════════════════════
    //  O FECHAMENTO MUDOU DE DONO
    // ══════════════════════════════════════════════════════
    // Antes o motorista montava o pedido e mandava para o financeiro. Virou o
    // contrário: o financeiro monta o faturamento (em geral importando a
    // planilha da operação), envia, e o motorista CONFERE. Se discordar de
    // alguma linha, devolve com o valor a ajustar e a observação.
    //
    // Os status antigos continuam válidos para o histórico já gravado; os
    // novos descrevem o caminho de agora.
    await client.query(`ALTER TABLE fechamentos DROP CONSTRAINT IF EXISTS fechamentos_status_check`);
    await client.query(`
      ALTER TABLE fechamentos ADD CONSTRAINT fechamentos_status_check CHECK(status IN (
        'rascunho',      -- financeiro montando (antes: motorista montando)
        'enviado',       -- enviado ao motorista para conferência
        'em_analise',    -- financeiro analisando a contestação
        'contestado',    -- motorista devolveu com ajustes
        'conferido',     -- motorista conferiu e concordou
        'aprovado',      -- financeiro fechou: vai para pagamento
        'reprovado',     -- histórico do fluxo antigo
        'pago'           -- pagamento concluído
      ))`);

    // Quem montou o faturamento, e para qual quinzena.
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS criado_por UUID REFERENCES usuarios(id)`);
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS origem TEXT NOT NULL DEFAULT 'motorista'`);
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS quinzena TEXT`);
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS conferido_em TIMESTAMPTZ`);
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS contestado_em TIMESTAMPTZ`);
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS obs_motorista TEXT`);
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS pago_em TIMESTAMPTZ`);
    await client.query(`ALTER TABLE fechamentos ADD COLUMN IF NOT EXISTS valor_ajustado NUMERIC(12,2)`);
    // Quinzena no formato 202609Q1 / 202609Q2, como a operação já usa.
    await client.query(`
      UPDATE fechamentos SET quinzena = REPLACE(mes_ref,'-','') ||
        CASE WHEN COALESCE(EXTRACT(DAY FROM periodo_inicio), 1) <= 15 THEN 'Q1' ELSE 'Q2' END
       WHERE quinzena IS NULL
    `);

    // ── A linha de rota que o motorista confere ─────────────
    // A planilha da operação traz KM, paradas, frete, pedágio, dom/feriado e
    // deslocamento por rota. É esse detalhe que o motorista precisa ver para
    // saber se o valor está certo — e é sobre ele que ele contesta.
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS num_rota TEXT`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS placa TEXT`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS tipo_viagem TEXT`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS km NUMERIC(10,2)`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS qt_paradas INT`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS valor_km NUMERIC(12,2)`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS valor_parada NUMERIC(12,2)`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS valor_dom_feriado NUMERIC(12,2) NOT NULL DEFAULT 0`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS valor_deslocamento NUMERIC(12,2) NOT NULL DEFAULT 0`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS valor_ajudante NUMERIC(12,2) NOT NULL DEFAULT 0`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS teve_dom_feriado BOOLEAN NOT NULL DEFAULT false`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS teve_ajudante BOOLEAN NOT NULL DEFAULT false`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS indicador TEXT`);
    await client.query(`ALTER TABLE fechamento_itens ADD COLUMN IF NOT EXISTS valor_total NUMERIC(12,2)`);
    // tipo_solicitacao deixou de ser obrigatório: quem monta agora é o financeiro.
    await client.query(`CREATE INDEX IF NOT EXISTS idx_fech_itens_rota ON fechamento_itens(num_rota)`);

    // ── Contestação: o retorno do motorista, linha a linha ──
    // Guardada separada do item de propósito. O que o financeiro enviou não
    // pode ser sobrescrito pelo que o motorista pediu — senão some a prova do
    // que foi combinado, e ninguém consegue auditar a diferença depois.
    await client.query(`
      CREATE TABLE IF NOT EXISTS fechamento_ajustes (
        id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_item        UUID NOT NULL REFERENCES fechamento_itens(id) ON DELETE CASCADE,
        id_fechamento  UUID NOT NULL REFERENCES fechamentos(id) ON DELETE CASCADE,
        campo          TEXT NOT NULL
                         CHECK(campo IN ('frete','qt_paradas','dom_feriado','pedagio','ajudante','km','outro')),
        valor_original NUMERIC(12,2),
        valor_ajustado NUMERIC(12,2),
        observacao     TEXT,
        status         TEXT NOT NULL DEFAULT 'aberto'
                         CHECK(status IN ('aberto','aceito','recusado')),
        resposta       TEXT,
        respondido_em  TIMESTAMPTZ,
        respondido_por UUID REFERENCES usuarios(id),
        criado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_ajustes_fech ON fechamento_ajustes(id_fechamento)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_ajustes_status ON fechamento_ajustes(status)`);

    // ── Descontos do cooperado ──────────────────────────────
    // O motorista precisa enxergar de onde saiu cada valor descontado. Se
    // discordar, contesta pelo mesmo caminho do fechamento.
    await client.query(`
      CREATE TABLE IF NOT EXISTS descontos (
        id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_motorista   UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        id_fechamento  UUID REFERENCES fechamentos(id) ON DELETE SET NULL,
        tipo           TEXT NOT NULL DEFAULT 'outro'
                         CHECK(tipo IN ('avaria','falta','combustivel','adiantamento','multa','epi','manutencao','sla','outro')),
        descricao      TEXT NOT NULL,
        valor          NUMERIC(12,2) NOT NULL,
        data_ref       DATE NOT NULL,
        quinzena       TEXT,
        comprovante    TEXT,
        status         TEXT NOT NULL DEFAULT 'ativo'
                         CHECK(status IN ('ativo','contestado','cancelado','aplicado')),
        contestacao    TEXT,
        contestado_em  TIMESTAMPTZ,
        resposta       TEXT,
        respondido_em  TIMESTAMPTZ,
        criado_por     UUID REFERENCES usuarios(id),
        criado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_descontos_mot ON descontos(id_motorista, data_ref DESC)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_descontos_status ON descontos(status)`);

    // ── Tutorial de primeiro acesso ─────────────────────────
    for (const tabela of ['usuarios', 'motoristas']) {
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS tutorial_visto BOOLEAN NOT NULL DEFAULT false`);
      await client.query(`ALTER TABLE ${tabela} ADD COLUMN IF NOT EXISTS tutorial_visto_em TIMESTAMPTZ`);
    }

    // ══════════════════════════════════════════════════════
    //  O First para de herdar a régua do Last
    // ══════════════════════════════════════════════════════
    // Quando o First foi criado ele nasceu com três linhas de diária copiadas
    // do Last (Fiorino 346,19 · Van 384,69 · VUC 506,02). Era placeholder,
    // mas apareceu como se fosse a política de pagamento: o motorista que
    // migrou para o First continuou vendo "remuneração por perfil" e o
    // financeiro continuou vendo diária onde deveria ver tabela de frete.
    // No First não existe diária — o frete sai da faixa de KM. Então as
    // linhas de exemplo saem, e só elas: o que o admin cadastrou à mão fica.
    await client.query(
      `DELETE FROM operacao_valores ov
        USING operacoes o
        WHERE o.id = ov.id_operacao
          AND o.tipo = 'first'
          AND (ov.perfil_veiculo, ov.valor_diaria, ov.valor_fixo_mensal) IN (
                ('Fiorino / Utilitário', 346.19,  9000),
                ('Van',                  384.69, 10000),
                ('VUC',                  506.02, 13156)
              )`
    );

    // ── Comprovantes anexados pelo motorista ────────────────
    // Até aqui só o escritório anexava arquivo (no desconto). O motorista
    // recebia o fechamento, discordava de um pedágio e não tinha onde pôr o
    // cupom — a prova ia por WhatsApp e sumia. Agora o anexo fica preso ao
    // fechamento (e, quando for o caso, à linha de ajuste que ele abriu).
    await client.query(`
      CREATE TABLE IF NOT EXISTS fechamento_anexos (
        id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_fechamento  UUID NOT NULL REFERENCES fechamentos(id) ON DELETE CASCADE,
        id_ajuste      UUID REFERENCES fechamento_ajustes(id) ON DELETE SET NULL,
        tipo           TEXT NOT NULL DEFAULT 'outro'
                         CHECK(tipo IN ('pedagio','abastecimento','manutencao','nota','recibo','foto','outro')),
        descricao      TEXT,
        nome_arquivo   TEXT,
        arquivo        TEXT NOT NULL,
        enviado_por    TEXT NOT NULL DEFAULT 'motorista'
                         CHECK(enviado_por IN ('motorista','escritorio')),
        criado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_anexos_fech ON fechamento_anexos(id_fechamento)`);

    // ══════════════════════════════════════════════════════
    //  ACEITE DE ROTA PELO MOTORISTA
    // ══════════════════════════════════════════════════════
    // Rota atribuída não é rota confirmada: o motorista aceita ou recusa no
    // sistema, e a recusa vem com motivo. Rotas que já existiam antes desta
    // coluna nasceram "aceitas" — ninguém vai pedir aceite retroativo.
    await client.query(`ALTER TABLE rotas ADD COLUMN IF NOT EXISTS aceite TEXT NOT NULL DEFAULT 'aceita'`);
    await client.query(`ALTER TABLE rotas DROP CONSTRAINT IF EXISTS rotas_aceite_check`);
    await client.query(`ALTER TABLE rotas ADD CONSTRAINT rotas_aceite_check CHECK(aceite IN ('pendente','aceita','recusada'))`);
    await client.query(`ALTER TABLE rotas ADD COLUMN IF NOT EXISTS motivo_recusa TEXT`);
    await client.query(`ALTER TABLE rotas ADD COLUMN IF NOT EXISTS respondida_em TIMESTAMPTZ`);

    // ══════════════════════════════════════════════════════
    //  INDIQUE E GANHE
    // ══════════════════════════════════════════════════════
    // O programa já existia na prática: um motorista trazia outro e recebia
    // por isso. O controle vivia na cabeça de quem lembrava — e discussão
    // sobre "quem indicou fulano" não tem como ser resolvida depois. Agora
    // cada motorista tem um código próprio, o indicado entra carregando esse
    // código desde o cadastro, e o pagamento segue um caminho auditável.
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS codigo_indicacao TEXT UNIQUE`);
    await client.query(`ALTER TABLE convites_motorista ADD COLUMN IF NOT EXISTS codigo_indicacao TEXT`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS indicado_por UUID REFERENCES motoristas(id) ON DELETE SET NULL`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_mot_indicado_por ON motoristas(indicado_por)`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS indicacoes (
        id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        id_indicador   UUID NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
        id_indicado    UUID REFERENCES motoristas(id) ON DELETE SET NULL,
        nome_indicado  TEXT,
        telefone_hash  TEXT,
        codigo_usado   TEXT,
        valor          NUMERIC(12,2),
        status         TEXT NOT NULL DEFAULT 'cadastrado'
                         CHECK(status IN ('cadastrado','aprovado','liberado','pago','recusado','cancelado')),
        motivo         TEXT,
        origem         TEXT NOT NULL DEFAULT 'link'
                         CHECK(origem IN ('link','codigo','manual')),
        aprovado_em    TIMESTAMPTZ,
        liberado_em    TIMESTAMPTZ,
        pago_em        TIMESTAMPTZ,
        id_fechamento  UUID REFERENCES fechamentos(id) ON DELETE SET NULL,
        criado_por     UUID REFERENCES usuarios(id),
        criado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(id_indicado)
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_indic_indicador ON indicacoes(id_indicador, criado_em DESC)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_indic_status ON indicacoes(status)`);

    // Um código curto e legível por motorista, para caber num WhatsApp. Sem
    // as letras e números que se confundem lidos em voz alta (0/O, 1/I).
    const semIndicacao = await client.query(
      `SELECT id, nome FROM motoristas WHERE codigo_indicacao IS NULL`
    );
    const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (const m of semIndicacao.rows) {
      const base = String(m.nome || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, 'X');
      for (let tentativa = 0; tentativa < 12; tentativa++) {
        let sufixo = '';
        for (let i = 0; i < 4; i++) sufixo += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
        const r = await client.query(
          `UPDATE motoristas SET codigo_indicacao = $1
            WHERE id = $2 AND NOT EXISTS (SELECT 1 FROM motoristas x WHERE x.codigo_indicacao = $1)`,
          [base + sufixo, m.id]
        );
        if (r.rowCount) break;
      }
    }

    // Valor padrão da indicação: fica em config para o escritório mudar sem
    // depender de deploy. O financeiro ainda pode alterar caso a caso.
    await client.query(
      `INSERT INTO config (chave, valor) VALUES ('indicacao_valor', '300')
       ON CONFLICT (chave) DO NOTHING`
    );

    await client.query('COMMIT');

    // A migração dos dados sensíveis roda fora da transação do schema, porque
    // precisa cifrar em JavaScript linha a linha.
    await migrarDadosSensiveis();
    console.log('✅ Schema PostgreSQL inicializado.');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

// ══════════════════════════════════════════════════════════
//  Migração dos dados sensíveis (CPF, telefone, CNH)
// ══════════════════════════════════════════════════════════
// Roda a cada boot, mas só faz trabalho na primeira vez (e para linhas novas
// que por algum motivo tenham ficado sem cifrar).
//
// Sem DADOS_SECRET definida a migração NÃO acontece e nada é apagado — é de
// propósito. Cifrar com uma chave improvisada e depois perdê-la é como jogar
// os dados fora; melhor rodar em texto puro avisando alto.
async function migrarDadosSensiveis() {
  const seg = require('../lib/seguranca');

  if (!seg.CRIPTO_ATIVA) {
    const sugestao = require('crypto').randomBytes(32).toString('base64');
    console.warn('\n⚠️  DADOS_SECRET não definida — CPF, telefone e CNH continuam em texto puro no banco.');
    console.warn('   Para ligar a criptografia, defina esta variável de ambiente e reinicie:');
    console.warn(`   DADOS_SECRET=${sugestao}`);
    console.warn('   Guarde essa chave junto com o backup: sem ela os dados cifrados não voltam.\n');
    return;
  }

  const client = await pool.connect();
  try {
    const mot = await client.query(
      `SELECT id, cpf, telefone FROM motoristas
        WHERE (cpf IS NOT NULL AND cpf_enc IS NULL) OR (telefone IS NOT NULL AND telefone_enc IS NULL)`
    );
    for (const m of mot.rows) {
      await client.query(
        `UPDATE motoristas SET
           cpf_enc       = COALESCE(cpf_enc, $1),
           cpf_hash      = COALESCE(cpf_hash, $2),
           telefone_enc  = COALESCE(telefone_enc, $3),
           telefone_hash = COALESCE(telefone_hash, $4)
         WHERE id = $5`,
        [
          m.cpf ? seg.cifrar(m.cpf) : null,
          m.cpf ? seg.indice(m.cpf) : null,
          m.telefone ? seg.cifrar(m.telefone) : null,
          m.telefone ? seg.indice(m.telefone) : null,
          m.id,
        ]
      );
    }

    const docs = await client.query(
      `SELECT id, numero_cnh FROM documentos WHERE numero_cnh IS NOT NULL AND numero_cnh_enc IS NULL`
    );
    for (const d of docs.rows) {
      await client.query('UPDATE documentos SET numero_cnh_enc = $1 WHERE id = $2', [seg.cifrar(d.numero_cnh), d.id]);
    }

    // Só apaga o texto puro depois que a cópia cifrada existe e volta a decifrar
    // igual ao original — uma linha sequer que não confira aborta a limpeza.
    const conferencia = await client.query(
      `SELECT id, cpf, cpf_enc, telefone, telefone_enc FROM motoristas
        WHERE cpf IS NOT NULL OR telefone IS NOT NULL`
    );
    const divergentes = conferencia.rows.filter(r =>
      (r.cpf && seg.decifrar(r.cpf_enc) !== r.cpf) ||
      (r.telefone && seg.decifrar(r.telefone_enc) !== r.telefone)
    );

    if (divergentes.length) {
      console.error(`❌ ${divergentes.length} motorista(s) não conferiram na cifragem — texto puro mantido por segurança.`);
      return;
    }

    const limpo = await client.query(
      `UPDATE motoristas SET cpf = NULL, telefone = NULL
        WHERE (cpf IS NOT NULL OR telefone IS NOT NULL) AND cpf_enc IS NOT NULL`
    );
    const limpoDoc = await client.query(
      `UPDATE documentos SET numero_cnh = NULL WHERE numero_cnh IS NOT NULL AND numero_cnh_enc IS NOT NULL`
    );

    if (mot.rows.length || docs.rows.length || limpo.rowCount || limpoDoc.rowCount) {
      console.log(`🔐 Dados sensíveis cifrados (AES-256-GCM): ${mot.rows.length} motorista(s), ${docs.rows.length} CNH(s).`);
    } else {
      console.log('🔐 Criptografia de dados ativa (AES-256-GCM).');
    }
  } catch (e) {
    console.error('❌ Falha ao migrar dados sensíveis:', e.message);
  } finally {
    client.release();
  }
}

module.exports = { initSchema, migrarDadosSensiveis };
