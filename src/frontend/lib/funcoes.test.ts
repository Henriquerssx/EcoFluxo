import { describe, expect, it } from 'vitest';
import { casas, dur, fAuto, fDec, fInt, normalizar, dataHoraBrt } from './formato';
import { celula, montarCsv } from './csv';
import { esquemaLogin, esquemaResolucao, forcaSenha, senhaForte } from './validacao';
import { niceScale, segmentosMedidor, layoutLinha, indiceNoX } from './graficos';

describe('formato', () => {
  it('números em pt-BR', () => {
    expect(fInt(1610.7)).toBe('1.611');
    expect(fDec(4.578, 2)).toBe('4,58');
    expect(casas(150)).toBe(0); expect(casas(15)).toBe(1); expect(casas(1.5)).toBe(2);
    expect(fAuto(12.34)).toBe('12,3');
  });
  it('durações', () => {
    expect(dur(12)).toBe('12 min');
    expect(dur(65)).toBe('1 h 05');
    expect(dur(1500)).toBe('1 d 1 h');
  });
  it('data em BRT, qualquer que seja o fuso local', () => {
    expect(dataHoraBrt('2026-11-25T18:44:00Z')).toBe('25/11/2026 15:44');
  });
  it('normalizar tira acentos', () => expect(normalizar('Água É')).toBe('agua e'));
});

describe('csv', () => {
  it('protege contra fórmula e mantém números negativos', () => {
    expect(celula('=SOMA(A1)')).toBe("'=SOMA(A1)");
    expect(celula('-1,5')).toBe('-1,5');
  });
  it('aspas quando há separador ou quebra', () => {
    expect(celula('a;b')).toBe('"a;b"');
    expect(celula('diz "oi"')).toBe('"diz ""oi"""');
    expect(montarCsv([['a', 1], [null, 'b']])).toBe('a;1\r\n;b');
  });
});

describe('validacao', () => {
  it('login exige e-mail válido e senha', () => {
    expect(esquemaLogin.safeParse({ email: 'x', senha: '1' }).success).toBe(false);
    expect(esquemaLogin.safeParse({ email: 'nome@empresa.com.br', senha: '1' }).success).toBe(true);
  });
  it('senha forte: 10+ caracteres com letra e número', () => {
    expect(senhaForte.safeParse('abcdefghij').success).toBe(false);
    expect(senhaForte.safeParse('abcdefghi1').success).toBe(true);
  });
  it('força da senha', () => {
    expect(forcaSenha('').nivel).toBe(0);
    expect(forcaSenha('Abcdefghijklm1!').rotulo).toBe('Forte');
  });
  it('OS da resolução só aceita letras, números, ponto, barra e hífen', () => {
    expect(esquemaResolucao.safeParse({ descricao: 'Troquei o sensor', os: 'OS 1' }).success).toBe(false);
    expect(esquemaResolucao.safeParse({ descricao: 'Troquei o sensor', os: 'OS-1/2' }).success).toBe(true);
  });
});

describe('graficos', () => {
  it('escala "bonita"', () => expect(niceScale(9.3, 4)).toEqual({ max: 10, step: 2.5 }));
  it('medidor com 24 segmentos, metade acesa em 50%', () => {
    const s = segmentosMedidor(50);
    expect(s).toHaveLength(24);
    expect(s.filter((x) => x.cor !== '#E1E8EA')).toHaveLength(12);
  });
  it('layout da linha marca o pico e acha o índice pelo x', () => {
    const l = layoutLinha(400, 270, { labels: ['a', 'b', 'c'], values: [1, 5, 2], min: 0, max: 10, tickFmt: String, valFmt: String, aria: '' });
    expect(l.pico).toBe(1);
    expect(l.grade).toHaveLength(5);
    expect(indiceNoX(l, l.X(2))).toBe(2);
  });
});
