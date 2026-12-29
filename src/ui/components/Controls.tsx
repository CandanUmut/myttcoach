import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef } from 'preact/hooks';
import { Icon, type IconName } from '../../design/icons';

/** A big tappable row: radio (single) or checkbox (multi). */
export function OptionRow({
  title,
  sub,
  selected,
  onClick,
  multi,
  icon,
  badge,
}: {
  title: ComponentChildren;
  sub?: ComponentChildren;
  selected: boolean;
  onClick: () => void;
  multi?: boolean;
  icon?: IconName;
  badge?: ComponentChildren;
}) {
  return (
    <button type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={selected} class={`option${selected ? ' is-on' : ''}`} onClick={onClick}>
      {icon ? (
        <span class="option__icon">
          <Icon name={icon} size={26} />
        </span>
      ) : null}
      <span class="option__text">
        <span class="option__title">{title}</span>
        {sub ? <span class="option__sub">{sub}</span> : null}
      </span>
      {badge ? <span class="option__badge">{badge}</span> : <span class={`option__mark${multi ? ' option__mark--box' : ''}`} aria-hidden="true" />}
    </button>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: ComponentChildren }[];
  value: T | null | undefined;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div class="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button type="button" role="radio" aria-checked={o.value === value} class={`seg${o.value === value ? ' is-on' : ''}`} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Dialog({
  open,
  title,
  children,
  onClose,
  actions,
}: {
  open: boolean;
  title: string;
  children?: ComponentChildren;
  onClose: () => void;
  actions: ComponentChildren;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const tid = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
    }
    if (!open && d.open) d.close();
  }, [open]);
  // the phone's Back button closes the sheet and stays on the page
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    history.pushState({ sheet: true }, '');
    const onPop = () => close.current();
    addEventListener('popstate', onPop);
    return () => {
      removeEventListener('popstate', onPop);
      if ((history.state as { sheet?: boolean } | null)?.sheet) history.back();
    };
  }, [open]);
  return (
    <dialog ref={ref} class="dialog" onClose={onClose} onCancel={onClose} aria-labelledby={tid}>
      <div class="dialog__body">
        <h2 id={tid} class="section-title">{title}</h2>
        {children}
        <div class="dialog__actions">{actions}</div>
      </div>
    </dialog>
  );
}

