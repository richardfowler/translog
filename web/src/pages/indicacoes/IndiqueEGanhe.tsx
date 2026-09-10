import { useEffect, useState } from 'react';

import { Badge, Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { useToast } from '@/contexts/ToastContext';
import * as indicacoesApi from '@/services/indicacoes';
import type { MinhasIndicacoes } from '@/services/indicacoes';
import { copiarTexto } from '@/utils/area-transferencia';
import { fData } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';
import { infoIndic } from './statusIndicacao';
import { Icone } from '@/components/layout/Icone';

/**
 * Indique e Ganhe — a tela do motorista.
 *
 * Ele passa o código para quem quer trazer; quando o cadastro do indicado é
 * aprovado E o primeiro fechamento dele é pago, a bonificação é liberada.
 * A regra dos quatro passos está escrita na tela de propósito: era ela que
 * gerava a maior parte das perguntas ao escritório.
 */
export function IndiqueEGanhe() {
  const toast = useToast();
  const [dados, setDados] = useState<MinhasIndicacoes | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let vivo = true;
    indicacoesApi
      .minhas()
      .then((d) => vivo && setDados(d))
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
        <h2 className="titulo">Indique e Ganhe</h2>
        <div className="alerta erro">{erro}</div>
      </section>
    );
  }

  if (!dados) {
    return (
      <section className="sec ativa">
        <h2 className="titulo">Indique e Ganhe</h2>
        <Carregando />
      </section>
    );
  }

  const codigo = dados.codigo || '';
  const link = `${location.origin}/cadastro-motorista?indicacao=${encodeURIComponent(codigo)}`;
  const textoWhatsapp = `Vem dirigir comigo na imediato nexway! Use o meu código de indicação ${codigo} no cadastro: ${link}`;

  const copiar = (texto: string, msg: string) =>
    void copiarTexto(
      texto,
      () => toast('ok', msg),
      (t) => toast('aviso', `Copie manualmente: ${t}`)
    );

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">Indique e Ganhe</h2>
      </div>

      <div className="bloco bloco-convite">
        <div className="bloco-titulo"><Icone nome="gift" /> Seu código de indicação</div>
        <p className="texto-secundario margem-baixo">
          Passe o seu código para quem você quer trazer. Quando o cadastro dele for aprovado e o
          primeiro fechamento dele for pago, a sua bonificação de{' '}
          <strong>{moeda(dados.valor_atual)}</strong> é liberada.
        </p>

        <div className="codigo-indic">
          <div className="codigo-indic-valor">{codigo || '—'}</div>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => copiar(codigo, 'Código copiado!')}
          >
            <Icone nome="clipboard-copy" tamanho={15} /> Copiar código
          </button>
        </div>

        <div className="card-acoes margem-baixo">
          <button
            type="button"
            className="btn primario sm"
            onClick={() => copiar(link, 'Link copiado!')}
          >
            <Icone nome="link" tamanho={15} /> Copiar link de cadastro
          </button>
          <a
            className="btn ghost sm link-sem-sublinhado"
            target="_blank"
            rel="noopener"
            href={`https://wa.me/?text=${encodeURIComponent(textoWhatsapp)}`}
          >
            <Icone nome="message-square" tamanho={15} /> Enviar no WhatsApp
          </a>
        </div>
      </div>

      <div className="stats">
        <div className="stat destaque">
          <div className="stat-v">{moeda(dados.a_receber)}</div>
          <div className="stat-r">A receber</div>
        </div>
        <div className="stat">
          <div className="stat-v">{moeda(dados.recebido)}</div>
          <div className="stat-r">Já recebido</div>
        </div>
        <div className="stat">
          <div className="stat-v">{dados.em_andamento}</div>
          <div className="stat-r">Em andamento</div>
        </div>
        <div className="stat">
          <div className="stat-v">{dados.total}</div>
          <div className="stat-r">Total de indicações</div>
        </div>
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="users" /> Quem você indicou</div>
        {dados.indicacoes.length === 0 ? (
          <Vazio icone="users">
            Você ainda não indicou ninguém. Mande o seu código para quem dirige bem!
          </Vazio>
        ) : (
          <div className="cards">
            {dados.indicacoes.map((i) => {
              const st = infoIndic(i.status);
              return (
                <div className="card" key={i.id}>
                  <div className="card-h">
                    <div>
                      <div className="card-nome">
                        <Icone nome={st.ic} tamanho={13} /> {i.indicado_nome || i.nome_indicado || 'Cadastro em andamento'}
                      </div>
                      <div className="card-sub">Indicado em {fData(i.criado_em)}</div>
                    </div>
                    <Badge status={st.badge}>{st.rotulo}</Badge>
                  </div>
                  <div className="card-meta">
                    <Tag><Icone nome="banknote" tamanho={12} /> {moeda(i.valor)}</Tag>
                    {i.pago_em && <Tag><Icone nome="party-popper" tamanho={12} /> Pago em {fData(i.pago_em)}</Tag>}
                  </div>
                  {st.ajuda && <div className="indic-passo">{st.ajuda}</div>}
                  {i.motivo && <div className="indic-passo indic-passo-recusa">{i.motivo}</div>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="circle-help" /> Como funciona</div>
        <div className="first-passos">
          <div className="first-passo">
            <span className="first-passo-n">1</span>
            <div>
              Você passa o <strong>seu código</strong> para o motorista que quer indicar.
            </div>
          </div>
          <div className="first-passo">
            <span className="first-passo-n">2</span>
            <div>Ele usa o código no cadastro — é o que registra que a indicação foi sua.</div>
          </div>
          <div className="first-passo">
            <span className="first-passo-n">3</span>
            <div>
              O cadastro dele é <strong>aprovado</strong> pelo escritório.
            </div>
          </div>
          <div className="first-passo">
            <span className="first-passo-n">4</span>
            <div>
              Ele roda e recebe o <strong>primeiro fechamento</strong>. Aí a sua bonificação é
              liberada.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
