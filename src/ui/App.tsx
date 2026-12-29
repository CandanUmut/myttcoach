import { match, path } from './router';
import { coach, loaded } from './state';
import { Setup } from './screens/Setup';
import { Today } from './screens/Today';
import { LessonPage, Schedule } from './screens/Schedule';
import { MovePage, Moves } from './screens/Moves';
import { Settings } from './screens/Settings';
import { ServeLab } from './screens/ServeLab';
import { SpinHelper } from './screens/SpinHelper';
import { DevShot } from './screens/DevShot';
import { PoseEditor } from './screens/PoseEditor';

function Routes() {
  void path.value;
  let m: Record<string, string> | null;
  if (match('/dev/poses')) return <PoseEditor />;
  if ((m = match('/dev/shot/:id/:t/:cam'))) return <DevShot id={m.id!} t={Number(m.t)} cam={m.cam as never} />;
  if (!coach.value) return <Setup />;
  if (match('/setup')) return <Setup />;
  if (match('/schedule')) return <Schedule />;
  if ((m = match('/lesson/:date'))) return <LessonPage key={m.date} date={m.date!} />;
  if (match('/moves')) return <Moves />;
  // links from the first version still open the right move
  if ((m = match('/moves/:id') ?? match('/learn/:id'))) return <MovePage key={m.id} id={m.id!} />;
  if (match('/settings')) return <Settings />;
  if (match('/serve-lab')) return <ServeLab />;
  if (match('/spin')) return <SpinHelper />;
  return <Today />;
}

export function App() {
  if (!loaded.value) return <div class="splash" aria-busy="true" />;
  return (
    <main>
      <Routes />
    </main>
  );
}
