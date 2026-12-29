import { useState } from 'preact/hooks';
import type { CoachProfile, Level, Minutes, With } from '../../coach/types';
import { Button } from '../../design/components';
import { common, dayLong, dayShort, levelText, setupText as T, withText } from '../../strings/en';
import { coach, saveCoach } from '../state';
import { back, navigate } from '../router';
import { OptionRow, Segmented } from '../components/Controls';
import { BackBar } from '../components/BottomNav';
import { RestoreButton } from './Settings';

const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** Everything the coach needs, on one page. */
export function Setup() {
  const old = coach.value;
  const [level, setLevel] = useState<Level | null>(old?.level ?? null);
  const [w, setWith] = useState<With>(old?.with ?? 'partner');
  const [days, setDays] = useState<number[]>(old?.days ?? [1, 3, 5]);
  const [minutes, setMinutes] = useState<Minutes>(old?.minutes ?? 60);
  const [hand, setHand] = useState<'R' | 'L'>(old?.hand ?? 'R');
  const [tried, setTried] = useState(false);
  const missing = level === null || !days.length;

  const save = () => {
    if (missing) {
      setTried(true);
      document.getElementById(level === null ? 'q-level' : 'q-days')?.scrollIntoView({ block: 'start' });
      return;
    }
    const p: CoachProfile = { ...(old ?? {}), level: level!, with: w, days: [...days].sort(), minutes, hand };
    saveCoach(p);
    navigate('/today', true);
  };

  const lengths: Minutes[] = old?.minutes === 20 ? [20, 30, 45, 60, 90] : [30, 45, 60, 90];
  return (
    <div class="screen screen--bare setup">
      {old ? <BackBar label={common.back} onBack={() => back('/today')} /> : null}
      <header class="pagehead">
        <h1>{old ? T.editTitle : T.title}</h1>
        <p class="muted">{old ? T.editNote : T.intro}</p>
      </header>

      <fieldset id="q-level" role="radiogroup">
        <legend>{T.level}</legend>
        {tried && level === null ? (
          <p class="error" role="alert">
            {T.needLevel}
          </p>
        ) : null}
        {([1, 2, 3, 4] as const).map((l) => (
          <OptionRow title={levelText[l].name} sub={levelText[l].sub} selected={level === l || (l === 4 && level === 5)} onClick={() => setLevel(l === 4 && old?.level === 5 ? 5 : l)} />
        ))}
      </fieldset>

      <fieldset role="radiogroup">
        <legend>{T.with}</legend>
        {(['partner', 'robot', 'alone', 'none'] as const).map((x) => (
          <OptionRow title={withText[x].name} sub={withText[x].sub} selected={w === x} onClick={() => setWith(x)} />
        ))}
      </fieldset>

      <fieldset id="q-days">
        <legend>{T.days}</legend>
        {tried && level !== null && !days.length ? (
          <p class="error" role="alert">
            {T.needDay}
          </p>
        ) : null}
        <div class="days">
          {WEEK.map((d) => (
            <button
              type="button"
              class={`day${days.includes(d) ? ' is-on' : ''}`}
              aria-pressed={days.includes(d)}
              aria-label={dayLong[d]}
              onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}
            >
              {dayShort[d]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>{T.minutes}</legend>
        <Segmented label={T.minutes} value={minutes} onChange={setMinutes} options={lengths.map((m) => ({ value: m, label: T.min(m) }))} />
      </fieldset>

      <fieldset>
        <legend>{T.hand}</legend>
        <Segmented
          label={T.hand}
          value={hand}
          onChange={setHand}
          options={[
            { value: 'L', label: T.hands.L },
            { value: 'R', label: T.hands.R },
          ]}
        />
      </fieldset>

      <div class="setup__go">
        <Button wide big onClick={save}>
          {old ? T.save : T.start}
        </Button>
        {!old ? <RestoreButton kind="ghost" label={T.restore} /> : null}
      </div>
    </div>
  );
}
