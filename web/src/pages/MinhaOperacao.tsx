import { useEffect, useMemo, useState } from 'react';

import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import * as operacoesApi from '@/services/operacoes';
import { ModalRegioes, ModalTabelaFrete } from './operacoes/TabelaValores';
import type { LinhaFrete, OperacaoDoMotorista } from '@/services/operacoes';
import { moeda } from '@/utils/mascaras';
import { lPerfilFrete } from '@/utils/rotulos';
import { Icone } from '@/components/layout/Icone';

/**
 * Minha Operação — a tela do motorista.
 *
 * Last e First se pagam por contas diferentes, e a tela é diferente por isso.
 * O comentário do app.js registra por que: mostrar "remuneração por perfil"
 * para quem é do First foi o que fez o motorista que migrou continuar vendo a
 * régua do Last — os números eram do Last e não valiam nada para ele.
 *
 * As duas calculadoras são ESTIMATIVA. O fechamento oficial é montado pelo
 * financeiro e chega em Meu Faturamento. A conta do First é a mesma de
 * backend/lib/frete.js, feita aqui na tela só para o motorista conferir antes:
 * a tabela já veio junto com a operação, então não precisa ir ao servidor a
 * cada tecla.
 */

/** Desconto de SEST/SENAT para pessoa física. Mesma taxa do original. */
const TAXA_PF = 0.03;

const fNum = (n: number): string =>
  Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export function MinhaOperacao() {
  const [op, setOp] = useState<OperacaoDoMotorista | null | undefined>(undefined);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let vivo = true;
    operacoesApi
      .minha()
      .then((r) => vivo && setOp(r))
      .catch((e: unknown) => {
        if (vivo) setErro(e instanceof Error ? e.message : 'Não consegui carregar.');
      });
    return () => {
      vivo = false;
    };
  }, []);

  if (erro) {
    return (
      <section className="sec ativa">
        <h2 className="titulo"><Icone nome="share-2" /> Minha Operação</h2>
        <div className="alerta erro">{erro}</div>
      </section>
    );
  }

  if (op === undefined) {
    return (
      <section className="sec ativa">
        <h2 className="titulo"><Icone nome="share-2" /> Minha Operação</h2>
        <p className="texto-secundario">Carregando…</p>
      </section>
    );
  }

  if (!op) {
    return (
      <section className="sec ativa">
        <h2 className="titulo"><Icone nome="share-2" /> Minha Operação</h2>
        <div className="alerta erro">
          Você ainda não foi vinculado a uma operação. Fale com o administrador.
        </div>
      </section>
    );
  }

  const ehFirst = (op.tipo || 'last') === 'first';

  return (
    <section className="sec ativa">
      <h2 className="titulo">
        <Icone nome={ehFirst ? 'medal' : 'truck'} /> Minha Operação{op.nome ? ` – ${op.nome}` : ''}
      </h2>
      {ehFirst ? <OperacaoFirst op={op} /> : <OperacaoLast op={op} />}
    </section>
  );
}

// ── Blocos comuns ──────────────────────────────────────────────────────────

function ComoFunciona({ op }: { op: OperacaoDoMotorista }) {
  return (
    <div className="bloco bloco-borda-lima">
      <div className="bloco-titulo"><Icone nome="clipboard-list" /> Como Funciona</div>
      <div className="lista-como-funciona">
        <div>
          <Icone nome="map-pin" tamanho={15} /> <span><strong>Local:</strong> {op.local || '—'}</span>
        </div>
        <div>
          <Icone nome="calendar-days" tamanho={15} /> <span><strong>Escala:</strong> {op.escala || '—'}</span>
        </div>
        <div>
          <Icone nome="sunrise" tamanho={15} /> <span><strong>Manhã:</strong> {op.horario_manha || '—'}</span>
        </div>
        <div>
          <Icone nome="sunset" tamanho={15} /> <span><strong>Tarde:</strong> {op.horario_tarde || '—'}</span>
        </div>
        <div>
          <Icone nome="target" tamanho={15} /> <span><strong>SLA mínimo:</strong> {op.sla_minimo || '—'}</span>
        </div>
      </div>
    </div>
  );
}

function Regras({ op }: { op: OperacaoDoMotorista }) {
  return (
    <div className="bloco">
      <div className="bloco-titulo"><Icone nome="alert-triangle" /> Regras Importantes</div>
      <div className="texto-regras">{op.regras || 'Nenhuma regra cadastrada ainda.'}</div>
    </div>
  );
}

function CaixasResultado({
  bruto,
  desconto,
}: {
  bruto: number;
  desconto: number;
}) {
  return (
    <div className="caixas-resultado">
      <div className="caixa-resultado">
        <div className="caixa-resultado-r">Bruto</div>
        <div className="caixa-resultado-v">{moeda(bruto)}</div>
      </div>
      <div className="caixa-resultado">
        <div className="caixa-resultado-r">Desconto</div>
        <div className="caixa-resultado-v cor-vermelha">{moeda(desconto)}</div>
      </div>
      <div className="caixa-resultado destaque">
        <div className="caixa-resultado-r">Líquido</div>
        <div className="caixa-resultado-v grande">{moeda(bruto - desconto)}</div>
      </div>
    </div>
  );
}

function SeletorPessoa({
  valor,
  aoTrocar,
  id,
}: {
  valor: string;
  aoTrocar: (v: string) => void;
  id: string;
}) {
  return (
    <CampoSelect id={id} label="Você é" value={valor} onChange={(e) => aoTrocar(e.target.value)}>
      <option value="pj">Pessoa Jurídica (sem desconto)</option>
      <option value="pf">Pessoa Física (desconto ~3% SEST/SENAT)</option>
    </CampoSelect>
  );
}

// ── Last: fixo mensal + diária por perfil de veículo ───────────────────────

function OperacaoLast({ op }: { op: OperacaoDoMotorista }) {
  const valores = op.valores ?? [];

  const [diaria, setDiaria] = useState(() => String(valores[0]?.valor_diaria ?? 0));
  const [dias, setDias] = useState('');
  const [pedagio, setPedagio] = useState('');
  const [pessoa, setPessoa] = useState('pj');

  const { bruto, desconto } = useMemo(() => {
    const b = (parseFloat(diaria) || 0) * (parseFloat(dias) || 0) + (parseFloat(pedagio) || 0);
    return { bruto: b, desconto: pessoa === 'pf' ? b * TAXA_PF : 0 };
  }, [diaria, dias, pedagio, pessoa]);

  return (
    <>
      <ComoFunciona op={op} />

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="banknote" /> Remuneração por Perfil</div>
        <div className="tabela-rolavel">
          <table className="tabela-valores-op">
            <thead>
              <tr>
                <th>Veículo</th>
                <th className="dir">Fixo Mensal</th>
                <th className="dir">Valor Diária</th>
              </tr>
            </thead>
            <tbody>
              {valores.length === 0 ? (
                <tr>
                  <td colSpan={3} className="celula-vazia">
                    Nenhum valor cadastrado ainda.
                  </td>
                </tr>
              ) : (
                valores.map((vl) => (
                  <tr key={vl.id}>
                    <td><Icone nome="truck" tamanho={13} /> {vl.perfil_veiculo}</td>
                    <td className="dir verde-forte">
                      {vl.valor_fixo_mensal ? moeda(vl.valor_fixo_mensal) : '–'}
                    </td>
                    <td className="dir">{moeda(vl.valor_diaria)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="calculator" /> Calculadora Rápida</div>
        <p className="texto-modal-nota">
          Estimativa rápida do seu ganho. O fechamento oficial é montado pelo financeiro e chega em{' '}
          <strong>Meu Faturamento</strong>.
        </p>

        <div className="grid-2">
          <CampoSelect
            id="calcop-perfil"
            label="Perfil do veículo"
            value={diaria}
            onChange={(e) => setDiaria(e.target.value)}
          >
            {valores.length === 0 ? (
              <option value="0">Nenhum valor cadastrado</option>
            ) : (
              valores.map((vl) => (
                <option key={vl.id} value={vl.valor_diaria}>
                  {vl.perfil_veiculo} — {moeda(vl.valor_diaria)}/dia
                </option>
              ))
            )}
          </CampoSelect>

          <CampoTexto
            id="calcop-dias"
            label="Dias trabalhados"
            type="number"
            min={0}
            placeholder="0"
            value={dias}
            onChange={(e) => setDias(e.target.value)}
          />
        </div>

        <div className="grid-2">
          <CampoTexto
            id="calcop-pedagio"
            label="Pedágio total no período (R$)"
            type="number"
            min={0}
            step={0.01}
            placeholder="0,00"
            value={pedagio}
            onChange={(e) => setPedagio(e.target.value)}
          />
          <SeletorPessoa id="calcop-pessoa" valor={pessoa} aoTrocar={setPessoa} />
        </div>

        <CaixasResultado bruto={bruto} desconto={desconto} />
      </div>

      <Regras op={op} />
    </>
  );
}

// ── First: frete por faixa de KM ───────────────────────────────────────────

function OperacaoFirst({ op }: { op: OperacaoDoMotorista }) {
  const perfis = op.perfis ?? [];
  const kmMax = op.km_maximo ?? 1500;
  const tabelaNome = op.tabela_frete === 'mg' ? 'Minas Gerais' : 'Demais regiões';
  const hub = op.hub;

  const [perfil, setPerfil] = useState(op.perfil_sugerido || perfis[0] || '');
  const [kmIda, setKmIda] = useState('');
  const [qtd, setQtd] = useState('1');
  const [pedagio, setPedagio] = useState('');
  const [pessoa, setPessoa] = useState('pj');

  const [tabelaAberta, setTabelaAberta] = useState<'geral' | 'mg' | null>(null);
  const [regioesAbertas, setRegioesAbertas] = useState(false);

  /**
   * A mesma conta de backend/lib/frete.js:
   *   1) o KM da ida é dobrado (ida + volta);
   *   2) o total precisa caber no teto da tabela;
   *   3) a faixa cruza com o perfil do veículo.
   * Nunca "chuta" um valor: sem faixa, o resultado é erro, não zero calado.
   */
  const calculo = useMemo(() => {
    const km = parseFloat(kmIda) || 0;
    const coletas = Math.max(1, parseInt(qtd, 10) || 1);
    const kmTotal = Math.round(km * 2 * 100) / 100;

    if (!km) return { estado: 'vazio' as const, kmTotal, frete: 0 };
    if (kmTotal > kmMax) return { estado: 'acima' as const, kmTotal, frete: 0 };

    const linha = (op.frete ?? []).find(
      (l: LinhaFrete) => l.perfil === perfil && kmTotal >= l.km_min && kmTotal <= l.km_max
    );
    if (!linha) return { estado: 'sem-faixa' as const, kmTotal, frete: 0 };

    return {
      estado: 'ok' as const,
      kmTotal,
      linha,
      coletas,
      frete: Number(linha.valor) * coletas,
    };
  }, [kmIda, qtd, perfil, op.frete, kmMax]);

  const bruto = calculo.frete + (parseFloat(pedagio) || 0);
  const desconto = pessoa === 'pf' ? bruto * TAXA_PF : 0;
  const p4 = (n: number) => String(n).padStart(4, '0');

  return (
    <>
      <div className="bloco bloco-convite">
        <div className="bloco-titulo"><Icone nome="map-pin" /> Seus dados na operação</div>
        <div className="op-base">
          <div className="op-base-item">
            <div className="op-base-r">Hub de saída</div>
            <div className="op-base-v">
              {hub ? `${hub.cod_hub} · ${hub.cidade_hub}/${hub.uf}` : 'Ainda não definido'}
            </div>
          </div>
          <div className="op-base-item">
            <div className="op-base-r">Tabela de frete</div>
            <div className="op-base-v">{tabelaNome}</div>
          </div>
          <div className="op-base-item">
            <div className="op-base-r">Forma de pagamento</div>
            <div className="op-base-v">Frete por faixa de KM</div>
          </div>
          <div className="op-base-item">
            <div className="op-base-r">Teto da tabela</div>
            <div className="op-base-v">{kmMax} km rodados</div>
          </div>
        </div>

        {!hub && (
          <div className="alerta aviso margem-topo-media">
            Seu hub ainda não foi definido. Enquanto isso a tabela usada é a das demais regiões —
            fale com a operação para confirmar.
          </div>
        )}
      </div>

      <div className="bloco bloco-convite">
        <div className="bloco-titulo"><Icone nome="banknote" /> Como o seu frete é calculado</div>
        <div className="first-passos">
          <div className="first-passo">
            <span className="first-passo-n">1</span>
            <div>
              Mede-se a distância do <strong>1º cliente até o CD</strong>.
            </div>
          </div>
          <div className="first-passo">
            <span className="first-passo-n">2</span>
            <div>
              Esse KM é <strong>dobrado</strong> — conta ida <em>e</em> volta. 100 km de ida = 200 km
              rodados.
            </div>
          </div>
          <div className="first-passo">
            <span className="first-passo-n">3</span>
            <div>
              O total cai numa <strong>faixa de KM</strong> e cruza com o{' '}
              <strong>perfil do seu veículo</strong> na tabela.
            </div>
          </div>
          <div className="first-passo">
            <span className="first-passo-n">4</span>
            <div>O valor da tabela é o frete da coleta. Pedágio é pago à parte.</div>
          </div>
        </div>

        <div className="card-acoes margem-topo-media">
          <button
            type="button"
            className="btn primario sm"
            onClick={() => setTabelaAberta(op.tabela_frete === 'mg' ? 'mg' : 'geral')}
          >
            <Icone nome="table-2" tamanho={15} /> Ver a minha tabela ({tabelaNome})
          </button>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => setTabelaAberta(op.tabela_frete === 'mg' ? 'geral' : 'mg')}
          >
            <Icone nome="table-2" tamanho={15} /> Ver a outra tabela
          </button>
          <button type="button" className="btn ghost sm" onClick={() => setRegioesAbertas(true)}>
            <Icone nome="map-pin" tamanho={15} /> Regiões atendidas{op.total_hubs ? ` (${op.total_hubs})` : ''}
          </button>
        </div>
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="calculator" /> Calculadora do Frete</div>
        <p className="texto-modal-nota">
          Digite o KM só da <strong>ida</strong> — o sistema dobra sozinho. É uma estimativa: o
          fechamento oficial é montado pelo financeiro e chega em <strong>Meu Faturamento</strong>.
        </p>

        <div className="grid-2">
          <CampoSelect
            id="calcf-perfil"
            label="Perfil do veículo"
            value={perfil}
            onChange={(e) => setPerfil(e.target.value)}
          >
            {perfis.length === 0 ? (
              <option value="">Tabela de frete não carregada</option>
            ) : (
              perfis.map((p) => (
                <option key={p} value={p}>
                  {lPerfilFrete(p)}
                </option>
              ))
            )}
          </CampoSelect>

          <CampoTexto
            id="calcf-km"
            label="KM do 1º cliente até o CD (só ida)"
            type="number"
            min={0}
            step={0.1}
            placeholder="0"
            value={kmIda}
            onChange={(e) => setKmIda(e.target.value)}
          />
        </div>

        <div className="grid-2">
          <CampoTexto
            id="calcf-qtd"
            label="Quantas coletas nesse trajeto"
            type="number"
            min={1}
            step={1}
            placeholder="1"
            value={qtd}
            onChange={(e) => setQtd(e.target.value)}
          />
          <CampoTexto
            id="calcf-pedagio"
            label="Pedágio no período (R$)"
            type="number"
            min={0}
            step={0.01}
            placeholder="0,00"
            value={pedagio}
            onChange={(e) => setPedagio(e.target.value)}
          />
        </div>

        <SeletorPessoa id="calcf-pessoa" valor={pessoa} aoTrocar={setPessoa} />

        {calculo.estado === 'acima' && (
          <div className="frete-previa erro" id="calcf-faixa">
            <strong>{fNum(calculo.kmTotal)} km rodados</strong> — a tabela vai até {kmMax} km. Rota
            acima disso é exceção: fale com a operação antes de rodar.
          </div>
        )}

        {calculo.estado === 'sem-faixa' && (
          <div className="frete-previa erro" id="calcf-faixa">
            Não encontrei a faixa de <strong>{fNum(calculo.kmTotal)} km</strong> para o perfil{' '}
            <strong>{perfil || '—'}</strong>.
          </div>
        )}

        {calculo.estado === 'ok' && (
          <div className="frete-previa" id="calcf-faixa">
            <div className="frete-previa-linha">
              <span>Ida</span>
              <strong>{fNum(parseFloat(kmIda) || 0)} km</strong>
            </div>
            <div className="frete-previa-linha">
              <span>Ida + volta</span>
              <strong>{fNum(calculo.kmTotal)} km</strong>
            </div>
            <div className="frete-previa-linha">
              <span>Faixa da tabela</span>
              <strong>
                {p4(calculo.linha.km_min)}-{p4(calculo.linha.km_max)}
              </strong>
            </div>
            <div className="frete-previa-linha">
              <span>Frete por coleta ({perfil})</span>
              <strong>{moeda(calculo.linha.valor)}</strong>
            </div>
            {calculo.coletas > 1 && (
              <div className="frete-previa-linha">
                <span>× {calculo.coletas} coletas</span>
                <strong>{moeda(calculo.frete)}</strong>
              </div>
            )}
          </div>
        )}

        <CaixasResultado bruto={bruto} desconto={desconto} />
      </div>

      <ComoFunciona op={op} />
      <Regras op={op} />

      <ModalTabelaFrete tabela={tabelaAberta} aoFechar={() => setTabelaAberta(null)} />
      <ModalRegioes aberto={regioesAbertas} aoFechar={() => setRegioesAbertas(false)} />
    </>
  );
}
