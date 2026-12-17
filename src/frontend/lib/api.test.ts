import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./sessao', () => ({ sessaoCaiu: vi.fn() }));
import { sessaoCaiu } from './sessao';
import { buscarAtivos, buscarFicha, enviarAviso, iniciarAtendimento, comandarLuzAlerta } from './api';

const resposta = (status: number, corpo: unknown = {}) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
const fetchCom = (r: Response | Error) => vi.stubGlobal('fetch', r instanceof Error ? vi.fn().mockRejectedValue(r) : vi.fn().mockResolvedValue(r));

beforeEach(() => vi.mocked(sessaoCaiu).mockClear());
afterEach(() => vi.unstubAllGlobals());

const aviso = { ativoId: 'a1', nivel: 'atencao' as const, titulo: 'Título', mensagem: 'Mensagem longa' };

describe('api: erros comuns', () => {
  it('401 chama sessaoCaiu e lança "Sua sessão terminou"', async () => {
    fetchCom(resposta(401));
    await expect(enviarAviso(aviso)).rejects.toThrow('Sua sessão terminou. Entre de novo.');
    expect(sessaoCaiu).toHaveBeenCalledOnce();
  });
  it('401 nas leituras também leva ao login e devolve null', async () => {
    fetchCom(resposta(401));
    expect(await buscarAtivos()).toBeNull();
    expect(sessaoCaiu).toHaveBeenCalledOnce();
  });
  it('sem rede: mensagem de conexão', async () => {
    fetchCom(new TypeError('Failed to fetch'));
    await expect(iniciarAtendimento('x')).rejects.toThrow('Sem conexão com a plataforma. Tente de novo.');
  });
  it('5xx: a plataforma não respondeu', async () => {
    fetchCom(resposta(500, { erro: 'stack' }));
    await expect(enviarAviso(aviso)).rejects.toThrow('A plataforma não respondeu. Tente de novo.');
  });
  it('4xx: mensagem do servidor ou "Não foi possível salvar agora."', async () => {
    fetchCom(resposta(422, { erro: 'Título curto' }));
    await expect(enviarAviso(aviso)).rejects.toThrow('Título curto');
    fetchCom(resposta(422, {}));
    await expect(enviarAviso(aviso)).rejects.toThrow('Não foi possível salvar agora.');
  });
  it('202 do service worker indica ação salva offline', async () => {
    fetchCom(resposta(202, {}));
    expect(await iniciarAtendimento('x')).toEqual({ offline: true });
  });
  it('ficha: 404 é nao-encontrado; rede é rede', async () => {
    fetchCom(resposta(404));
    expect((await buscarFicha('1')).erro).toBe('nao-encontrado');
    fetchCom(new TypeError('x'));
    expect((await buscarFicha('1')).erro).toBe('rede');
  });
  it('luz de alerta: 5xx traz o motivo do backend', async () => {
    fetchCom(resposta(504, { erro: 'o broker não confirmou em 5 s' }));
    await expect(comandarLuzAlerta('d1', 'acender' as never)).rejects.toThrow('o broker não confirmou em 5 s');
  });
});
