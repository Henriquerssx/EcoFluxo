import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { alertaDoEvento, useAlertaToast } from './useAlertaToast';
import { useAvisoRapido } from './useAvisoRapido';

describe('alertaDoEvento', () => {
  it('escalonado vira crítico com o título sem o código', () => {
    expect(alertaDoEvento(JSON.stringify({ id: '1', evento: 'escalonado', titulo: 'Temperatura alta (ESP32-01)', ativo: 'Chiller' })))
      .toEqual({ id: '1', nivel: 'critico', rotulo: 'Subiu para Crítico', titulo: 'Temperatura alta', ativo: 'Chiller' });
  });
  it('aviso da gestão e alerta de atenção', () => {
    expect(alertaDoEvento(JSON.stringify({ evento: 'novo', tipo: 'aviso', titulo: 'Manutenção' }))?.rotulo).toBe('Aviso');
    expect(alertaDoEvento(JSON.stringify({ evento: 'novo', titulo: 'Umidade' }))?.nivel).toBe('atencao');
  });
  it('resolvido, sem título ou JSON inválido não aparece', () => {
    expect(alertaDoEvento(JSON.stringify({ evento: 'resolvido', titulo: 'x' }))).toBeNull();
    expect(alertaDoEvento(JSON.stringify({ evento: 'novo' }))).toBeNull();
    expect(alertaDoEvento('{')).toBeNull();
  });
});

describe('useAlertaToast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('um aviso menos grave não cobre um crítico e o crítico some em 15 s', () => {
    const { result } = renderHook(() => useAlertaToast());
    act(() => result.current.mostrarAlerta({ id: '1', nivel: 'critico', rotulo: 'Alerta crítico', titulo: 'A', ativo: '' }));
    act(() => result.current.mostrarAlerta({ id: '2', nivel: 'aviso', rotulo: 'Aviso', titulo: 'B', ativo: '' }));
    expect(result.current.alertaToast?.id).toBe('1');
    act(() => { vi.advanceTimersByTime(14999); });
    expect(result.current.alertaToast).not.toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.alertaToast).toBeNull();
  });

  it('useAvisoRapido some em 3,8 s', () => {
    const { result } = renderHook(() => useAvisoRapido());
    act(() => result.current.aviso('Salvo'));
    expect(result.current.toast?.msg).toBe('Salvo');
    act(() => { vi.advanceTimersByTime(3800); });
    expect(result.current.toast).toBeNull();
  });
});
