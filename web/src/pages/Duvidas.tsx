import { useState, type ReactNode } from 'react';

import { CampoArea } from '@/components/ui/Campo';
import { useAuth } from '@/contexts/AuthContext';
import * as operacionalApi from '@/services/operacional';
import { Icone } from '@/components/layout/Icone';

/**
 * Dúvidas Frequentes.
 *
 * O conteúdo é fixo e escrito pela operação — as respostas foram trazidas do
 * index.html sem mudar uma palavra, porque são regra de pagamento, não texto
 * de tela: prazo de crédito, teto do adiantamento, o desconto de 3% de quem
 * tem ANTT como pessoa física.
 *
 * A dúvida que não está na lista vira um feedback do tipo `sugestao` com o
 * prefixo "❓ DÚVIDA:", que é como a equipe separa uma coisa da outra na tela
 * de Feedbacks. Isso é do original e foi mantido tal e qual.
 */

interface Pergunta {
  q: string;
  a: ReactNode;
}

interface BlocoFaq {
  titulo: string;
  /** Nome no registro do <Icone>. Antes o desenho vinha colado no título. */
  ic: string;
  /** A borda verde à esquerda do bloco de pagamento parcial, como no original. */
  destaque?: boolean;
  perguntas: Pergunta[];
}

const FAQ: BlocoFaq[] = [
  {
    titulo: 'Ciclo de Pagamentos',
    ic: 'banknote',
    perguntas: [
      { q: 'Quando recebo pelos dias 1 a 15?', a: <>No dia <strong>5 do mês seguinte</strong>.</> },
      { q: 'Quando recebo pelos dias 16 a 31?', a: <>No dia <strong>20 do mês seguinte</strong>.</> },
      {
        q: 'A remuneração é mensal ou quinzenal?',
        a: <>O formato é <strong>quinzenal</strong>, com dois fechamentos por mês.</>,
      },
    ],
  },
  {
    titulo: 'Recebi só uma parte do valor — e agora?',
    ic: 'scale',
    destaque: true,
    perguntas: [
      {
        q: 'Ainda não caiu nada na minha conta',
        a: (
          <>
            Caso você ainda não tenha recebido, peço que{' '}
            <strong>aguarde até o final do dia</strong>, pois todos os pagamentos serão concluídos.
          </>
        ),
      },
      {
        q: 'Recebeu apenas um valor?',
        a: (
          <>
            Caso tenha recebido apenas um valor menor do que o esperado, pode ser porque parte das
            suas rotas foi registrada como <strong>SPOT</strong>.
            <br />
            <br />
            As rotas <strong>SPOT</strong> e <strong>SDD</strong> possuem processos de pagamento
            diferentes e são lançadas separadamente. Por isso, os valores das rotas SPOT podem ser
            creditados antes dos valores SDD ou vice-versa. Dessa forma, é normal que os pagamentos
            do mesmo período <strong>não caiam todos ao mesmo tempo</strong>.
          </>
        ),
      },
      {
        q: 'E o espelho do pagamento?',
        a: (
          <>
            Peço, por gentileza, que aguardem a conclusão das emissões antes de considerar que
            existe algum valor pendente. Assim que finalizar tudo, enviarei os espelhos referentes
            (de acordo com quem solicitou via link).
          </>
        ),
      },
    ],
  },
  {
    titulo: 'Adiantamentos Semanais',
    ic: 'wallet',
    perguntas: [
      {
        q: 'Quando posso solicitar adiantamento?',
        a: <>Na semana <strong>seguinte</strong> à semana trabalhada.</>,
      },
      {
        q: 'Qual o percentual máximo de adiantamento?',
        a: <>Até <strong>80%</strong> do valor dos fretes realizados na semana.</>,
      },
      {
        q: 'O que acontece com os 20% restantes?',
        a: (
          <>
            São retidos e creditados nas <strong>datas oficiais de fechamento</strong> (dia 5 ou dia
            20).
          </>
        ),
      },
    ],
  },
  {
    titulo: 'Vínculo ANTT e Tributação',
    ic: 'clipboard-list',
    perguntas: [
      {
        q: 'Tenho ANTT como Pessoa Física. Tem desconto?',
        a: <>Sim. Será aplicado desconto de <strong>3%</strong> referente ao SEST/SENAT e INSS.</>,
      },
      {
        q: 'Tenho ANTT como Pessoa Jurídica. Tem desconto?',
        a: <><strong>Não.</strong> Assume-se que os tributos são recolhidos diretamente pela empresa.</>,
      },
      {
        q: 'O pagamento depende da ANTT?',
        a: (
          <>
            Sim. A liberação dos pagamentos é feita conforme o{' '}
            <strong>cadastro do veículo na ANTT</strong>.
          </>
        ),
      },
    ],
  },
  {
    titulo: 'Cartões de Pagamento',
    ic: 'credit-card',
    perguntas: [
      {
        q: 'Quais cartões são usados?',
        a: <>Cartão corporativo com funções completas para saque, transferência e débito.</>,
      },
      {
        q: 'O que posso fazer com o cartão?',
        a: <>Saques, transferências e pagamentos na <strong>função débito</strong>.</>,
      },
      {
        q: 'Como recebo o cartão?',
        a: <>Presencialmente com o dispatcher ou enviado para o seu <strong>endereço</strong>.</>,
      },
    ],
  },
];

export function Duvidas() {
  return (
    <section className="sec ativa">
      <h2 className="titulo"><Icone nome="circle-help" /> Dúvidas Frequentes</h2>

      {FAQ.map((bloco) => (
        <div key={bloco.titulo} className={`bloco${bloco.destaque ? ' bloco-destacado' : ''}`}>
          <div className="bloco-titulo">
            <Icone nome={bloco.ic} /> {bloco.titulo}
          </div>
          <div className="faq-lista">
            {bloco.perguntas.map((p) => (
              <div key={p.q} className="faq-item">
                <div className="faq-q">{p.q}</div>
                <div className="faq-a">{p.a}</div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <EnviarDuvida />
    </section>
  );
}

function EnviarDuvida() {
  const { usuario } = useAuth();
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState<{ tipo: 'aviso' | 'ok' | 'erro'; texto: string } | null>(null);

  async function enviar() {
    const msg = texto.trim();
    if (!msg || msg.length < 5) {
      setAviso({ tipo: 'aviso', texto: 'Digite sua dúvida antes de enviar.' });
      return;
    }
    try {
      // O prefixo é o que separa dúvida de sugestão na tela de Feedbacks. O ❓
      // fica: ele não é ícone de interface, é parte do TEXTO gravado no banco,
      // e todas as dúvidas já registradas têm esse prefixo. Trocar aqui faria
      // as antigas e as novas pararem de casar na busca da equipe.
      await operacionalApi.criarFeedback({
        id_motorista: usuario?.perfil === 'motorista' ? usuario.id : null,
        tipo: 'sugestao',
        mensagem: `❓ DÚVIDA: ${msg}`,
      });
      setAviso({ tipo: 'ok', texto: 'Dúvida enviada! Nossa equipe vai responder em breve.' });
      setTexto('');
    } catch (e) {
      setAviso({
        tipo: 'erro',
        texto: (e instanceof Error ? e.message : 'Não consegui enviar.'),
      });
    }
  }

  return (
    <div className="bloco">
      <div className="bloco-titulo"><Icone nome="message-square-plus" /> Tem alguma dúvida não respondida?</div>

      <CampoArea
        id="faq-duvida"
        label="Sua dúvida"
        rows={3}
        placeholder="Digite sua dúvida aqui…"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setAviso(null);
        }}
      />

      <button type="button" className="btn primario sm" onClick={() => void enviar()}>
        Enviar como Feedback
      </button>

      {aviso && <div className={`alerta ${aviso.tipo} margem-topo`}>{aviso.texto}</div>}
    </div>
  );
}
