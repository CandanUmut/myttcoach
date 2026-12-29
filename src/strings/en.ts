/* Every text the player reads, except the course itself (content/course). Short, everyday words. */
import type { Area, Minutes, With } from '../coach/types';

export const app = { name: 'Third Ball' };

export const nav = { today: 'Today', schedule: 'Schedule', moves: 'Moves' };

export const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const dayLong = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const monthLong = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const common = {
  back: 'Back',
  close: 'Close',
  cancel: 'Cancel',
  settings: 'Settings',
  mainNav: 'Main',
  tomorrow: 'Tomorrow',
  yesterday: 'Yesterday',
  today: 'Today',
  watchMove: (name: string) => `See it: ${name}`,
};

/* Names of the parts of a lesson */
export const partTitles = {
  warmup: 'Warm up',
  rally: 'Easy rally',
  touch: 'Feel the ball',
  course: { a: 'Learn it', b: 'Make it steady', c: 'Now move and use it' },
  drills: { a: 'Drill 1: you know what comes', b: 'Drill 2: one step harder', c: 'Now you don’t know what comes' },
  use: 'Now use it',
  serve: 'Serve',
  body: 'Legs and body',
  game: 'Game',
  cooldown: 'Cool down',
  doublePoint: (short: string) => `A point you win with your ${short} counts 2.`,
};

export const withText: Record<With, { name: string; sub: string; inline: string }> = {
  partner: { name: 'A partner', sub: 'Someone at the table with you', inline: 'with a partner' },
  robot: { name: 'A robot', sub: 'A machine that plays balls to you', inline: 'with a robot' },
  alone: { name: 'Alone, with a table', sub: 'Serves, and hits against a folded table or a wall', inline: 'alone at the table' },
  none: { name: 'No table', sub: 'At home, with a bat and a ball', inline: 'without a table' },
};

export const levelText: Record<1 | 2 | 3 | 4, { name: string; sub: string }> = {
  1: { name: 'Beginner', sub: 'I want to learn the basic shots.' },
  2: { name: 'I can rally', sub: '20 forehands and 20 backhands in a row.' },
  3: { name: 'Club player', sub: 'I play topspin and matches.' },
  4: { name: 'League player', sub: 'I play tournaments or a good league.' },
};

export const setupText = {
  title: 'Your table tennis coach',
  intro: 'Five short questions. Then you get a lesson for every training day.',
  editTitle: 'Your training',
  level: 'How well do you play?',
  with: 'Who do you train with?',
  days: 'Which days do you train?',
  minutes: 'How many minutes?',
  hand: 'Your playing hand',
  hands: { R: 'Right', L: 'Left' },
  min: (n: Minutes) => `${n}`,
  start: 'Show my lesson',
  save: 'Save',
  needLevel: 'Pick your level first.',
  needDay: 'Pick at least one day.',
  editNote: 'Your past lessons stay. Lessons from today on change.',
  restore: 'I have a backup',
};

export const todayText = {
  think: 'Think of one thing',
  min: 'min',
  minutes: (n: number) => `${n} minutes`,
  lessonOf: (n: number, of: number) => `Lesson ${n} of ${of}`,
  again: (date: string) => `You did this on ${date}.`,
  change: 'Change today',
  changeTitle: 'Only for today',
  changeBody: 'Your normal training days stay the same.',
  changeDone: 'Done',
  goal: 'Goal',
  swap: (n: number) => `Swap jobs after ${n} minutes.`,
  see: 'See the move',
  review: (name: string) => `Then a few minutes of last time: ${lower(name)}.`,
  wrong: 'If it goes wrong',
  next: 'Next lesson',
  restTitle: 'No training today',
  firstTitle: (day: string) => `Your first lesson is ${day}`,
  restBody: 'Rest is part of training.',
  trainAnyway: 'Train today anyway',
  you: 'You',
  partner: 'Partner',
  tableLabel: (shots: string) => `Table drawing. ${shots}`,
  shot: (n: number, who: string, from: string, to: string) => `${n}: ${who} play${who === 'you' ? '' : 's'} from the ${from} to the ${to}.`,
  who: { me: 'you', partner: 'your partner' },
  place: { F: 'forehand corner', M: 'middle', B: 'backhand corner' } as Record<string, string>,
  shortBall: 'short',
  homeHint: 'On an iPhone, add this app to your Home Screen. Safari can delete your lessons if you don’t open the app for a week.',
  homeOk: 'OK',
};

export const noteText = {
  title: 'Tell your coach',
  hint: 'You don’t have to. If you write something, the next lessons change.',
  label: 'How was it?',
  placeholder: 'My backhand was bad. Too easy. I didn’t train.',
  send: 'Send',
  undo: 'Undo',
  you: 'You wrote',
  coach: 'Your coach',
  remove: 'Delete',
  hard: 'Okay. Next time you do the same lesson again.',
  easy: 'Okay. Next time you go one step further.',
  skipped: 'Okay. This lesson comes back next time.',
  weak: (areas: string, one: boolean) => `I added extra ${areas} to ${one ? 'your next lessons' : 'your next lessons, one after the other'}.`,
  weakAlready: (areas: string) => `Good that you say it. Your next lesson already works on ${areas}.`,
  good: (areas: string) => `Good to hear about your ${areas}.`,
  pain: 'Pain is a sign to stop. Rest that part. If it is not better in a few days, see a doctor.',
  unknown: 'Saved. But I only know simple words, and I found none here. So your lessons stay the same. Try “too easy”, “too hard”, “didn’t train” or “backhand was bad”.',
  areas: {
    forehand: 'forehand', backhand: 'backhand', serve: 'serves', return: 'returns', push: 'pushes',
    topspin: 'topspin', block: 'blocks', footwork: 'footwork', match: 'match points',
  } as Record<Area, string>,
};

export const scheduleText = {
  title: 'Schedule',
  everyDay: 'Every day',
  change: 'Change my training',
  summary: (days: string, min: number, w: string) => `${days}. ${min} minutes, ${w}.`,
  course: (n: number, of: number) => `Beginner course: topic ${n} of ${of}`,
  courseDone: 'Beginner course finished. Now three kinds of day take turns.',
  rotation: 'Three kinds of day take turns: attack, serve and return, movement and matches.',
  thisWeek: 'This week',
  nextWeek: 'Next week',
  weekOf: (d: string) => `Week of ${d}`,
  past: 'Past lessons',
  noPast: 'Your lessons show up here after each training day.',
  skipped: 'Not trained. This lesson came back.',
  plan: 'This can still change. It depends on what you tell your coach.',
  old: 'Before the new lessons',
  oldSessions: (n: number) => `${n} ${n === 1 ? 'session' : 'sessions'}`,
  oldSince: (a: string, b: string) => `From ${a} to ${b}`,
  matches: 'Your old matches',
  won: 'Won',
  lost: 'Lost',
  noResult: 'No result',
  lefty: 'left-handed',
  track: { course: 'Beginner course', attack: 'Attack', serve: 'Serve and return', move: 'Movement' },
};

export const movesText = {
  title: 'Moves',
  intro: 'Tap a move to see it in 3D.',
  groups: { stroke: 'Shots', serve: 'Serves', feet: 'Feet' },
  tools: 'More help',
  words: 'What the words mean',
  what: 'What it is',
  when: 'When you use it',
  how: 'How to do it',
  wrong: 'If it goes wrong',
  notFound: 'This move does not exist.',
};

export const settingsText = {
  title: 'Settings',
  training: 'Change my training',
  look: 'Colours',
  themes: { auto: 'Like my phone', light: 'Light', dark: 'Dark' } as Record<string, string>,
  data: 'Your data',
  dataNote: 'Everything stays on this phone. Nobody else can see it. Save a copy now and then.',
  export: 'Save a copy',
  import: 'Open a saved copy',
  imported: 'Your saved copy is open.',
  importConfirm: 'This replaces everything in the app with your saved copy.',
  importYes: 'Replace',
  reset: 'Delete everything',
  resetConfirm: 'This deletes your lessons, your notes and your old training from this phone. You cannot undo it.',
  erase: 'Delete',
  about: 'About',
  aboutBody: 'The lessons follow how table tennis coaches teach: one topic at a time, easy first, then with movement, then in a game. The app follows fixed rules. It cannot see you play.',
  moreApps: 'More free apps by the same developer',
  version: (v: string) => `Version ${v}`,
};

export const viewerText = {
  loading: 'Loading the 3D move…',
  noWebgl: 'Your phone cannot show the 3D move. The text below tells you how to do it.',
  play: 'Play',
  pause: 'Pause',
  speed: 'Speed',
  slow: 'Slow',
  normal: 'Normal',
  scrub: 'Move through the shot',
  cameras: { front: 'Front', side: 'Side', top: 'Top', eyes: 'Yours' } as Record<string, string>,
  camera: 'View',
  lefty: 'Shown left-handed, like you.',
  infoBody: 'The 3D move shows the big shape and the timing. It does not show small wrist moves.',
  phases: {
    Backswing: 'Swing back', Contact: 'Hit', 'Follow-through': 'Finish', Recover: 'Back to ready', Toss: 'Throw',
    'Land and settle': 'Land', 'Split step': 'Small hop', 'Step in, backswing': 'Step in', 'Step in, cock the wrist': 'Step in',
    'Step in, small backswing': 'Step in', 'Tiny touch': 'Soft touch', 'Ready on the backhand side': 'Ready', 'Push off, step': 'Side step',
  } as Record<string, string>,
};

export const serveLabText = {
  name: 'Serve practice',
  sub: 'Serve 10 balls and see how many hit the target.',
  intro: 'Pick a serve and a target. Serve 10 balls. After each ball, tap where it bounced.',
  pickServe: 'Serve',
  target: 'Target',
  short: 'Short',
  half: 'Middle',
  long: 'Long',
  mixed: 'Mixed',
  netLabel: 'Net',
  endLabel: 'End of the table',
  targetHelp: {
    short: 'Short: it bounces near the net.',
    half: 'Middle: it bounces in the middle of their side.',
    long: 'Long: it bounces near the end of the table.',
    mixed: 'Mixed: one short, one long, one short, and so on.',
  } as Record<string, string>,
  start: 'Start 10 serves',
  serveN: (n: number, of: number) => `Serve ${n} of ${of}`,
  aimFor: (zone: string) => `Serve it ${zone.toLowerCase()}`,
  tapHint: 'Tap where it bounced, or use the buttons.',
  orPick: 'Where it bounced',
  net: 'Missed',
  undo: 'Undo',
  hit: 'On target',
  miss: 'Off target',
  done: 'Your score',
  score: (n: number, of: number) => `${n} of ${of}`,
  best: (n: number) => `Your best: ${n} of 10`,
  again: 'Serve 10 more',
  history: 'Your scores',
  noHistory: 'No scores yet.',
  trendLabel: (name: string, scores: number[]) => `${name}: last scores ${scores.join(', ')} of 10.`,
  zoneNames: { short: 'Short', half: 'Middle', long: 'Long', out: 'Missed' } as Record<string, string>,
  tableLabel: (n: number) => `Other side of the table. ${n} serves marked. Tap where the serve bounced.`,
  quit: 'Stop',
};

export const spinText = {
  name: 'Bat angle',
  sub: 'How to hold the bat against each spin.',
  intro: 'Pick the spin that comes to you, and your shot.',
  incoming: 'The spin that comes to you',
  amount: 'How much spin',
  light: 'A little',
  heavy: 'A lot',
  stroke: 'Your shot',
  bat: 'Hold the bat',
  swing: 'Swing',
  open: (deg: number) => `Tilted back, about ${deg}°`,
  closed: (deg: number) => `Tilted forward, about ${deg}°`,
  upright: 'Straight up',
  swingDir: (deg: number) =>
    deg >= 55 ? 'Mostly up' : deg >= 25 ? 'Forward and up' : deg > -15 ? 'Forward' : deg > -45 ? 'Forward and down' : 'Mostly down',
  better: (name: string) => `A better shot here: ${name.toLowerCase()}.`,
  diagramLabel: (bat: string, swing: string) => `From the side. Bat: ${bat.toLowerCase()}. Swing: ${swing.toLowerCase()}.`,
  legend: 'You are on the left. The net is on the right.',
  approx: 'The angles are a start. Watch your ball and change them a little.',
  sidespinNote: 'Sidespin often comes with some topspin or backspin too.',
};

function lower(s: string): string {
  return s ? s[0]!.toLowerCase() + s.slice(1) : s;
}

export const devText = {
  title: 'Pose editor',
  camera: 'Camera',
  play: 'Play',
  pause: 'Pause',
  addKey: 'Add key here',
  removeKey: 'Remove key',
  keyTime: 'Key time',
  group: 'Joints',
  copy: 'Copy JSON',
  copied: 'Copied',
  json: 'Animation JSON',
};
