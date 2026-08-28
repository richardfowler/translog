// backend/db/schema.js
// Cria todas as tabelas no PostgreSQL se não existirem
const { pool } = require('./index');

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
        senha_hash      TEXT,
        status          TEXT NOT NULL DEFAULT 'pendente'
                          CHECK(status IN ('pendente','aprovado','suspenso','inativo')),
        criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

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
