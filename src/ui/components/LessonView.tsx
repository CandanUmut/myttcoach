import { useState } from 'preact/hooks';
import type { Given } from '../../coach/types';
import { moveById } from '../../content/load';
import { Button } from '../../design/components';
import { common, todayText as T } from '../../strings/en';
import { forHand } from '../format';
import { coach } from '../state';
import { Dialog } from './Controls';
import { MoveViewer } from './MoveViewer';
import { Table } from './Table';

/** The lesson, like a coach's paper: minutes on the left, what to do on the right. */
export function LessonView({ given }: { given: Given }) {
  const l = given.lesson;
  const hand = coach.value?.hand;
  const [show, setShow] = useState(false);
  const move = moveById.get(l.move);
  return (
    <>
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
