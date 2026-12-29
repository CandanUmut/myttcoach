import { useEffect, useRef, useState } from 'preact/hooks';
import type { Given, LessonPart } from '../../coach/types';
import { moveById } from '../../content/load';
import { Button } from '../../design/components';
import { common, partTitles, todayText as T } from '../../strings/en';
import { forHand } from '../format';
import { coach } from '../state';
import { Dialog } from './Controls';
import { MoveViewer } from './MoveViewer';
import { Table } from './Table';

/**
  The whole training in one line. It stays at the top while you scroll, shows where you are on the page,
  and jumps to a part if you tap it. Nobody has to tap it.
*/
function PlanBar({ parts, body }: { parts: LessonPart[]; body: boolean }) {
  const [now, setNow] = useState(0);
  const bar = useRef<HTMLElement>(null);
  const items = () => [...document.querySelectorAll<HTMLElement>('.parts > .part')];
  useEffect(() => {
    let raf = 0;
    const look = () => {
      raf = 0;
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 40;
      const at = items().filter((x) => x.getBoundingClientRect().top <= line).length - 1;
      setNow(Math.max(0, at));
    };
    const on = () => (raf ||= requestAnimationFrame(look));
    look();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', on);
      removeEventListener('resize', on);
    };
  }, [parts]);
  const isDrill = (p: LessonPart) => p.kind === 'drill' || p.kind === 'random';
  const drillNo = (i: number) => (isDrill(parts[i]!) ? parts.slice(0, i + 1).filter((p) => isDrill(p) || p.kind === 'learn').length : 0);
  return (
    <nav class="planbar" aria-label={T.plan} ref={bar}>
      {parts.map((p, i) => (
        <button type="button" class={i === now ? 'is-now' : ''} aria-label={T.jumpTo(p.minutes, p.title)} aria-current={i === now ? 'step' : undefined} onClick={() => items()[i]?.scrollIntoView({ block: 'start' })}>
          <strong class="num">{p.minutes}</strong>
          <span>{p.kind === 'game' && body ? T.jumpBody : p.title === partTitles.touch ? T.jumpBall : drillNo(i) ? T.jumpDrill(drillNo(i)) : T.jump[p.kind]}</span>
        </button>
      ))}
    </nav>
  );
}

/** The lesson, like a coach's paper: minutes on the left, what to do on the right. */
export function LessonView({ given, children }: { given: Given; children?: preact.ComponentChildren }) {
  const l = given.lesson;
  const hand = coach.value?.hand;
  const [show, setShow] = useState(false);
  const move = moveById.get(l.move);
  return (
    <>
      <PlanBar parts={l.parts} body={given.with === 'none'} />
      {children}
      <ol class="parts">
        {l.parts.map((p) => (
          <li class={`part part--${p.kind}`}>
            <p class="part__min num">
              <strong>{p.minutes}</strong> <span>{T.min}</span>
            </p>
            <div class="part__body">
              <h2>{p.title}</h2>
              <p>
                {forHand(p.do, hand)}
                {p.review ? ` ${T.review(p.review)}` : ''}
              </p>
              {p.path?.length ? <Table path={p.path} lefty={hand === 'L'} /> : null}
              {p.goal ? (
                <p class="part__goal">
                  <span>{T.goal}</span> {forHand(p.goal, hand)}
                </p>
              ) : null}
              {p.swapAfter ? <p class="part__swap">{T.swap(p.swapAfter)}</p> : null}
              {p.move && move ? (
                <Button kind="quiet" icon="play" onClick={() => setShow(true)}>
                  {T.see}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      {l.fix.length ? (
        <section class="wrong">
          <h2>{T.wrong}</h2>
          <Fixes list={l.fix} />
        </section>
      ) : null}
      {show && move ? (
        <Dialog
          open
          title={move.name}
          onClose={() => setShow(false)}
          actions={
            <Button wide onClick={() => setShow(false)}>
              {common.close}
            </Button>
          }
        >
          <MoveViewer animationId={move.id} />
          <ol class="how">
            {move.do.map((d) => (
              <li>{forHand(d, hand)}</li>
            ))}
          </ol>
        </Dialog>
      ) : null}
    </>
  );
}

export function Fixes({ list }: { list: [string, string][] }) {
  const hand = coach.value?.hand;
  return (
    <dl class="fixes">
      {list.map(([see, todo]) => (
        <div>
          <dt>{see}</dt>
          <dd>{forHand(todo, hand)}</dd>
        </div>
      ))}
    </dl>
  );
}
