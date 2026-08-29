// backend/db/schema.js
// Cria todas as tabelas no PostgreSQL se não existirem
const { pool } = require('./index');
const { POLITICA_VALORES, TREINAMENTOS, SOBRE_EMPRESA } = require('./conteudo-seed');

async function initSchema() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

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
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS status_pagbem TEXT NOT NULL DEFAULT 'nao_iniciado'`);
    await client.query(`ALTER TABLE motoristas ADD COLUMN IF NOT EXISTS obs_pagbem TEXT`);

    // Seed inicial (só roda em banco novo, sem nenhuma operação ainda)
    const opCount = await client.query('SELECT COUNT(*)::int AS n FROM operacoes');
    if (opCount.rows[0].n === 0) {
      const seed = await client.query(`
        INSERT INTO operacoes (nome, local, escala, horario_manha, horario_tarde, sla_minimo, regras) VALUES
        ('First', 'A definir pelo administrador', '6 dias por semana, folgas intercaladas', 'Início às 07h00', 'Início às 13h30', 'Mínimo 90% da rota entregue', 'Pedágios pagos à parte · Adiantamento de até 80% semanal'),
        ('XD',    'A definir pelo administrador', '6 dias por semana, folgas intercaladas', 'Início às 07h00', 'Início às 13h30', 'Mínimo 90% da rota entregue', 'Pedágios pagos à parte · Adiantamento de até 80% semanal')
        RETURNING id, nome
      `);
      for (const op of seed.rows) {
        await client.query(
          `INSERT INTO operacao_valores (id_operacao, perfil_veiculo, valor_diaria, valor_fixo_mensal) VALUES
           ($1,'Fiorino / Utilitário',346.19,9000),
           ($1,'Van',384.69,10000),
           ($1,'VUC',506.02,13156)`,
          [op.id]
        );
      }
      console.log('✅ Operações First/XD criadas com valores de exemplo — revise em Fechamentos › Operações.');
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

    await client.query(`CREATE INDEX IF NOT EXISTS idx_fechamentos_mot    ON fechamentos(id_motorista)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_fechamentos_status ON fechamentos(status)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_fech_itens_fech    ON fechamento_itens(id_fechamento)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_espelhos_mot       ON espelhos_pagamento(id_motorista)`);

<<<<<<< HEAD
    // ── Conteúdo inicial das abas do motorista (só grava se ainda não existir) ──
    const seedConteudo = [
      ['politica_valores', POLITICA_VALORES],
      ['treinamentos', TREINAMENTOS],
      ['sobre_empresa', SOBRE_EMPRESA],
    ];
    for (const [chave, valor] of seedConteudo) {
      await client.query(
        `INSERT INTO config (chave, valor) VALUES ($1,$2) ON CONFLICT (chave) DO NOTHING`,
        [chave, valor]
      );
    }

=======
>>>>>>> c380fa9320ffd4e4daf3cdb61f1bb04574a1ed41
    await client.query('COMMIT');
    console.log('✅ Schema PostgreSQL inicializado.');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

module.exports = { initSchema };
