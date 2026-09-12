import type { ReactNode } from 'react';

/**
 * O texto da Política de Privacidade.
 *
 * Fica no código, versionado, e não numa tabela editável, por um motivo: é
 * um documento que precisa de revisão antes de mudar, e o histórico de quem
 * mudou o quê tem valor jurídico. Mexer aqui obriga a subir `VERSAO` em
 * `backend/lib/politica.js` — senão quem já deu ciência não vê o texto novo.
 *
 * ── O que está escrito aqui é o que o sistema FAZ ─────────────────────
 * Cada item abaixo foi conferido no código, não redigido por modelo:
 *
 * - os campos vêm do schema (`motoristas`, `documentos`, `veiculos`,
 *   `ocorrencias`, `dispositivos_confiaveis`, `auditoria`);
 * - a cifra e o mascaramento vêm de `lib/seguranca.js` e `lib/acesso.js`;
 * - os terceiros vêm do que o sistema realmente integra ou nomeia.
 *
 * Política que promete o que o sistema não faz é pior que nenhuma.
 */

export interface SecaoPolitica {
  titulo: string;
  corpo: ReactNode;
}

export const SECOES: SecaoPolitica[] = [
  {
    titulo: 'Quem trata os seus dados',
    corpo: (
      <>
        A <strong>Imediato Nexway</strong> é a controladora dos dados pessoais tratados neste
        sistema. Tratamos apenas o necessário para manter a parceria de transporte funcionando:
        cadastrar você, montar e pagar o seu faturamento, cumprir exigências legais e manter a
        operação segura.
      </>
    ),
  },
  {
    titulo: 'Quais dados o sistema guarda',
    corpo: (
      <ul>
        <li>
          <strong>Identificação:</strong> nome, CPF, e-mail, telefone, endereço e CEP.
        </li>
        <li>
          <strong>Habilitação e aptidão:</strong> número, categoria e validade da CNH, e a validade
          do exame toxicológico.
        </li>
        <li>
          <strong>Veículo:</strong> placa, modelo, tipo e carroceria.
        </li>
        <li>
          <strong>Operação:</strong> rotas realizadas, quilometragem, paradas, ocorrências
          registradas (com foto, quando você anexa) e o progresso nos treinamentos.
        </li>
        <li>
          <strong>Pagamento:</strong> fechamentos, descontos, espelhos e a sua preferência de
          recebimento.
        </li>
        <li>
          <strong>Acesso:</strong> data e hora de entrada, endereço IP e o tipo de aparelho usado
          (por exemplo, “Chrome no Android”). Não guardamos o histórico de navegação nem montamos
          perfil de comportamento.
        </li>
      </ul>
    ),
  },
  {
    titulo: 'Por que podemos tratar esses dados',
    corpo: (
      <>
        <p>
          A base legal <strong>não é o seu consentimento</strong>, e isso é importante que fique
          claro: sem esses dados não existe contrato de transporte. O tratamento se apoia na Lei
          13.709/2018 (LGPD):
        </p>
        <ul>
          <li>
            <strong>Execução de contrato</strong> (art. 7º, V) — cadastro, rotas, fechamento e
            pagamento.
          </li>
          <li>
            <strong>Obrigação legal e regulatória</strong> (art. 7º, II) — registro na ANTT/RNTRC,
            exigências fiscais e trabalhistas.
          </li>
          <li>
            <strong>Legítimo interesse</strong> (art. 7º, IX) — segurança da carga, da operação e
            do próprio sistema, incluindo o registro de acessos.
          </li>
        </ul>
        <p>
          Como não é consentimento, dar ciência aqui não é permissão que você possa retirar depois
          para continuarmos com o contrato. Esta tela existe para você{' '}
          <strong>saber o que é tratado</strong> — que é um direito seu (art. 9º).
        </p>
      </>
    ),
  },
  {
    titulo: 'Com quem os dados são compartilhados',
    corpo: (
      <>
        <p>Somente com quem a operação exige, e só o necessário para cada finalidade:</p>
        <ul>
          <li>
            <strong>Embarcador/cliente</strong> — dados da rota e do veículo, para liberar o acesso
            ao centro de distribuição.
          </li>
          <li>
            <strong>Gerenciadora de risco</strong> — consulta cadastral exigida para você rodar.
          </li>
          <li>
            <strong>Instituição de pagamento</strong> — dados necessários para emitir o cartão e
            creditar o valor.
          </li>
          <li>
            <strong>Órgãos públicos</strong> — quando houver obrigação legal ou ordem judicial.
          </li>
        </ul>
        <p>Não vendemos dados pessoais e não os cedemos para publicidade de terceiros.</p>
      </>
    ),
  },
  {
    titulo: 'Como os dados são protegidos',
    corpo: (
      <ul>
        <li>
          CPF, telefone e número da CNH ficam <strong>cifrados no banco</strong> (AES-256-GCM). Nem
          quem acessa o banco diretamente lê o número.
        </li>
        <li>
          Senhas nunca são guardadas: fica apenas um resumo criptográfico{' '}
          <strong>(Argon2id)</strong>, que não permite recuperar a senha original.
        </li>
        <li>
          A entrada exige <strong>verificação em duas etapas</strong>.
        </li>
        <li>
          O documento aparece <strong>mascarado</strong> (•••.•••.123-45) para quem não precisa do
          número inteiro, e toda abertura de ficha fica registrada — quem abriu, de quem, e quando.
        </li>
        <li>
          O acesso é por perfil: cada pessoa enxerga apenas as áreas compatíveis com a função dela.
        </li>
      </ul>
    ),
  },
  {
    titulo: 'Por quanto tempo guardamos',
    corpo: (
      <>
        Os dados são mantidos enquanto durar a parceria e, depois dela, pelo prazo exigido pela
        legislação fiscal, trabalhista e de transporte — que é o que nos obriga a conservar
        registros mesmo após o encerramento. Terminado esse prazo, os dados são eliminados ou
        anonimizados.
      </>
    ),
  },
  {
    titulo: 'Os seus direitos',
    corpo: (
      <>
        <p>
          A LGPD (art. 18) garante que você pode, a qualquer momento, pedir: confirmação de que
          tratamos seus dados; acesso a eles; correção do que estiver errado ou desatualizado;
          anonimização ou eliminação do que for desnecessário; portabilidade; e informação sobre
          com quem compartilhamos.
        </p>
        <p>
          Boa parte disso você já resolve sozinho, sem pedir a ninguém: em{' '}
          <strong>Configurações</strong> dá para conferir e corrigir endereço, contato, CNH e
          veículo. Para os demais pedidos, fale com a equipe pelo canal de{' '}
          <strong>Dúvidas</strong> do próprio sistema — o pedido fica registrado com data.
        </p>
      </>
    ),
  },
];
