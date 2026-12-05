'use client';
// Moldura das páginas de acesso (login e senha): formulário à esquerda e arte da plataforma à direita,
// no padrão do protótipo HydroVolt, com a Luna no lugar do Mind.
import { forwardRef, useState, type CSSProperties, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icone, Pulso } from '../ui';
import { LunaAvatar } from '../luna/Avatar';

const rnd = (seed: number) => { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Matriz de pontos da arte (mesmo padrão do mapa de ocorrências), fixa para não piscar.
const PONTOS = Array.from({ length: 40 }, (_, i) => { const r = rnd(i * 4.1 + 2); return r < 0.45 ? '' : r < 0.62 ? 'l1' : r < 0.76 ? 'l3' : r < 0.88 ? 'l2' : 'l4'; });

export function LayoutAcesso({ children }: { children: ReactNode }) {
  return (
    <div id="app" className="app">
      <div className="login">
        <div className="login-form">
          <div className="logo"><Pulso />EcoFluxo</div>
          {children}
        </div>
        <div className="lart" aria-hidden="true">
          <span className="ebw" style={{ color: 'var(--aqua-bright)' }}>Manutenção preditiva · IoT</span>
          <div className="mx">{PONTOS.map((c, i) => <span key={i} className={'dot ' + c} style={{ '--d': i } as CSSProperties} />)}</div>
          <div className="fl" style={{ top: '20%', right: '8%' }}><b>10 s</b>entre as leituras da bancada</div>
          <div className="fl" style={{ top: '50%', left: '6%', animationDelay: '-2s' }}><b>3 perfis</b>cada um com a sua visão</div>
          <div className="fl fl--luna" style={{ bottom: '30%', right: '10%', animationDelay: '-3.5s' }}>
            <LunaAvatar tam="md" estado="happy" />
            <span><b style={{ fontSize: 15 }}>Luna</b>“Pergunte aos seus dados”</span>
          </div>
          <h2>Energia, água e alertas<br /><b>em um só fluxo.</b></h2>
        </div>
      </div>
    </div>
  );
}

/** Mensagem de erro de um campo, ligada ao input por aria-describedby. */
export const ErroCampo = ({ id, msg }: { id: string; msg?: string }) => (msg ? <span className="fld-erro" id={id} role="alert">{msg}</span> : null);

/** Aviso geral do formulário (erro do servidor ou informação). */
export function Aviso({ tipo, children }: { tipo: 'erro' | 'info' | 'ok'; children: ReactNode }) {
  return (
    <div className={'err' + (tipo === 'info' ? ' err--info' : tipo === 'ok' ? ' err--ok' : '')} role={tipo === 'erro' ? 'alert' : 'status'}>
      <Icone n={tipo === 'erro' ? 'oct' : tipo === 'ok' ? 'check' : 'info'} cls="sm" />{children}
    </div>
  );
}

type PropsSenha = InputHTMLAttributes<HTMLInputElement> & { rotulo: string; erro?: string };

/** Campo de senha com mostrar/ocultar e aviso de Caps Lock ligado. Funciona com register do react-hook-form. */
export const CampoSenha = forwardRef<HTMLInputElement, PropsSenha>(function CampoSenha({ rotulo, erro, id = 'senha', onKeyUp, onKeyDown, onBlur, ...resto }, ref) {
  const [ver, setVer] = useState(false);
  const [caps, setCaps] = useState(false);
  const lerCaps = (e: React.KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.('CapsLock') ?? false);
  const descr = [erro ? id + '-erro' : '', caps ? id + '-caps' : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="fld">
      <span id={id + '-lbl'}>{rotulo}</span>
      <div className="senha">
        <input
          {...resto} ref={ref} id={id} className="inp" type={ver ? 'text' : 'password'} aria-labelledby={id + '-lbl'}
          aria-invalid={!!erro} aria-describedby={descr} spellCheck={false} autoCapitalize="off"
          onKeyUp={(e) => { lerCaps(e); onKeyUp?.(e); }} onKeyDown={(e) => { lerCaps(e); onKeyDown?.(e); }}
          onBlur={(e) => { setCaps(false); onBlur?.(e); }}
        />
        <button type="button" className="ver" aria-label={ver ? 'Esconder a senha' : 'Mostrar a senha'} aria-pressed={ver} aria-controls={id} onClick={() => setVer((v) => !v)}>
          <Icone n={ver ? 'eyeOff' : 'eye'} cls="sm" />
        </button>
      </div>
      {caps ? <span className="fld-caps" id={id + '-caps'}><Icone n="tri" cls="xs" />Caps Lock está ligado</span> : null}
      <ErroCampo id={id + '-erro'} msg={erro} />
    </div>
  );
});
