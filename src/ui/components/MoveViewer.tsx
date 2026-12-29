import { useEffect, useRef, useState } from 'preact/hooks';
import type { MoveAnimation } from '../../three/animation';
import type { CameraPreset, MoveViewer as Engine } from '../../three/viewer';
import { loadAnimation } from '../../three/library';
import { Button } from '../../design/components';
import { viewerText as T } from '../../strings/en';
import { Segmented } from './Controls';
import { coach, data } from '../state';

function isDark(): boolean {
  const t = data.value.settings.theme;
  if (t === 'dark') return true;
  if (t === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function webglOk(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function MoveViewer({
  animationId,
  startT,
  startCam,
  paused,
  bare,
}: {
  animationId: string;
  startT?: number;
  startCam?: CameraPreset;
  paused?: boolean;
  bare?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const eng = useRef<Engine | null>(null);
  const [anim, setAnim] = useState<MoveAnimation | null>(null);
  const [state, setState] = useState({ t: startT ?? 0, phase: 0, playing: !paused });
  const [speed, setSpeed] = useState(1);
  const [cam, setCam] = useState<CameraPreset>(startCam ?? 'side');
  const reduced = prefersReducedMotion();
  const [failed, setFailed] = useState(false);
  const lefty = coach.value?.hand === 'L';

  useEffect(() => {
    if (!webglOk()) {
      setFailed(true);
      return;
    }
    let alive = true;
    let engine: Engine | null = null;
    (async () => {
      const [mod, a] = await Promise.all([import('../../three/viewer'), loadAnimation(animationId)]);
      if (!alive || !box.current || !a) {
        if (!a) setFailed(true);
        return;
      }
      engine = new mod.MoveViewer(box.current, isDark());
      eng.current = engine;
      const firstCam = startCam ?? a.camera ?? 'side';
      setCam(firstCam);
      engine.setCamera(firstCam);
      engine.setAnimation(a, lefty);
      engine.setSpeed(speed);
      if (startT !== undefined) engine.seek(startT);
      // with "reduce motion" the player waits for a tap
      if (paused || reduced) engine.pause();
      let last = -1;
      let lastT = -1;
      engine.onFrame = (s) => {
        // update React state at most ~10 times a second (immediately after a seek while paused)
        const now = performance.now();
        if (now - last > 90 || (!s.playing && s.t !== lastT)) {
          last = now;
          lastT = s.t;
          setState(s);
        }
      };
      setAnim(a);
    })().catch(() => setFailed(true));
    return () => {
      alive = false;
      engine?.dispose();
      eng.current = null;
    };
  }, [animationId, lefty]);

  if (failed) return <div class="viewer viewer--fail">{T.noWebgl}</div>;

  const phase = anim?.phases[state.phase];
  const phaseName = phase ? T.phases[phase.name] ?? phase.name : '';
  const cue = anim?.cues?.filter((c) => c.t <= state.t + 0.02).pop() ?? anim?.cues?.[0];
  const toggle = () => {
    const e = eng.current;
    if (!e) return;
    if (state.playing) e.pause();
    else {
      if (e.time >= 1) e.seek(0);
      e.play();
    }
    setState({ ...state, playing: !state.playing });
  };
  return (
    <div class={`viewer${bare ? ' viewer--bare' : ''}`}>
      <div class="viewer__stage" ref={box} role="img" aria-label={phase ? `${phaseName}. ${cue?.text ?? ''}` : T.loading}>
        {!anim ? <div class="viewer__loading">{T.loading}</div> : null}
      </div>
      {anim && !bare ? (
        <div class="viewer__caption" aria-live={state.playing ? 'off' : 'polite'}>
          <strong>{phaseName}</strong>
          {cue && cue.text !== phaseName ? <span>{cue.text}</span> : null}
        </div>
      ) : null}
      {anim && !bare ? (
        <div class="viewer__controls">
          <div class="viewer__scrub">
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(state.t * 1000)}
              aria-label={T.scrub}
              aria-valuetext={`${phaseName}, ${Math.round(state.t * 100)}%`}
              onInput={(e) => {
                const t = Number((e.target as HTMLInputElement).value) / 1000;
                eng.current?.pause();
                eng.current?.seek(t);
                setState({ ...state, t, playing: false });
              }}
            />
            <div class="viewer__marks" aria-hidden="true">
              {anim.phases.map((p, i) => (
                <span style={{ left: `${p.t * 100}%` }} class={i === state.phase ? 'is-on' : ''} />
              ))}
            </div>
          </div>
          <div class="viewer__row">
            <Button icon={state.playing ? 'pause' : 'play'} label={state.playing ? T.pause : T.play} onClick={toggle} />
            <Segmented
              label={T.speed}
              value={speed}
              onChange={(v) => {
                setSpeed(v);
                eng.current?.setSpeed(v);
              }}
              options={[{ value: 0.35, label: T.slow }, { value: 1, label: T.normal }]}
            />
          </div>
          <Segmented
            label={T.camera}
            value={cam}
            onChange={(v) => {
              setCam(v);
              eng.current?.setCamera(v);
            }}
            options={(['front', 'side', 'top', 'eyes'] as CameraPreset[]).map((c) => ({ value: c, label: T.cameras[c] }))}
          />
          <p class="muted small">
            {T.infoBody}
            {lefty ? ` ${T.lefty}` : ''}
          </p>
        </div>
      ) : null}
    </div>
  );
}

