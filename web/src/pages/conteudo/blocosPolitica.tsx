import type { Politica } from './politicas';
import { Icone } from '@/components/layout/Icone';

/**
 * Os blocos que se repetem entre as políticas.
 *
 * São regra de operação escrita pela empresa, trazida do app.js sem mudar uma
 * palavra: o que é pago à parte, o que é descontado, a meta de 90% de
 * visitação, a documentação exigida e o aviso da ANTT.
 */

// ── Regras (idênticas nas quatro políticas do Last) ────────────────────────

const REGRAS_LAST = [
  {
    ic: 'route',
    titulo: 'Pedágios',
    texto: (
      <>
        Todos os pedágios são pagos <strong>à parte</strong>, não sendo descontados do valor fixo.
      </>
    ),
  },
  {
    ic: 'calendar-days',
    titulo: 'Faltas',
    texto: <>Em caso de falta em dia da escala, será descontado o valor da diária correspondente.</>,
  },
  {
    ic: 'target',
    titulo: 'Meta de sucesso (SLA)',
    texto: (
      <>
        É obrigatório realizar no mínimo <strong>90%</strong> de visitação das entregas da rota. O
        não cumprimento pode gerar desconto no valor da diária por insucesso nas entregas.
      </>
    ),
  },
];

export function BlocoRegrasLast() {
  return (
    <div className="bloco">
      <div className="bloco-titulo"><Icone nome="clipboard-list" /> Regras</div>
      <div className="pol-regras">
        {REGRAS_LAST.map((r) => (
          <div key={r.titulo} className="pol-regra">
            <div className="pol-regra-ic"><Icone nome={r.ic} tamanho={20} /></div>
            <div>
              <strong>{r.titulo}</strong>
              <p>{r.texto}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Fluxo de pagamento ─────────────────────────────────────────────────────

const ETAPAS: Record<'last' | 'first', Array<[string, string, string]>> = {
  first: [
    ['truck', 'Execução das coletas', 'Você coleta nos clientes e leva ao CD.'],
    ['calendar-days', 'Fechamento quinzenal', 'As viagens são consolidadas conforme o período.'],
    ['table-2', 'Cálculo pela tabela', 'O KM rodado define a faixa e o valor do frete.'],
    ['credit-card', 'Pagamento no cartão', 'Via cartão PAGBEM VISA, conforme calendário.'],
    ['banknote', 'Adiantamento (opcional)', 'Até 80% do valor a receber, semanalmente.'],
    ['refresh-cw', 'Continuidade', 'Com o pagamento realizado, você segue na operação.'],
  ],
  last: [
    ['truck', 'Execução das rotas', 'Você realiza as entregas conforme a programação e escala.'],
    ['calendar-days', 'Fechamento quinzenal', 'As viagens são consolidadas conforme o período de fechamento.'],
    ['bar-chart-3', 'Emissão de relatórios', 'Relatórios de entregas e indicadores validados pela operação.'],
    ['credit-card', 'Pagamento no cartão', 'Via cartão PAGBEM VISA, conforme calendário.'],
    ['banknote', 'Adiantamento (opcional)', 'Até 80% do valor a receber, semanalmente.'],
    ['refresh-cw', 'Continuidade', 'Com o pagamento realizado, você segue na operação conforme sua escala.'],
  ],
};

export function BlocoFluxoPagamento({ modo }: { modo: 'last' | 'first' }) {
  return (
    <div className="bloco">
      <div className="bloco-titulo"><Icone nome="credit-card" /> Fluxo de pagamento</div>
      <div className="pol-fluxo">
        {ETAPAS[modo].map(([ic, t, d], i) => (
          <div key={t} className="pol-etapa">
            <div className="pol-etapa-n">{String(i + 1).padStart(2, '0')}</div>
            <div className="pol-etapa-ic"><Icone nome={ic} tamanho={20} /></div>
            <div className="pol-etapa-t">{t}</div>
            <div className="pol-etapa-d">{d}</div>
          </div>
        ))}
      </div>

      <div className="grid-2 margem-topo-grande">
        <div>
          <div className="sub-titulo"><Icone nome="calendar-days" /> Calendário</div>
          <table className="tabela-frete tabela-estreita">
            <thead>
              <tr>
                <th>Fechamento</th>
                <th>Data de pagamento</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Viagens de 01 a 15</td>
                <td>Dia 05 do mês seguinte</td>
              </tr>
              <tr>
                <td>Viagens de 16 a 31</td>
                <td>Dia 20 do mês seguinte</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
          <div className="sub-titulo"><Icone nome="banknote" /> Adiantamento semanal (opcional)</div>
          <div className="pol-texto">
            Até <strong className="pol-percentual">80%</strong> do valor a receber.
            <br />
            Solicitação opcional, de acordo com o perfil do parceiro.
            <br />
            Valor disponível mediante análise e liberação.
            <br />
            Ajuda no fluxo de caixa para o dia a dia.
          </div>
        </div>
      </div>

      <div className="dica margem-topo">
        Sem adiantamento semanal, o pagamento é realizado após 30 dias, conforme a data de
        fechamento correspondente ao período das viagens.
      </div>
    </div>
  );
}

// ── Documentação ───────────────────────────────────────────────────────────

const DOCS_COMUNS = [
  'CNH do proprietário e do motorista (necessário exercer atividade remunerada)',
  'Ajudantes: documentação para cadastro (RG/CPF ou CNH)',
  'CNH nas categorias C, D, E: exame toxicológico atualizado (obrigatório)',
  'CRLV com exercício do ano atual',
  'ANTT e extrato',
  'Comprovante de residência',
  'PIS do proprietário e do motorista',
  'RG, frente e verso',
];

export function BlocoDocumentacao({ modo }: { modo: 'last' | 'first' }) {
  const ehFirst = modo === 'first';
  const docs = ehFirst
    ? [
        ...DOCS_COMUNS,
        'Certificado de Treinamento de Direção Defensiva (SEST/SENAT ou outra empresa certificada)',
      ]
    : DOCS_COMUNS;

  return (
    <div className="bloco">
      <div className="bloco-titulo"><Icone nome="file-text" /> Documentação para cadastro</div>
      <p className="texto-secundario margem-baixo">
        Gerenciadora de risco: <strong className="texto-forte">{ehFirst ? 'ATLAS GR' : 'GUEP GR'}</strong> · Veículos{' '}
        {ehFirst ? (
          <>
            com menos de <strong className="texto-forte">15 anos</strong>
          </>
        ) : (
          <>
            até <strong className="texto-forte">20 anos</strong>
          </>
        )}{' '}
        de fabricação.
      </p>
      <ul className="pol-lista">
        {docs.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      <div className="dica margem-topo-menor">
        <strong>Pessoa Jurídica:</strong> apresentar Cadastro de Contribuintes de ICMS.
        {ehFirst && (
          <>
            <br />
            <strong>Diferencial:</strong> veículos com rastreador.
          </>
        )}
      </div>
    </div>
  );
}

// ── Aviso da ANTT ──────────────────────────────────────────────────────────

export function BlocoAntt() {
  return (
    <div className="bloco bloco-antt">
      <div className="bloco-titulo"><Icone nome="alert-triangle" /> Aviso — Registro na ANTT (RNTRC)</div>
      <p className="pol-aviso-forte">
        A Imediato Nexway não faz pagamento sem vínculo na ANTT.
      </p>
      <div className="pol-texto">
        A ANTT regula, supervisiona e fiscaliza as atividades de prestação de serviços e de
        exploração da infraestrutura de transportes exercidas por terceiros.
        <br />
        <br />
        <strong className="texto-forte">
          O registro é obrigatório para todos os veículos que executem transporte rodoviário de
          carga com capacidade útil igual ou superior a 500 kg.
        </strong>
        <br />
        <br />
        O veículo de carga com placa vermelha precisa estar cadastrado no site da ANTT, assim como o
        condutor que trabalha no transporte de carga. Quem trabalha com transporte de carga sem
        possuir o RNTRC está cometendo uma infração.
      </div>
      <div className="alerta erro margem-topo-media texto-menor">
        Em caso de venda, troca do veículo ou alteração para placa Mercosul, contate nossa equipe{' '}
        <strong>imediatamente</strong> para as orientações de movimentação de cadastro e registro na
        ANTT.
      </div>
    </div>
  );
}

// ── EPIs ───────────────────────────────────────────────────────────────────

const EPIS_OBRIGATORIOS = [
  'Proteção de mão — luva Cut Oil 10.19.041.41 (CA 36606)',
  'Proteção de pé — bota Safetline (CA 7589)',
  'Proteção de cabeça — casquete Prime Gold (CA 38.352)',
  'Visibilidade — colete de alta visibilidade (padrão)',
];

const PROIBIDOS: Array<[string, string]> = [
  ['Anéis e jóias', 'risco de enroscar em carrocerias, pacotes e paleteiras, causando cortes ou fraturas'],
  ['Brincos, piercings e adornos de corpo', 'risco gravíssimo de enroscar, causando cortes profundos, avulsões e mutilações'],
  ['Bonés comuns', 'apenas no formato de casquete, pela segurança em caso de queda de pacotes'],
  ['Colete em X', 'risco de enroscar em veículos em movimento, causando queda e atropelamento'],
];

export function BlocoEpis() {
  return (
    <div className="bloco">
      <div className="bloco-titulo"><Icone nome="hard-hat" /> Guia de segurança no trabalho</div>
      <div className="grid-2">
        <div>
          <div className="sub-titulo sub-titulo-verde"><Icone nome="check-circle-2" /> EPIs obrigatórios</div>
          <ul className="pol-lista">
            {EPIS_OBRIGATORIOS.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="sub-titulo sub-titulo-vermelho"><Icone nome="ban" /> Acessórios e itens proibidos</div>
          <ul className="pol-lista pol-lista-nao">
            {PROIBIDOS.map(([titulo, motivo]) => (
              <li key={titulo}>
                <strong>{titulo}</strong> — {motivo}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="dica margem-topo-menor">
        Proibido o uso visível de adereços de orelha, nariz, lábios ou qualquer outro local onde o
        enroscamento seja um risco.
      </div>
    </div>
  );
}

// ── Capa ───────────────────────────────────────────────────────────────────

export function CapaPolitica({ p }: { p: Politica }) {
  return (
    <div className="pol-capa">
      <div className="pol-capa-selo">
        <><Icone nome={p.tipo === 'first' ? 'package' : 'truck'} tamanho={13} /> Operação {p.tipo === 'first' ? 'First' : 'Last'}</>
      </div>
      <h3 className="pol-capa-titulo">{p.nome}</h3>
      <p className="pol-capa-sub">{p.sub}</p>
      <p className="pol-capa-lema">“Servir com paixão, conectando caminhos, pessoas e sonhos.”</p>
      {p.pdf && (
        <a
          className="btn outline sm botao-link margem-topo-media"
          href={p.pdf}
          download
          target="_blank"
          rel="noopener"
        >
          <Icone nome="download" tamanho={15} /> Baixar a apresentação em PDF
        </a>
      )}
    </div>
  );
}
