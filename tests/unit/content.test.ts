import { describe, expect, it } from 'vitest';
import { course, spinHelper } from '../../src/content/load';
import type { Area, Topic } from '../../src/coach/types';
import { pool } from '../../src/coach/lesson';

const topics: Topic[] = [...course.beginner, ...course.attack, ...course.serve, ...course.move];
const X = course.parts;

/** Every sentence a player can read in the course. */
const texts: [string, string][] = [];
const walk = (where: string, v: unknown, key = '') => {
  if (typeof v === 'string') {
    if (!['id', 'move', 'kind', 'path', 'group'].includes(key)) texts.push([where, v]);
  } else if (Array.isArray(v)) v.forEach((x) => key !== 'path' && walk(where, x, key));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(`${where}.${k}`, x, k);
};
topics.forEach((t) => walk(t.id, t));
course.moves.forEach((m) => walk(m.id, m));
walk('parts', X);
walk('words', course.words);
spinHelper.cells.forEach((c) => walk(`spin ${c.stroke}/${c.spin}`, c.note));

describe('course content', () => {
  it('has 10 beginner topics and enough topics for every level', () => {
    expect(course.beginner).toHaveLength(10);
    for (const track of ['attack', 'serve', 'move'] as const) for (const L of [2, 3, 4, 5]) expect(pool(course, track, L).length, `${track} ${L}`).toBeGreaterThanOrEqual(5);
  });
  it('ids are unique and moves exist', () => {
    expect(new Set(topics.map((t) => t.id)).size).toBe(topics.length);
    const moves = new Set(course.moves.map((m) => m.id));
    for (const t of topics) expect(moves.has(t.move), `${t.id}: ${t.move}`).toBe(true);
    for (const s of spinHelper.strokes) expect(moves.has(s.moveId)).toBe(true);
  });
  it('every topic has all its parts', () => {
    for (const t of topics) {
      for (const k of ['a', 'b', 'c'] as const) expect(t[k].do, `${t.id}.${k}`).toBeTruthy();
      for (const k of ['title', 'short', 'think', 'game', 'sa', 'sb'] as const) expect(t[k], `${t.id}.${k}`).toBeTruthy();
      expect(t.fix.length).toBeGreaterThanOrEqual(2);
    }
  });
  it('every drill can stand alone: lesson 2 starts without drill 1', () => {
    for (const t of topics) for (const s of [t.b.do, t.c.do, t.ra, t.rb, t.sb, t.sa]) expect(s ?? '', t.id).not.toMatch(/^(Same|Now)\b|\bsame drill\b|\bas before\b/i);
  });
  it('ball paths are readable by the drawing', () => {
    for (const t of topics) for (const p of [t.a, t.b, t.c]) {
      for (const s of p.path ?? []) {
        expect(s, t.id).toMatch(/^\|?!?([FMB]s?>[fmb]s?|[fmb]s?>[FMB]s?)$/);
      }
      expect((p.path ?? []).length, t.id).toBeLessThanOrEqual(4);
    }
  });
  it('sentences are short', () => {
    for (const [where, text] of texts)
      for (const s of text.split(/(?<=[.!?])\s+/)) expect(s.split(/\s+/).length, `${where}: ${s}`).toBeLessThanOrEqual(16);
  });
  it('no coach jargon that is not explained', () => {
    const hard = /\b(loop\w*|cock(ed)?|backswing|follow-through|half-long|tempo|recover\w*|initiate|consisten\w+|contact|apex|on the rise|open (the )?(face|bat angle)|multiball|falkenberg|execute|anticipat\w+|optimal)\b/i;
    for (const [where, text] of texts) expect(hard.test(text), `${where}: ${text}`).toBe(false);
  });
  it('goals can be reached: never more hits than balls', () => {
    for (const [where, text] of texts) {
      const m = /\b(\d+)\b[^.]*? out of (\d+)/.exec(text);
      if (m) expect(Number(m[1]), `${where}: ${text}`).toBeLessThanOrEqual(Number(m[2]));
    }
  });
  it('every area a player can name has an extra part', () => {
    const areas: Area[] = ['forehand', 'backhand', 'serve', 'return', 'push', 'topspin', 'block', 'footwork', 'match'];
    for (const a of areas) for (const k of ['title', 'partner', 'robot', 'solo'] as const) expect(X.extra[a][k]).toBeTruthy();
  });
});
