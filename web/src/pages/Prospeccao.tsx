import { Icone, type NomeIcone } from '@/components/layout/Icone';
import { Badge } from '@/components/ui/Estado';

/**
 * Prospecção — a área que ainda vai existir.
 *
 * A tela é declaradamente um lugar reservado: não busca nada e não grava
 * nada. Ela existe para o time saber o que está por vir e onde o painel de BI
 * vai entrar. Os quatro indicadores mostram "—" de propósito — número
 * inventado aqui viraria decisão errada lá fora.
 */

const INDICADORES: Array<{ icone: NomeIcone; rotulo: string; destaque?: boolean }> = [
  { icone: 'user-plus', rotulo: 'Leads no mês', destaque: true },
  { icone: 'phone-call', rotulo: 'Em contato' },
  { icone: 'file-check-2', rotulo: 'Em análise' },
  { icone: 'trending-up', rotulo: 'Taxa de conversão' },
];

const PREVISTO: Array<{ icone: NomeIcone; titulo: string; texto: string }> = [
  {
    icone: 'user-plus',
    titulo: 'Cadastro de leads',
    texto:
      'Candidato a agregado registrado com origem (indicação, redes sociais, parceiro) e responsável pelo contato.',
  },
  {
    icone: 'git-branch',
    titulo: 'Funil de captação',
    texto:
      'Etapas de novo → contatado → em análise → aprovado → virou motorista, com o tempo gasto em cada uma.',
  },
  {
    icone: 'bar-chart-3',
    titulo: 'Indicadores no BI',
    texto:
      'Conversão por origem, custo por motorista captado e tempo médio até a primeira rota.',
  },
  {
    icone: 'link',
    titulo: 'Ligação com o cadastro',
    texto:
      'Lead aprovado vira motorista sem redigitar nada — os dados já validados seguem para a aba Motoristas.',
  },
];

export function Prospeccao() {
  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">
          <Icone nome="target" /> Prospecção
        </h2>
        <Badge status="em_analise">Em construção</Badge>
      </div>

      <p className="texto-intro-secao">
        Esta área vai concentrar a captação de novos motoristas agregados e receber a integração
        com o BI da empresa. Abaixo estão os indicadores previstos — os números aparecem assim que
        a integração for ligada.
      </p>

      <div className="stats" id="prospeccao-stats">
        {INDICADORES.map((i) => (
          <div key={i.rotulo} className={`stat${i.destaque ? ' destaque' : ''}`}>
            <span className="stat-ic">
              <Icone nome={i.icone} />
            </span>
            <div className="stat-v sem-numero">—</div>
            <div className="stat-l">{i.rotulo}</div>
          </div>
        ))}
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="bar-chart-3" tamanho={15} /> Painel de BI</div>
        <div className="bi-reservado">
          <div className="bi-reservado-ic">
            <Icone nome="bar-chart-3" />
          </div>
          <div className="bi-reservado-titulo">Espaço reservado para o painel</div>
          <p className="bi-reservado-txt">
            Quando o painel de BI estiver definido, ele é exibido aqui dentro, ocupando toda esta
            área — sem o time precisar sair do TransLog para acompanhar a captação.
          </p>
        </div>
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="compass" tamanho={15} /> O que vem nesta aba</div>
        <div className="prospec-lista">
          {PREVISTO.map((p) => (
            <div key={p.titulo} className="prospec-item">
              <div className="prospec-item-ic">
                <Icone nome={p.icone} />
              </div>
              <div>
                <div className="prospec-item-titulo">{p.titulo}</div>
                <div className="prospec-item-txt">{p.texto}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
