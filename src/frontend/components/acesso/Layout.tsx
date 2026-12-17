'use client';
// Moldura das páginas de acesso (login e senha): formulário à esquerda e arte da plataforma à direita,
// no padrão do protótipo HydroVolt, com a Luna no lugar do Mind.
import { forwardRef, useState, type CSSProperties, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icone, Pulso } from '../ui';
import { LunaAvatar } from '../luna/Avatar';
import { useIdioma } from '../IdiomaProvider';

const rnd = (seed: number) => { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Matriz de pontos da arte (mesmo padrão do mapa de ocorrências), fixa para não piscar.
const PONTOS = Array.from({ length: 40 }, (_, i) => { const r = rnd(i * 4.1 + 2); return r < 0.45 ? '' : r < 0.62 ? 'l1' : r < 0.76 ? 'l3' : r < 0.88 ? 'l2' : 'l4'; });

export function LayoutAcesso({ children }: { children: ReactNode }) {
  const { t } = useIdioma();
  return (
    <div id="app" className="app">
      <div className="login">
        <main className="login-form">
          <div className="logo"><Pulso />EcoFluxo</div>
          {children}
        </main>
        <div className="lart" aria-hidden="true">
          <span className="ebw" style={{ color: 'var(--aqua-bright)' }}>{t('Manutenção preditiva · IoT')}</span>
          <div className="mx">{PONTOS.map((c, i) => <span key={i} className={'dot ' + c} style={{ '--d': i } as CSSProperties} />)}</div>
          <div className="fl" style={{ top: '20%', right: '8%' }}><b>10 s</b>{t('entre as leituras da bancada')}</div>
          <div className="fl" style={{ top: '50%', left: '6%', animationDelay: '-2s' }}><b>{t('3 perfis')}</b>{t('cada um com a sua visão')}</div>
          <div className="fl fl--luna" style={{ bottom: '30%', right: '10%', animationDelay: '-3.5s' }}>
            <LunaAvatar tam="md" estado="happy" />
            <span><b style={{ fontSize: 15 }}>Luna</b>{t('“Pergunte aos seus dados”')}</span>
          </div>
          <h2>{t('Energia, água e alertas')}<br /><b>{t('em um só fluxo.')}</b></h2>
        </div>
      </div>
    </div>
  );
}

/**
 * Mensagem de erro de um campo, ligada ao input por aria-describedby e aria-invalid. Sem role="alert":
 * o formulário leva o foco ao primeiro campo com erro, e o leitor de tela lê a mensagem junto com ele
 * (com alert, cada letra digitada que muda a validação seria anunciada de novo).
 */
export function ErroCampo({ id, msg }: { id: string; msg?: string }) {
  const { t } = useIdioma();
  return msg ? <span className="fld-erro" id={id}>{t(msg)}</span> : null;
}

/** Aviso geral do formulário (erro do servidor ou informação). */
export function Aviso({ tipo, id, children }: { tipo: 'erro' | 'info' | 'ok'; id?: string; children: ReactNode }) {
  return (
    <div id={id} className={'err' + (tipo === 'info' ? ' err--info' : tipo === 'ok' ? ' err--ok' : '')} role={tipo === 'erro' ? 'alert' : 'status'}>
      <Icone n={tipo === 'erro' ? 'oct' : tipo === 'ok' ? 'check' : 'info'} cls="sm" />{children}
    </div>
  );
}

/** erroNoAviso: o erro aparece num <Aviso id={id + '-erro'}> do formulário; o campo só aponta para ele. */
type PropsSenha = InputHTMLAttributes<HTMLInputElement> & { rotulo: string; erro?: string; erroNoAviso?: boolean };

/** Campo de senha com mostrar/ocultar e aviso de Caps Lock ligado. Funciona com register do react-hook-form. */
export const CampoSenha = forwardRef<HTMLInputElement, PropsSenha>(function CampoSenha({ rotulo, erro, erroNoAviso, id = 'senha', onKeyUp, onKeyDown, onBlur, placeholder, ...resto }, ref) {
  const { t } = useIdioma();
  const [ver, setVer] = useState(false);
  const [caps, setCaps] = useState(false);
  const lerCaps = (e: React.KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.('CapsLock') ?? false);
  const descr = [erro ? id + '-erro' : '', caps ? id + '-caps' : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="fld">
      <label htmlFor={id}><span>{t(rotulo)}</span></label>
      <div className="senha">
        <input
          {...resto} placeholder={placeholder === undefined ? undefined : t(placeholder)} ref={ref} id={id} className="inp" type={ver ? 'text' : 'password'}
          aria-invalid={!!erro} aria-describedby={descr} spellCheck={false} autoCapitalize="off"
          onKeyUp={(e) => { lerCaps(e); onKeyUp?.(e); }} onKeyDown={(e) => { lerCaps(e); onKeyDown?.(e); }}
          onBlur={(e) => { setCaps(false); onBlur?.(e); }}
        />
        <button type="button" className="ver" aria-label={t(ver ? 'Esconder a senha' : 'Mostrar a senha')} aria-pressed={ver} aria-controls={id} onClick={() => setVer((v) => !v)}>
          <Icone n={ver ? 'eyeOff' : 'eye'} cls="sm" />
        </button>
      </div>
      {caps ? <span className="fld-caps" id={id + '-caps'}><Icone n="tri" cls="xs" />{t('Caps Lock está ligado')}</span> : null}
      {erroNoAviso ? null : <ErroCampo id={id + '-erro'} msg={erro} />}
    </div>
  );
});
