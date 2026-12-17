import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErroApi, MSG, erroDaResposta, lerJsonOuNull, pedirJson, requisitar } from './http';

const resposta = (status: number, corpo: unknown = {}) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('erroDaResposta', () => {
  it('5xx (menos 502) vira a mensagem genérica da plataforma', () => {
    const e = erroDaResposta(500, { erro: 'detalhe interno' });
    expect(e.codigo).toBe('servidor');
    expect(e.message).toBe(MSG.servidor);
  });
  it('502 repassa a mensagem do backend', () => {
    expect(erroDaResposta(502, { erro: 'Broker fora do ar' }).message).toBe('Broker fora do ar');
  });
  it('4xx usa a mensagem do backend ou a padrão', () => {
    expect(erroDaResposta(400, { erro: 'Valor inválido' }).message).toBe('Valor inválido');
    expect(erroDaResposta(400, {}).message).toBe(MSG.recusado);
  });
  it('404 vira nao-encontrado', () => {
    expect(erroDaResposta(404, {}).codigo).toBe('nao-encontrado');
  });
  it('servidor: null deixa o 5xx com a mensagem do backend', () => {
    expect(erroDaResposta(500, { erro: 'sem confirmação' }, { mensagens: { servidor: null } }).message).toBe('sem confirmação');
  });
});

describe('requisitar / pedirJson', () => {
  it('falha de rede vira ErroApi("rede") com a mensagem padrão', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(requisitar('/api/x')).rejects.toMatchObject({ codigo: 'rede', message: MSG.rede });
  });
  it('401 chama aoNaoAutorizar e vira ErroApi("sessao")', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta(401)));
    const ao = vi.fn();
    const p = pedirJson('/api/x', { aoNaoAutorizar: ao });
    await expect(p).rejects.toBeInstanceOf(ErroApi);
    await expect(p).rejects.toMatchObject({ codigo: 'sessao', message: MSG.sessao });
    expect(ao).toHaveBeenCalledOnce();
  });
  it('envia o corpo em JSON com Content-Type', async () => {
    const f = vi.fn().mockResolvedValue(resposta(200, { ok: true }));
    vi.stubGlobal('fetch', f);
    const { dados } = await pedirJson<{ ok: boolean }>('/api/x', { metodo: 'POST', corpo: { a: 1 } });
    expect(dados.ok).toBe(true);
    const [, init] = f.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"a":1}');
    expect(init.headers['Content-Type']).toBe('application/json');
  });
  it('lerJsonOuNull devolve null em qualquer falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta(500)));
    expect(await lerJsonOuNull('/api/x')).toBeNull();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('x')));
    expect(await lerJsonOuNull('/api/x')).toBeNull();
  });
});
