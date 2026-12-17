'use client';
// Dados do painel de cada perfil e as recargas: primeira carga, recarga agendada depois de leituras
// novas (no máximo uma a cada 5 s), recarga imediata (alerta novo, conexão de volta, ações offline
// enviadas) e recarga de reserva a cada 60 s, caso o fluxo de eventos caia.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Alertas, Ativos, Campo, Indicadores, VisaoGeral } from '@/lib/tipos';
import type { Perfil } from '@/lib/acesso';
import { VAZIO, buscarAlertas, buscarAtivos, buscarCampo, buscarIndicadores, buscarVisaoGeral } from '@/lib/api';
import type { Tela } from './useNavegacaoPainel';

export const RESERVA_MS = 60000;
/** Intervalo mínimo entre duas recargas puxadas por leituras novas. */
export const ESPACO_RECARGA_MS = 5000;

export function useDadosPainel(perfil: Perfil | null, tela: Tela, animar: () => void) {
  const [D, setD] = useState<VisaoGeral>(VAZIO);
  const [indD, setIndD] = useState<Indicadores | null>(null);
  const [campoD, setCampoD] = useState<Campo | null>(null);
  const [ativosD, setAtivosD] = useState<Ativos | null>(null);
  const [alertasD, setAlertasD] = useState<Alertas | null>(null);
  const [recebido, setRecebido] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [versao, setVersao] = useState(0); // muda a cada leitura nova ou "Atualizar agora" (Comparar recarrega)

  const ref = useRef({ carregando: false, primeira: true, ultima: 0, tela });
  ref.current.tela = tela;
  const recarga = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Dados principais do perfil: Visão geral (gestor), indicadores (consultor) ou fila de campo (técnico).
  const carregar = useCallback(async (comAnimacao: boolean) => {
    if (!perfil || ref.current.carregando) return;
    ref.current.carregando = true; setCarregando(true);
    if (perfil === 'gestor') setD((await buscarVisaoGeral()) ?? VAZIO);
    else if (perfil === 'consultor') setIndD(await buscarIndicadores());
    else setCampoD(await buscarCampo());
    const primeira = ref.current.primeira;
    ref.current.primeira = false;
    setRecebido(true);
    if (primeira || comAnimacao) animar();
    ref.current.carregando = false; setCarregando(false);
  }, [perfil, animar]);

  // Dados das outras telas do gestor: Ativos e Central de alertas.
  const carregarTela = useCallback(async (t: Tela) => {
    if (perfil !== 'gestor') return;
    if (t === 'ativos') setAtivosD(await buscarAtivos());
    else if (t === 'alertas') setAlertasD(await buscarAlertas());
  }, [perfil]);
  useEffect(() => { void carregarTela(tela); }, [tela, carregarTela]);

  /** Recarrega tudo já (alerta novo, conexão de volta, ações offline enviadas). */
  const recarregarAgora = useCallback(() => {
    clearTimeout(recarga.current);
    ref.current.ultima = Date.now();
    setVersao((v) => v + 1);
    void carregar(false);
    void carregarTela(ref.current.tela);
  }, [carregar, carregarTela]);

  /** Leitura nova: agrupa as recargas (no máximo uma a cada 5 s, e não antes de 1,5 s). */
  const agendarRecarga = useCallback(() => {
    clearTimeout(recarga.current);
    recarga.current = setTimeout(recarregarAgora, Math.max(1500, ESPACO_RECARGA_MS - (Date.now() - ref.current.ultima)));
  }, [recarregarAgora]);

  /** "Atualizar agora" do menu: recarrega com a animação de entrada. */
  const recarregar = useCallback(() => {
    setVersao((v) => v + 1);
    void carregar(true);
    void carregarTela(ref.current.tela);
  }, [carregar, carregarTela]);

  /** Ativos para o formulário de aviso (busca só se ainda não tiver). */
  const garantirAtivos = useCallback(() => { if (!ativosD) void buscarAtivos().then(setAtivosD); }, [ativosD]);

  // Primeira carga depois de conhecer o perfil e a recarga de reserva.
  useEffect(() => {
    if (!perfil) return;
    void carregar(true);
    const c = setInterval(() => { void carregar(false); void carregarTela(ref.current.tela); }, RESERVA_MS);
    return () => { clearInterval(c); clearTimeout(recarga.current); };
  }, [perfil, carregar, carregarTela]);

  // Conexão de volta ou ações offline enviadas (lib/pwa.ts): atualiza sozinho, sem recarregar a página.
  useEffect(() => {
    window.addEventListener('ecofluxo:atualizar', recarregarAgora);
    return () => window.removeEventListener('ecofluxo:atualizar', recarregarAgora);
  }, [recarregarAgora]);

  return {
    D, indD, campoD, ativosD, alertasD, recebido, carregando, versao,
    carregar, carregarTela, recarregarAgora, agendarRecarga, recarregar, garantirAtivos,
  };
}
