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
