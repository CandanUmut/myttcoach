import { course, moveById } from '../../content/load';
import { Icon } from '../../design/icons';
import { common, movesText as T, serveLabText, spinText } from '../../strings/en';
import { forHand } from '../format';
import { coach } from '../state';
import { back } from '../router';
import { BackBar, BottomNav } from '../components/BottomNav';
import { Fixes } from '../components/LessonView';
import { MoveViewer } from '../components/MoveViewer';

function Row({ href, title, sub }: { href: string; title: string; sub: string }) {
  return (
    <a class="row" href={href}>
      <span class="row__main">
        <strong>{title}</strong>
        <span>{sub}</span>
      </span>
      <Icon name="forward" size={22} />
    </a>
  );
}

export function Moves() {
  return (
    <div class="screen">
      <header class="pagehead">
        <h1>{T.title}</h1>
        <p class="muted">{T.intro}</p>
      </header>
      {(['stroke', 'serve', 'feet'] as const).map((g) => (
        <section class="week">
          <h2>{T.groups[g]}</h2>
          {course.moves.filter((m) => m.group === g).map((m) => (
            <Row href={`#/moves/${m.id}`} title={m.name} sub={m.what} />
          ))}
        </section>
      ))}
      <section class="week">
        <h2>{T.tools}</h2>
        <Row href="#/serve-lab" title={serveLabText.name} sub={serveLabText.sub} />
        <Row href="#/spin" title={spinText.name} sub={spinText.sub} />
      </section>
      <section class="week">
        <h2>{T.words}</h2>
        <dl class="fixes">
          {course.words.map(([w, m]) => (
            <div>
              <dt>{w}</dt>
              <dd>{m}</dd>
            </div>
          ))}
        </dl>
      </section>
      <BottomNav active="moves" />
    </div>
  );
}

export function MovePage({ id }: { id: string }) {
  const m = moveById.get(id);
  const hand = coach.value?.hand;
  return (
    <div class="screen">
      <BackBar label={common.back} onBack={() => back('/moves')} />
      {m ? (
        <>
          <header class="pagehead">
            <h1>{m.name}</h1>
            <p>{m.what}</p>
          </header>
          <MoveViewer animationId={m.id} />
          <section class="week">
            <h2>{T.how}</h2>
            <ol class="how">
              {m.do.map((d) => (
                <li>{forHand(d, hand)}</li>
              ))}
            </ol>
          </section>
          <section class="week">
            <h2>{T.when}</h2>
            <p>{forHand(m.when, hand)}</p>
          </section>
          <section class="week">
            <h2>{T.wrong}</h2>
            <Fixes list={m.fix} />
          </section>
        </>
      ) : (
        <p>{T.notFound}</p>
      )}
      <BottomNav active="moves" />
    </div>
  );
}
