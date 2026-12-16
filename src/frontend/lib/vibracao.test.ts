import { describe, expect, it } from 'vitest';
import { faixaVibracao, fG, mensagemVibracao, partesFaixa, situacaoVibracao, textoEixos, topoEscala, vibracaoForaDoNormal } from './vibracao';
import type { LeituraVibracao } from './tipos';

const PADRAO = { atencao: 0.5, critico: 1, origem: 'padrao' as const };
const leitura = (valor: number | null, extra: Partial<LeituraVibracao> = {}): LeituraVibracao => ({
  valor, eixos: { x: 0.1, y: 0.2, z: 0.3 }, status: 'STATUS_NORMAL', em: '2026-12-16T12:00:00Z', sensor: 'MPU-6050', dispositivo: 'esp32', semSinal: false, ...extra,
});

describe('faixa da vibração', () => {
  it('Atenção e Crítico a partir do limite (igual ao motor de alertas)', () => {
    expect(faixaVibracao(0.499, PADRAO)).toBe('normal');
    expect(faixaVibracao(0.5, PADRAO)).toBe('atencao');
    expect(faixaVibracao(0.999, PADRAO)).toBe('atencao');
    expect(faixaVibracao(1, PADRAO)).toBe('critico');
  });
  it('usa os limites cadastrados e aceita limite ausente', () => {
    expect(faixaVibracao(0.45, { atencao: 0.4, critico: 0.8, origem: 'cadastro' })).toBe('atencao');
    expect(faixaVibracao(0.9, { atencao: null, critico: 0.8, origem: 'cadastro' })).toBe('critico');
    expect(faixaVibracao(0.7, { atencao: null, critico: 0.8, origem: 'cadastro' })).toBe('normal');
    expect(faixaVibracao(5, { atencao: null, critico: null, origem: 'padrao' })).toBe('normal');
  });
});

describe('situação do cartão', () => {
  it('sem leitura, falha do sensor e leitura com faixa', () => {
    expect(situacaoVibracao({ atual: null, limiares: PADRAO })).toEqual({ tipo: 'vazio' });
    expect(situacaoVibracao({ atual: leitura(null, { status: 'STATUS_SENSOR_FAULT' }), limiares: PADRAO }).tipo).toBe('falha');
    expect(situacaoVibracao({ atual: leitura(0.7, { status: 'STATUS_SENSOR_FAULT' }), limiares: PADRAO }).tipo).toBe('falha');
    const s = situacaoVibracao({ atual: leitura(1.2, { semSinal: true }), limiares: PADRAO });
    expect(s).toMatchObject({ tipo: 'leitura', faixa: 'critico', valor: 1.2, semSinal: true });
    expect(vibracaoForaDoNormal(s)).toBe(true);
    expect(vibracaoForaDoNormal(situacaoVibracao({ atual: leitura(0.1), limiares: PADRAO }))).toBe(false);
    expect(vibracaoForaDoNormal({ tipo: 'vazio' })).toBe(false);
  });
  it('mensagem curta por perfil', () => {
    expect(mensagemVibracao({ tipo: 'vazio' }, 'gestor')).toBe('Confira se o sensor MPU-6050 está ligado ao aparelho.');
    expect(mensagemVibracao({ tipo: 'leitura', faixa: 'critico', valor: 1.2, em: '', semSinal: false }, 'tecnico')).toMatch(/^Inspecione/);
    expect(mensagemVibracao({ tipo: 'leitura', faixa: 'critico', valor: 1.2, em: '', semSinal: false }, 'gestor')).toMatch(/^Prioridade alta/);
  });
});

describe('textos e escala', () => {
  it('3 casas, eixos e faixa', () => {
    expect(fG(0.5124)).toBe('0,512');
    expect(fG(null)).toBe('—');
    expect(textoEixos({ x: 0.1, y: null, z: 0.58 })).toBe('X 0,100 · Y — · Z 0,580 g');
    expect(textoEixos({ x: null, y: null, z: null })).toBeNull();
    expect(partesFaixa(PADRAO)).toEqual(['Atenção a partir de 0,500 g', 'Crítico a partir de 1,000 g']);
    expect(partesFaixa({ atencao: null, critico: 0.8, origem: 'cadastro' })).toEqual(['Crítico a partir de 0,800 g']);
  });
  it('escala cobre a série e o limite crítico', () => {
    expect(topoEscala([{ valor: 0.2 }], PADRAO)).toBeCloseTo(1.1);
    expect(topoEscala([{ valor: 2 }], PADRAO)).toBeCloseTo(2.2);
    expect(topoEscala([], { atencao: null, critico: null, origem: 'padrao' })).toBe(0.1);
  });
});
