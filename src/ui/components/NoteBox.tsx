import { useState } from 'preact/hooks';
import { Button } from '../../design/components';
import { noteText as T } from '../../strings/en';
import { coachReply, data, removeNote, sendNote } from '../state';

/** One box, never required. The coach answers with what really changes. */
export function NoteBox({ lessonDate }: { lessonDate: string | null }) {
  const [text, setText] = useState('');
  const notes = data.value.notes.filter((n) => n.lessonDate === lessonDate && (lessonDate || true));
  return (
    <section class="tell">
      <h2 id="tell">{T.title}</h2>
      {notes.map((n) => (
        <div class="tell__note">
          <p class="tell__you">
            <span class="sr-only">{T.you}: </span>
            {n.text}
          </p>
          <p class="tell__coach" role="status">
            {coachReply(n)}
          </p>
          <button type="button" class="link" onClick={() => removeNote(n.id)}>
            {T.undo}
          </button>
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          sendNote(text, lessonDate);
          setText('');
          (document.activeElement as HTMLElement | null)?.blur?.();
        }}
      >
        <p id="tell-hint" class="muted">
          {T.hint}
        </p>
        <textarea
          class="input input--area"
          rows={2}
          maxLength={400}
          aria-labelledby="tell"
          aria-describedby="tell-hint"
          placeholder={T.placeholder}
          value={text}
          onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
        />
        <Button type="submit" kind={text.trim() ? 'primary' : 'quiet'}>
          {T.send}
        </Button>
      </form>
    </section>
  );
}
