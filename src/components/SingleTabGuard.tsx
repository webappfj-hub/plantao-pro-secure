import { useEffect, useRef, useState } from "react";
import { AppWindow, MonitorCheck } from "lucide-react";
import fundo from "@/assets/midias/ronda-noturna.webp";

/**
 * SingleTabGuard
 * ---------------
 * Impede que o mesmo site seja aberto em várias abas do mesmo navegador.
 * A PRIMEIRA aba aberta permanece ativa. Abas subsequentes veem uma tela
 * bloqueadora informando que o app já está aberto em outra aba, sem executar
 * a lógica principal (não conta como novo usuário, não gera login, etc.).
 *
 * Estratégia:
 *  - Usa BroadcastChannel para negociar entre abas do mesmo browser.
 *  - Nova aba envia "ping"; abas existentes respondem "pong".
 *  - Se receber "pong" em <=500ms, esta aba é bloqueada.
 *  - A aba bloqueada continua perguntando; quando a dona some, ela abre sozinha.
 *  - "Usar nesta aba" manda "take": a dona se bloqueia e esta recarrega como dona.
 *  - Fallback via localStorage heartbeat (para browsers sem BroadcastChannel).
 */

const CHANNEL = "plantaopro-single-tab";
const HEARTBEAT_KEY = "plantaopro_tab_heartbeat";
const HEARTBEAT_INTERVAL = 1500;
const HEARTBEAT_STALE_MS = 4000;

type Msg =
  | { type: "ping"; id: string; ts: number }
  | { type: "pong"; id: string; ts: number }
  | { type: "focus-request"; id: string }
  | { type: "take"; id: string };

const enviar = (msg: Msg) => {
  try {
    const bc = new BroadcastChannel(CHANNEL);
    bc.postMessage(msg);
    setTimeout(() => bc.close(), 200);
  } catch {
    /* sem BroadcastChannel não há bloqueio */
  }
};

/** O navegador não deixa um site trocar de aba: a dona marca o próprio título para ser achada. */
const MARCA = "▶ ABERTO AQUI";
function marcarTitulo() {
  if (document.title === MARCA) return;
  const antes = document.title;
  document.title = MARCA;
  const volta = () => {
    if (document.hidden) return;
    document.removeEventListener("visibilitychange", volta);
    if (document.title === MARCA) document.title = antes;
  };
  document.addEventListener("visibilitychange", volta);
}

function newTabId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function SingleTabGuard({ children }: { children: React.ReactNode }) {
  const [blocked, setBlocked] = useState(false);
  const [ready, setReady] = useState(false);
  /** Esta aba era a dona e outra assumiu o lugar. */
  const [cedida, setCedida] = useState(false);
  // Espelha `blocked` para uso dentro do handler de BroadcastChannel, que é
  // registrado uma única vez (closure fixa). Ler o estado diretamente ali
  // sempre via a versão do primeiro render, fazendo esta instância ecoar
  // "pong" (viva) para sempre, mesmo depois de já ter sido marcada como
  // bloqueada — o que derrubava abas legítimas quando uma aba antiga não
  // era desmontada de forma limpa (crash, aba morta pelo SO, etc.).
  const blockedRef = useRef(false);

  useEffect(() => {
    const myId = newTabId();
    let bc: BroadcastChannel | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let decideTimeout: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;
    let dona = false;

    const markBlocked = () => {
      if (disposed) return;
      blockedRef.current = true;
      dona = false;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      setBlocked(true);
      setReady(true);
      // Uma aba bloqueada nunca deve voltar a responder "pong": ela não é
      // candidata a dona, então encerramos o canal para reduzir o risco de
      // virar um respondente fantasma caso a aba nunca seja desmontada.
      try {
        bc?.close();
      } catch {
        /* ignore */
      }
      bc = null;
    };

    const markOwner = () => {
      if (disposed) return;
      blockedRef.current = false;
      dona = true;
      setBlocked(false);
      setReady(true);
      // Escreve heartbeat inicial imediatamente.
      writeHeartbeat();
      heartbeatTimer = setInterval(writeHeartbeat, HEARTBEAT_INTERVAL);
    };

    const writeHeartbeat = () => {
      try {
        localStorage.setItem(
          HEARTBEAT_KEY,
          JSON.stringify({ id: myId, ts: Date.now() })
        );
      } catch {
        /* ignore */
      }
    };

    // 1) Verifica heartbeat existente (fallback / detecção rápida).
    let heartbeatOwner = false;
    try {
      const raw = localStorage.getItem(HEARTBEAT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { id: string; ts: number };
        if (parsed?.ts && Date.now() - parsed.ts < HEARTBEAT_STALE_MS) {
          heartbeatOwner = true;
        }
      }
    } catch {
      /* ignore */
    }

    // 2) BroadcastChannel para negociação em tempo real.
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel(CHANNEL);
      } catch {
        bc = null;
      }
    }

    if (bc) {
      bc.onmessage = (ev: MessageEvent<Msg>) => {
        const msg = ev.data;
        if (!msg || msg.id === myId) return;
        if (msg.type === "ping") {
          // Alguém está entrando — se somos os donos, respondemos "pong". Duas abas
          // abrindo juntas: só a mais antiga responde, para não se bloquearem as duas.
          if (!blockedRef.current && !disposed && (dona || myId < msg.id)) {
            bc?.postMessage({ type: "pong", id: myId, ts: Date.now() } as Msg);
          }
        } else if (msg.type === "pong") {
          // Outra aba já é dona: nós somos o duplicado.
          markBlocked();
          if (decideTimeout) clearTimeout(decideTimeout);
        } else if (msg.type === "take") {
          setCedida(true);
          markBlocked();
          cleanupHeartbeat();
        } else if (msg.type === "focus-request") {
          marcarTitulo();
          // Outra aba pediu foco (fluxo raro; principalmente para janela original).
          try {
            window.focus();
          } catch {
            /* ignore */
          }
        }
      };

      // Envia ping para detectar outros.
      bc.postMessage({ type: "ping", id: myId, ts: Date.now() } as Msg);
    }

    // 3) Decisão após breve janela de resposta.
    //    IMPORTANTE: só bloqueamos se outra aba responder AO VIVO ("pong")
    //    pelo BroadcastChannel. O heartbeat do localStorage é apenas dica —
    //    ele pode ficar "preso" quando a aba é fechada de forma abrupta
    //    (crash, mobile em background, kill do SO), gerando falsos positivos.
    void heartbeatOwner;
    decideTimeout = setTimeout(() => {
      if (disposed) return;
      markOwner();
    }, 500);

    // 4) Ao fechar a aba dona, limpa o heartbeat para liberar próxima aba.
    const cleanupHeartbeat = () => {
      try {
        const raw = localStorage.getItem(HEARTBEAT_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { id: string };
          if (parsed?.id === myId) {
            localStorage.removeItem(HEARTBEAT_KEY);
          }
        }
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("beforeunload", cleanupHeartbeat);
    window.addEventListener("pagehide", cleanupHeartbeat);

    return () => {
      disposed = true;
      if (decideTimeout) clearTimeout(decideTimeout);
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      window.removeEventListener("beforeunload", cleanupHeartbeat);
      window.removeEventListener("pagehide", cleanupHeartbeat);
      cleanupHeartbeat();
      try {
        bc?.close();
      } catch {
        /* ignore */
      }
    };
  }, []);

  // Bloqueada: pergunta se a dona ainda existe. Sem resposta por uns 10 s, esta aba abre.
  useEffect(() => {
    if (!blocked || typeof BroadcastChannel === "undefined") return;
    const bc = new BroadcastChannel(CHANNEL);
    let semResposta = 0;
    bc.onmessage = (ev: MessageEvent<Msg>) => {
      if (ev.data?.type === "pong") semResposta = 0;
    };
    const t = setInterval(() => {
      if (semResposta >= 4) { clearInterval(t); window.location.reload(); return; }
      semResposta += 1;
      bc.postMessage({ type: "ping", id: "zz-vigia", ts: Date.now() } as Msg);
    }, 2500);
    return () => { clearInterval(t); bc.close(); };
  }, [blocked]);

  if (!ready) {
    // Renderiza nada durante a negociação (~500ms) para não iniciar auth/queries
    // em uma aba que pode ser um duplicado.
    return null;
  }

  if (blocked) return <AvisoAba cedida={cedida} />;

  return <>{children}</>;
}

/** Aviso de tela cheia: a foto da ronda de um lado, o recado e as duas saídas do outro. */
function AvisoAba({ cedida }: { cedida: boolean }) {
  const [procura, setProcura] = useState(false);
  const usarAqui = () => {
    enviar({ type: "take", id: "duplicate" });
    setTimeout(() => window.location.reload(), 350);
  };
  const irParaOutra = () => {
    enviar({ type: "focus-request", id: "duplicate" });
    setProcura(true);
    // Só fecha quando foi o próprio site que abriu esta aba.
    window.close();
  };
  return (
    <main className="at" role="alertdialog" aria-labelledby="at-titulo" aria-describedby="at-texto">
      <img src={fundo} alt="" />
      <div className="at-corpo">
        <p className="at-marca">Plantão<b>Pro</b></p>
        <h1 id="at-titulo">{cedida ? "O plantão continua em outra aba" : "O PlantãoPro já está aberto em outra aba"}</h1>
        <p id="at-texto">Só uma aba funciona por vez, para as rondas não contarem em dobro e a sua sessão não cair.</p>
        <div className="at-acoes">
          <button type="button" className="at-usar" onClick={usarAqui}><MonitorCheck size={20} aria-hidden />{cedida ? "Voltar para esta aba" : "Usar nesta aba"}</button>
          <button type="button" className="at-ir" onClick={irParaOutra}><AppWindow size={20} aria-hidden />Achar a outra aba</button>
        </div>
        <p className="at-nota" role="status" data-achar={procura}>
          {procura ? <>No alto do navegador, procure a aba com o nome <b>{MARCA}</b>.</> : "Ao usar esta, a outra é pausada e o que não foi salvo nela se perde. Se você fechar a outra, esta abre sozinha em alguns segundos."}
        </p>
      </div>
    </main>
  );
}
