// Luna: personagem da IA. O estado (idle, listening, thinking, speaking, happy) muda a expressão.
export type EstadoLuna = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy';
export type TamanhoLuna = 'xs' | 'md' | 'lg' | 'xl' | 'fab';

export function LunaAvatar({ tam, estado = 'idle' }: { tam: TamanhoLuna; estado?: EstadoLuna }) {
  return (
    <span className={'luna luna--' + tam} data-state={estado} aria-hidden="true">
      <span className="luna-ring" />
      <span className="luna-ring r2" />
      <span className="luna-body"><span className="luna-shine" /></span>
      <span className="luna-face">
        <span className="luna-eye l"><i /></span>
        <span className="luna-eye r"><i /></span>
        <span className="luna-mouth" />
      </span>
    </span>
  );
}

/** Mesma marcação em texto, para a animação de entrada (montada fora do React). */
export const lunaMarkup = (tam: TamanhoLuna, estado: EstadoLuna = 'idle') =>
  '<span class="luna luna--' + tam + '" data-state="' + estado + '" aria-hidden="true"><span class="luna-ring"></span><span class="luna-ring r2"></span>' +
  '<span class="luna-body"><span class="luna-shine"></span></span><span class="luna-face"><span class="luna-eye l"><i></i></span><span class="luna-eye r"><i></i></span><span class="luna-mouth"></span></span></span>';
