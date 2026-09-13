import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { Icone } from '@/components/layout/Icone';

/**
 * Telas de erro do sistema.
 *
 * São três situações com três saídas diferentes — por isso não é uma tela só
 * com o texto trocado:
 *
 *  - Página não encontrada (404): endereço que não existe. Aparece DENTRO da
 *    moldura, com o menu de pé, e oferece voltar ao Dashboard.
 *  - Falha de tela: um componente quebrou ao desenhar. O que estava salvo
 *    continua salvo; recarregar costuma resolver.
 *  - Sistema fora do ar (503): servidor ou banco não respondem. Não há o que a
 *    pessoa possa fazer além de esperar — então a tela confere sozinha e volta
 *    ao sistema quando ele responder.
 *
 * Nenhuma delas afirma o que não sabe: não fala em "manutenção programada" nem
 * dá prazo, porque a tela não tem como saber nenhuma das duas coisas.
 */

const LOGO = '/img/logo-nexway-claro.png';

interface TelaErroProps {
  /** O número grande. Sem ele, entra o ícone no lugar. */
  codigo?: string;
  icone: string;
  sobretitulo: string;
  titulo: string;
  children: ReactNode;
  detalhe?: ReactNode;
  acoes: ReactNode;
  /** Dentro da moldura do app (menu e topbar de pé), em vez de tela cheia. */
  embutida?: boolean;
}

export function TelaErro({
  codigo,
  icone,
  sobretitulo,
  titulo,
  children,
  detalhe,
  acoes,
  embutida = false,
}: TelaErroProps) {
  // Dentro da moldura a página já tem a própria hierarquia; em tela cheia,
  // este é o título principal.
  const Titulo = embutida ? 'h2' : 'h1';

  return (
    <section className={`erro-palco${embutida ? ' embutida' : ''}`} aria-labelledby="erro-titulo">
      <div className="erro-cartao">
        <span className="erro-canto" aria-hidden="true" />

        {/* Em tela cheia não há menu, então o logo é a saída — e leva ao
            início, como o logo de dentro do sistema. Recarrega de propósito:
            depois de uma falha, começar do zero é o caminho seguro. */}
        {!embutida && (
          <button
            type="button"
            className="erro-logo"
            onClick={() => window.location.assign('/')}
            aria-label="Imediato Nexway — ir para o Dashboard"
          >
            <img src={LOGO} alt="" />
          </button>
        )}

        {/* O desenho é uma rota que saiu e perdeu o destino: o trecho feito em
            verde, o resto pontilhado até um ponto que não se fecha. */}
        <div className="erro-marca" aria-hidden="true">
          {codigo ? (
            <span className="erro-codigo">{codigo}</span>
          ) : (
            <span className="erro-icone">
              <Icone nome={icone} tamanho={34} />
            </span>
          )}
          <svg className="erro-rota" viewBox="0 0 240 44">
            <circle className="inicio" cx="8" cy="34" r="5" />
            <path className="feito" d="M8 34 C 44 34, 58 10, 96 10 S 142 30, 162 28" />
            <path className="perdido" d="M162 28 C 186 26, 200 18, 218 18" />
            <circle className="destino" cx="228" cy="18" r="8" />
          </svg>
        </div>

        <p className="erro-sobretitulo">
          <Icone nome={icone} tamanho={14} /> {sobretitulo}
        </p>
        <Titulo id="erro-titulo" className="erro-titulo">
          {titulo}
        </Titulo>
        <p className="erro-texto">{children}</p>
        {detalhe ? <div className="erro-detalhe">{detalhe}</div> : null}
        <div className="erro-acoes">{acoes}</div>
      </div>
    </section>
  );
}

// ── 404 ────────────────────────────────────────────────────────────────────

export function PaginaNaoEncontrada() {
  const navegar = useNavigate();
  const { pathname } = useLocation();

  // O react-router guarda a posição no histórico em `idx`. Zero quer dizer que
  // a pessoa chegou direto neste endereço: "voltar" a tiraria do sistema.
  const temAnterior = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;

  return (
    <TelaErro
      embutida
      codigo="404"
      icone="compass"
      sobretitulo="Fora do mapa"
      titulo="Esta página não existe"
      detalhe={<code>{pathname}</code>}
      acoes={
        <>
          <button type="button" className="btn primario" onClick={() => navegar('/')}>
            <Icone nome="layout-dashboard" tamanho={16} /> Voltar ao Dashboard
          </button>
          {temAnterior && (
            <button type="button" className="btn ghost" onClick={() => navegar(-1)}>
              <Icone nome="arrow-left" tamanho={16} /> Página anterior
            </button>
          )}
        </>
      }
    >
      O endereço pode ter mudado ou ter sido digitado com algum erro. Nada foi alterado no
      sistema — é só seguir por outro caminho.
    </TelaErro>
  );
}

// ── Falha de tela ──────────────────────────────────────────────────────────

export function TelaFalha({ embutida = false }: { embutida?: boolean }) {
  // Sem hooks de rota aqui: a versão de tela cheia é desenhada FORA do
  // roteador, justamente quando algo acima dele quebrou.
  return (
    <TelaErro
      embutida={embutida}
      icone="alert-triangle"
      sobretitulo="Algo saiu da rota"
      titulo="Esta tela encontrou um erro"
      acoes={
        <>
          <button type="button" className="btn primario" onClick={() => window.location.reload()}>
            <Icone nome="refresh-cw" tamanho={16} /> Recarregar a página
          </button>
          <button type="button" className="btn ghost" onClick={() => window.location.assign('/')}>
            <Icone nome="layout-dashboard" tamanho={16} /> Voltar ao Dashboard
          </button>
        </>
      }
    >
      O problema ficou só nesta tela: o que já estava salvo continua salvo. Recarregar costuma
      resolver. Se voltar a acontecer, avise a equipe e diga o que estava fazendo.
    </TelaErro>
  );
}

// ── Sistema fora do ar ─────────────────────────────────────────────────────

/** De quanto em quanto tempo a tela confere sozinha se o sistema voltou. */
const INTERVALO_MS = 30_000;

export function TelaIndisponivel() {
  const [conferindo, setConferindo] = useState(false);
  const [ultimaConferencia, setUltimaConferencia] = useState<string | null>(null);

  // O /health só responde 200 quando o banco responde — é a pergunta certa.
  // Voltou: recarrega, para o app começar do zero com o servidor de pé.
  const conferir = useCallback(async (manual: boolean) => {
    if (manual) setConferindo(true);
    try {
      const r = await fetch('/api/health', { cache: 'no-store' });
      if (r.ok) {
        window.location.reload();
        return;
      }
    } catch {
      // Sem resposta nenhuma: continua fora do ar.
    }
    setUltimaConferencia(
      new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    );
    if (manual) setConferindo(false);
  }, []);

  useEffect(() => {
    const t = setInterval(() => void conferir(false), INTERVALO_MS);
    return () => clearInterval(t);
  }, [conferir]);

  return (
    <TelaErro
      codigo="503"
      icone="alert-triangle"
      sobretitulo="Conexão interrompida"
      titulo="O sistema está temporariamente fora do ar"
      detalhe={
        <span className="erro-aviso" aria-live="polite">
          {ultimaConferencia
            ? `Conferido às ${ultimaConferencia}: ainda sem resposta.`
            : 'Esta tela confere sozinha a cada 30 segundos e volta ao sistema assim que ele responder.'}
        </span>
      }
      acoes={
        <button
          type="button"
          className="btn primario"
          onClick={() => void conferir(true)}
          disabled={conferindo}
        >
          <Icone nome="refresh-cw" tamanho={16} /> {conferindo ? 'Conferindo…' : 'Tentar de novo'}
        </button>
      }
    >
      Não conseguimos falar com o servidor agora. Seus dados continuam guardados e não é preciso
      refazer nada.
    </TelaErro>
  );
}
