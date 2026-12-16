'use client';
// Eventos ao vivo do backend (SSE em /api/eventos), abertos enquanto houver sessão (perfil conhecido).
// Se a conexão cair, confere a sessão: 401 leva ao login (sem reconectar em loop); com o servidor
// respondendo, reabre em 10 s se o navegador tiver desistido; sem rede, o próprio navegador tenta de novo.
import { useEffect, useRef } from 'react';
import { conferirSessao } from '@/lib/sessao';

/** Eventos de leitura que pedem recarga agrupada. */
export const EVENTOS_LEITURA = ['telemetria', 'status', 'sensor_agua', 'luz_alerta'] as const;
export const REABRIR_MS = 10000;

export interface ManipuladoresEventos {
  /** Leitura nova, troca de sensor (#218) ou comando da luz de alerta (CT56). */
  aoLeitura: () => void;
  /** Alerta novo ou mudança de situação (com os dados do evento, em JSON). */
  aoAlerta: (dados: string) => void;
}

/**
 * `chave` nula fecha a conexão; trocar a chave (outro perfil) reabre. Os manipuladores podem mudar a
 * cada renderização sem reabrir a conexão.
 */
export function useEventosAoVivo(chave: string | null, manipuladores: ManipuladoresEventos) {
  const m = useRef(manipuladores);
  m.current = manipuladores;

  useEffect(() => {
    if (!chave) return;
    let es: EventSource | null = null;
    let vivo = true;
    let reabrir: ReturnType<typeof setTimeout> | undefined;
    const abrir = () => {
      if (!vivo || !window.EventSource) return;
      const fonte = new EventSource('/api/eventos');
      es = fonte;
      EVENTOS_LEITURA.forEach((t) => fonte.addEventListener(t, () => m.current.aoLeitura()));
      // botao: toque no botão da bancada. Não recarrega as telas: só repassa ao cartão do aparelho
      // (LuzAlerta), que mostra o último toque na hora.
      fonte.addEventListener('botao', (e) => {
        try { window.dispatchEvent(new CustomEvent('ecofluxo:botao', { detail: JSON.parse((e as MessageEvent).data) })); } catch { /* evento sem dados */ }
      });
      // Alerta novo ou mudança de situação: na hora, sem a espera das leituras (RNF02).
      fonte.addEventListener('alerta', (e) => m.current.aoAlerta(String((e as MessageEvent).data ?? '')));
      fonte.onerror = () => {
        void conferirSessao().then((s) => {
          if (s === 'expirada') { fonte.close(); return; }
          if (s === 'ativa' && fonte.readyState === EventSource.CLOSED) { clearTimeout(reabrir); reabrir = setTimeout(abrir, REABRIR_MS); }
        });
      };
    };
    abrir();
    return () => { vivo = false; es?.close(); clearTimeout(reabrir); };
  }, [chave]);
}
