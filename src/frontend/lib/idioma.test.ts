import { describe, expect, it } from 'vitest';
import { traduzirPara } from './idioma';
import { numerosEn } from './traducoes';

describe('tradução (t)', () => {
  it('pt devolve o próprio texto', () => expect(traduzirPara('pt', 'Visão geral')).toBe('Visão geral'));
  it('dicionário', () => {
    expect(traduzirPara('en', 'Visão geral')).toBe('Overview');
    expect(traduzirPara('en', '  Sair ')).toBe('  Sign out ');
  });
  it('regras com variável', () => {
    expect(traduzirPara('en', 'há 7 s')).toBe('7 s ago');
    expect(traduzirPara('en', 'Exibindo 8 de 20')).toBe('Showing 8 of 20');
  });
  it('números no formato en', () => {
    expect(numerosEn('1.610,761 kWh')).toBe('1,610.761 kWh');
    expect(numerosEn('30/11 às 14:57')).toBe('30/11 às 14:57');
  });
  it('texto sem tradução fica como está', () => expect(traduzirPara('en', 'XPTO-01')).toBe('XPTO-01'));
});
