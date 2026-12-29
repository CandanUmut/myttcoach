import { todayText as T } from '../../strings/en';

/*
  Where the ball goes, seen from your side of the table.
  Capital letters are your side, small ones your partner's: F forehand, M middle, B backhand; "s" = short.
  Your ball is orange, your partner's is white. "!" is a serve: it bounces on the own side first.
  "|" is another way to play the ball before it: both get the same number.
*/
const W = 320;
const NEAR = { y: 172, half: 146 };
const FAR = { y: 34, half: 92 };

/** x: -1 left … 1 right, z: 0 my end line … 1 the far end line */
function at(x: number, z: number): [number, number] {
  // perspective: the far half looks shorter
  const k = z / (z + (1 - z) * (NEAR.half / FAR.half));
  const s = z === 0 ? 0 : z === 1 ? 1 : k;
  const half = NEAR.half + (FAR.half - NEAR.half) * s;
  return [W / 2 + x * half, NEAR.y + (FAR.y - NEAR.y) * s];
}

function spot(code: string, lefty: boolean, edge = false): [number, number] {
  const mine = code[0] === code[0]!.toUpperCase();
  const c = code[0]!.toUpperCase();
  const side = c === 'F' ? 1 : c === 'B' ? -1 : 0;
  // my forehand is on my right; my partner looks the other way, so theirs is on my left
  const x = side * (mine ? 1 : -1) * 0.66 * (lefty ? -1 : 1);
  const short = code.endsWith('s');
  return mine ? at(x, edge ? 0.01 : short ? 0.36 : 0.09) : at(x, edge ? 0.99 : short ? 0.66 : 0.92);
}

export function Table({ path, lefty = false }: { path: string[]; lefty?: boolean }) {
  let count = 0;
  const shots = path.map((code) => {
    const or = code.startsWith('|');
    const serve = code.includes('!');
    const [a, b] = code.replace(/[|!]/g, '').split('>') as [string, string];
    if (!or) count++;
    const mine = a[0] === a[0]!.toUpperCase();
    const [x0, y0] = spot(a, lefty, serve);
    const [x2, y2] = spot(b, lefty);
    // the first bounce of a serve: near the server's end line for a long serve, nearer the net for a short one
    const u = b.endsWith('s') ? 0.42 : 0.24;
    const [x1, y1] = serve ? [x0 + (x2 - x0) * u, y0 + (y2 - y0) * u] : [x0, y0];
    // a ball there and back must not be one line
    return { a, b, or, serve, x0, y0, x1, y1, x2: x2 + (mine ? 7 : -7), y2, mine, n: count };
  });
  // two balls of the partner in a row: my hit between them is left out, or the drawing is full of lines
  const gap = shots.some((s, i) => i > 0 && !s.or && !s.mine && !shots[i - 1]!.mine);
  // the ball flies over the net in an arc
  const top = (s: { x1: number; y1: number; x2: number; y2: number; mine: boolean }) => [(s.x1 + s.x2) / 2 + (s.mine ? 12 : -12), (s.y1 + s.y2) / 2 - 24] as const;
  const place = (c: string) => `${c.endsWith('s') ? `${T.shortBall} ` : ''}${T.place[c[0]!.toUpperCase()]}`;
  const label = shots.map((s) => T.shot(s.or ? `${T.or} ${s.n}` : `${s.n}`, s.mine ? T.who.me : T.who.partner, place(s.a), place(s.b))).join(' ');
  const [nl, ny] = at(-1.06, 0.5);
  const [nr] = at(1.06, 0.5);
  const c0 = at(0, 0);
  const c1 = at(0, 1);
  const tl = at(-1, 1);
  const tr = at(1, 1);
  const br = at(1, 0);
  const bl = at(-1, 0);
  return (
    <figure class="drawing">
    <svg class="table" viewBox={`0 0 ${W} 204`} role="img" aria-label={T.tableLabel(label)}>
      <path d={`M${tl} L${tr} L${br} L${bl} Z`} class="table__top" />
      <path d={`M${c0} L${c1}`} class="table__centre" />
      <path d={`M${bl} l0 7 L${br[0]} ${br[1] + 7} L${br}`} class="table__side" />
      <path d={`M${nl} ${ny} L${nl} ${ny - 13} L${nr} ${ny - 13} L${nr} ${ny} Z`} class="table__net" />
      <path d={`M${nl} ${ny - 13} L${nr} ${ny - 13}`} class="table__tape" />
      <text x={W / 2} y="20" class="table__who">
        {T.partner}
      </text>
      <text x={W / 2} y="199" class="table__who">
        {T.you}
      </text>
      {shots.map((s) => {
        const [cx, cy] = top(s);
        const ang = Math.atan2(s.y2 - cy, s.x2 - cx);
        const head = [0.5, -0.5].map((d) => `${s.x2 - 13 * Math.cos(ang + d)} ${s.y2 - 13 * Math.sin(ang + d)}`);
        return (
          <g class={s.mine ? 'shot shot--mine' : 'shot'}>
            {s.serve ? (
              <>
                <path d={`M${s.x0} ${s.y0} Q${(s.x0 + s.x1) / 2} ${(s.y0 + s.y1) / 2 - 10} ${s.x1} ${s.y1}`} class="shot__line" />
                <circle cx={s.x1} cy={s.y1} r="3.5" class="shot__bounce" />
              </>
            ) : null}
            <path d={`M${s.x1} ${s.y1} Q${cx} ${cy} ${s.x2} ${s.y2}`} class="shot__line" />
            <path d={`M${head[0]} L${s.x2} ${s.y2} L${head[1]}`} class="shot__head" />
          </g>
        );
      })}
      {shots.map((s, i) => {
        const [cx, cy] = top(s);
        // two balls from the same place: put the second number further along
        const t = 0.26 + 0.24 * shots.slice(0, i).filter((o) => o.a === s.a && (o.b === s.b || !o.or !== !s.or || o.mine === s.mine)).length;
        const x = (1 - t) ** 2 * s.x1 + 2 * (1 - t) * t * cx + t * t * s.x2;
        const y = (1 - t) ** 2 * s.y1 + 2 * (1 - t) * t * cy + t * t * s.y2;
        return (
          <g class={s.mine ? 'shot shot--mine' : 'shot'}>
            <circle cx={x} cy={y} r="10.5" class="shot__ball" />
            <text x={x} y={y + 4.6} class="shot__num">
              {s.n}
            </text>
          </g>
        );
      })}
    </svg>
      {shots.some((s) => s.or) ? <figcaption>{T.either}</figcaption> : null}
      {gap ? <figcaption>{T.between}</figcaption> : null}
    </figure>
  );
}
