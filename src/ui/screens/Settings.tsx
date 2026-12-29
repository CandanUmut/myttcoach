import { useRef, useState } from 'preact/hooks';
import { version } from '../../content/load';
import { Button } from '../../design/components';
import { common, settingsText as T } from '../../strings/en';
import { fromBackup, toBackup } from '../../storage/backup';
import { data, replaceAll, resetAll, setSettings, todayStr } from '../state';
import { Dialog, Segmented } from '../components/Controls';
import { BackBar } from '../components/BottomNav';
import { back, navigate } from '../router';

export function RestoreButton({ kind = 'quiet', label = T.import }: { kind?: 'quiet' | 'ghost'; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<ReturnType<typeof fromBackup> | null>(null);
  const open = (d: ReturnType<typeof fromBackup>) => {
    replaceAll(d);
    setPending(null);
    navigate(d.coach ? '/today' : '/', true);
  };
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        class="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={async (e) => {
          const el = e.target as HTMLInputElement;
          const f = el.files?.[0];
          if (!f) return;
          try {
            const d = fromBackup(await f.text());
            setError('');
            // nothing here yet: no need to ask
            if (data.value.coach) setPending(d);
            else open(d);
          } catch (err) {
            setError((err as Error).message);
          }
          el.value = '';
        }}
      />
      <Button kind={kind} wide onClick={() => input.current?.click()}>
        {label}
      </Button>
      {error ? (
        <p class="error" role="alert">
          {error}
        </p>
      ) : null}
      <Dialog
        open={!!pending}
        title={T.import}
        onClose={() => setPending(null)}
        actions={
          <>
            <Button kind="quiet" onClick={() => setPending(null)}>
              {common.cancel}
            </Button>
            <Button onClick={() => pending && open(pending)}>{T.importYes}</Button>
          </>
        }
      >
        <p>{T.importConfirm}</p>
      </Dialog>
    </>
  );
}

function download(name: string, text: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Settings() {
  const d = data.value;
  const [erase, setErase] = useState(false);
  return (
    <div class="screen screen--bare">
      <BackBar label={common.back} onBack={() => back('/today')} />
      <header class="pagehead">
        <h1>{T.title}</h1>
      </header>
      <Button wide href="#/setup">
        {T.training}
      </Button>

      <section class="week stack">
        <h2>{T.look}</h2>
        <Segmented label={T.look} value={d.settings.theme} onChange={(theme) => setSettings({ theme })} options={(['auto', 'light', 'dark'] as const).map((t) => ({ value: t, label: T.themes[t] }))} />
      </section>

      <section class="week stack">
        <h2>{T.data}</h2>
        <p>{T.dataNote}</p>
        <Button kind="quiet" wide onClick={() => download(`third-ball-${todayStr()}.json`, toBackup(d, new Date().toISOString()))}>
          {T.export}
        </Button>
        <RestoreButton />
        <Button kind="danger" wide onClick={() => setErase(true)}>
          {T.reset}
        </Button>
      </section>

      <section class="week stack">
        <h2>{T.about}</h2>
        <p>{T.aboutBody}</p>
        <a class="link" href="https://candanumut.github.io/showcase/" rel="noopener">
          {T.moreApps}
        </a>
        <p class="muted">{T.version(version)}</p>
      </section>

      <Dialog
        open={erase}
        title={T.reset}
        onClose={() => setErase(false)}
        actions={
          <>
            <Button kind="quiet" onClick={() => setErase(false)}>
              {common.cancel}
            </Button>
            <Button
              kind="danger"
              onClick={async () => {
                await resetAll();
                setErase(false);
                navigate('/', true);
              }}
            >
              {T.erase}
            </Button>
          </>
        }
      >
        <p>{T.resetConfirm}</p>
      </Dialog>
    </div>
  );
}
