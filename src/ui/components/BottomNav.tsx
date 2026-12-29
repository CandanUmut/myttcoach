import { Icon, type IconName } from '../../design/icons';
import { common, nav } from '../../strings/en';

const items: { key: keyof typeof nav; icon: IconName; href: string }[] = [
  { key: 'today', icon: 'today', href: '#/today' },
  { key: 'schedule', icon: 'plan', href: '#/schedule' },
  { key: 'moves', icon: 'learn', href: '#/moves' },
];

export function BottomNav({ active }: { active: keyof typeof nav }) {
  return (
    <nav class="bottomnav" aria-label={common.mainNav}>
      <ul>
        {items.map((it) => (
          <li>
            <a href={it.href} aria-current={active === it.key ? 'page' : undefined}>
              <Icon name={it.icon} size={26} />
              <span>{nav[it.key]}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Top row of a page that is not a tab. */
export function BackBar({ onBack, label }: { onBack: () => void; label: string }) {
  return (
    <div class="backbar">
      <button type="button" onClick={onBack}>
        <Icon name="back" size={24} />
        <span>{label}</span>
      </button>
    </div>
  );
}
