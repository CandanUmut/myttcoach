/*
  Buttons and chips.
*/
import type { ComponentChildren, JSX } from 'preact';
import { Icon, type IconName } from './icons';

/* ---------- Buttons ---------- */

type ButtonKind = 'primary' | 'strong' | 'quiet' | 'ghost' | 'danger' | 'onhead';

export function Button({
  kind = 'primary',
  icon,
  children,
  big,
  wide,
  href,
  onClick,
  disabled,
  type = 'button',
  label,
  class: cls,
}: {
  kind?: ButtonKind;
  icon?: IconName;
  children?: ComponentChildren;
  big?: boolean;
  wide?: boolean;
  href?: string;
  onClick?: (e: JSX.TargetedMouseEvent<HTMLElement>) => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  label?: string;
  class?: string;
}) {
  const c = `btn btn--${kind}${big ? ' btn--big' : ''}${wide ? ' btn--wide' : ''}${!children ? ' btn--icon' : ''}${cls ? ` ${cls}` : ''}`;
  const inner = (
    <>
      {icon ? <Icon name={icon} size={big ? 28 : 22} /> : null}
      {children ? <span>{children}</span> : null}
    </>
  );
  if (href && !disabled) {
    return (
      <a class={c} href={href} aria-label={label} onClick={onClick}>
        {inner}
      </a>
    );
  }
  return (
    <button class={c} type={type} onClick={onClick} disabled={disabled} aria-label={label}>
      {inner}
    </button>
  );
}

/* ---------- Chips and toggles ---------- */

export function Chip({
  children,
  selected,
  onClick,
  icon,
  rank,
}: {
  children: ComponentChildren;
  selected?: boolean;
  onClick?: () => void;
  icon?: IconName;
  rank?: number;
}) {
  return (
    <button type="button" class={`chip${selected ? ' is-selected' : ''}`} aria-pressed={selected ? 'true' : 'false'} onClick={onClick}>
      {rank ? <span class="chip__rank">{rank}</span> : icon ? <Icon name={icon} size={20} /> : null}
      <span>{children}</span>
    </button>
  );
}
