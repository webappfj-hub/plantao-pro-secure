import { useCallback, useEffect, useState } from 'react';

const SOUND_KEY = 'plantaopro_ronda_som';
let ctx: AudioContext | null = null;

export const isRoundSoundOn = () => { try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch { return true; } };

/** Aviso sonoro curto: `times` toques. O navegador só libera som após um toque na tela. */
export function roundBeep(times = 1) {
  if (!isRoundSoundOn()) return;
  try { navigator.vibrate?.(Array.from({ length: times * 2 - 1 }, (_, i) => (i % 2 ? 120 : 220))); } catch { /* sem vibração */ }
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    for (let i = 0; i < times; i++) {
      const t = ctx.currentTime + i * 0.32;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.24);
    }
  } catch { /* sem áudio */ }
}

export function useRoundSound() {
  const [on, setOn] = useState(isRoundSoundOn);
  const toggle = useCallback(() => setOn((v) => {
    try { localStorage.setItem(SOUND_KEY, v ? '0' : '1'); } catch { /* ignore */ }
    if (!v) window.setTimeout(() => roundBeep(1), 0);
    return !v;
  }), []);
  return { on, toggle };
}

/** Mantém a tela acesa enquanto ligado (Wake Lock). `supported` = o aparelho oferece. */
export function useKeepAwake() {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on || !supported) return;
    let lock: WakeLockSentinel | null = null;
    let alive = true;
    const ask = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((l) => { if (alive) lock = l; else void l.release(); }).catch(() => { if (alive) setOn(false); });
    };
    ask();
    // O sistema solta a trava quando a aba sai de vista; pede de novo ao voltar.
    document.addEventListener('visibilitychange', ask);
    return () => { alive = false; document.removeEventListener('visibilitychange', ask); void lock?.release(); };
  }, [on, supported]);
  return { on, supported, toggle: () => setOn((v) => !v) };
}

// ---------- Livro de ocorrências (só neste aparelho) ----------
export type LogKind = 'ok' | 'ocorrencia' | 'observacao';
export interface LogEntry { at: number; kind: LogKind; agent: string; text: string }
export const LOG_LABEL: Record<LogKind, string> = { ok: 'Sem alteração', ocorrencia: 'Ocorrência', observacao: 'Observação' };

const logKey = (id: string) => `plantaopro_livro_ronda_${id}`;
export const roundLogId = (team: string | null, triggerMs: number) => `${team ?? 'x'}-${triggerMs}`;

export function readRoundLog(id: string): LogEntry[] {
  try { const r = JSON.parse(localStorage.getItem(logKey(id)) ?? '[]'); return Array.isArray(r) ? r : []; } catch { return []; }
}
export function writeRoundLog(id: string, rows: LogEntry[]) {
  try { localStorage.setItem(logKey(id), JSON.stringify(rows)); return true; } catch { return false; }
}

const hm = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Rio_Branco' });
const day = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Rio_Branco' });

/** Relatório em texto, pronto para colar no WhatsApp ou imprimir. */
export function buildRoundReport(i: { team: string | null; unit?: string | null; names: string[]; triggerMs: number; perAgentMs: number; log: LogEntry[] }): string {
  const end = i.triggerMs + i.names.length * i.perAgentMs;
  return [
    'RELATÓRIO DE RONDA',
    `Equipe: ${i.team ?? 'não informada'}`,
    ...(i.unit ? [`Unidade: ${i.unit}`] : []),
    `Data: ${day(i.triggerMs)}`,
    `Período: ${hm(i.triggerMs)} às ${hm(end)} (horário do Acre)`,
    '', 'ESCALA',
    ...i.names.map((n, k) => `${k + 1}. ${n}: ${hm(i.triggerMs + k * i.perAgentMs)} às ${hm(i.triggerMs + (k + 1) * i.perAgentMs)}`),
    '', 'LIVRO DE RONDA',
    ...(i.log.length ? [...i.log].sort((a, b) => a.at - b.at).map((e) => `${hm(e.at)} ${LOG_LABEL[e.kind]} (${e.agent})${e.text ? `: ${e.text}` : ''}`) : ['Nenhum registro.']),
    '',
  ].join('\n');
}

/** Lista colada de uma vez ("João, Maria\nPedro") vira nomes separados. */
export function splitNames(text: string): string[] {
  return text.split(/[\n,;]+/).map((s) => s.replace(/^\s*\d+[.)-]\s*/, '').trim()).filter(Boolean);
}

/** Minuto do dia (0 a 1439) no fuso do Acre, com fração. */
export function minuteOfDay(ms: number): number {
  return ((((ms / 60_000 - 300) % 1440) + 1440) % 1440);
}

/** Frase que precisa ser digitada para cancelar ou encerrar qualquer programação. */
export const CANCEL_PHRASE = 'ENCERRAR RONDA';
export const phraseOk = (v: string) => v.trim().replace(/\s+/g, ' ').toUpperCase() === CANCEL_PHRASE;
