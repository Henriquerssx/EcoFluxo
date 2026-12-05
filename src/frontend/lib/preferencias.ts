'use client';
// Ajustes da Luna escolhidos por quem usa o painel. Ficam no navegador (localStorage) só como
// conveniência: se o navegador bloquear o armazenamento, valem os padrões e nada quebra.
import { useSyncExternalStore } from 'react';

export interface Preferencias {
  /** Os olhos da Luna acompanham o cursor. */
  seguirCursor: boolean;
  /** A Luna entra voando pela tela ao abrir a plataforma (a plataforma fica travada durante a entrada). */
  entrada: boolean;
  /** Voz das respostas faladas: "navegador" (começa na hora) ou uma voz feminina do Gemini. */
  vozLuna: string;
  /** A Luna responde com a IA (Google Gemini) consultando os dados; desligado, usa as regras locais. */
  usarIA: boolean;
  /** Tamanho das respostas: curtas (1 ou 2 frases) ou detalhadas (até 4 frases, explicando o dado). */
  estiloResposta: 'curta' | 'detalhada';
  /** A Luna termina a resposta com uma recomendação prática do próximo passo. */
  recomendacoes: boolean;
  /** Como a Luna chama a pessoa (vazio: o nome da conta). */
  tratamento: string;
}

export const PADRAO: Preferencias = { seguirCursor: true, entrada: true, vozLuna: 'navegador', usarIA: true, estiloResposta: 'curta', recomendacoes: false, tratamento: '' };
const CHAVE = 'ecofluxo.luna.ajustes';

let atual: Preferencias = PADRAO;
let lido = false;
const ouvintes = new Set<() => void>();

function ler(): Preferencias {
  if (!lido && typeof window !== 'undefined') {
    lido = true;
    try {
      const salvo = window.localStorage.getItem(CHAVE);
      if (salvo) atual = { ...PADRAO, ...JSON.parse(salvo) };
    } catch { /* armazenamento bloqueado: ficam os padrões */ }
  }
  return atual;
}

/** Valor atual, para ler fora do React (eventos e temporizadores). */
export const preferencias = (): Preferencias => ler();

export function mudarPreferencia<K extends keyof Preferencias>(chave: K, valor: Preferencias[K]) {
  atual = { ...ler(), [chave]: valor };
  try { window.localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* vale só nesta aba */ }
  ouvintes.forEach((f) => f());
}

/** Ajustes atuais, atualizados quando mudam em qualquer parte do painel. */
export function usePreferencias(): Preferencias {
  return useSyncExternalStore(
    (f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
    ler,
    () => PADRAO,
  );
}
