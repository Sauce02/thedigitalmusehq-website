'use client';
import { useEffect } from 'react';
import { checkQuiz, completeLesson, enrol, saveNotes, type QuizState } from '@/app/actions/learn';
import { ActionForm, Field, Lost, Submit } from './form';
import { useKeptForm } from './kept-form';
export function Quiz({
  lesson,
  questions,
}: {
  lesson: string;
  questions: { q: string; options: string[] }[];
}) {
  const { state: s, run, ref, note, lost } = useKeptForm<QuizState>(checkQuiz, {}),
    miss = s.error ? (s.picked?.indexOf(-1) ?? -1) : -1;
  useEffect(() => {
    if (lost) return;
    (
      ref.current?.querySelector<HTMLElement>('[data-score]') ??
      (miss >= 0 ? ref.current?.querySelector<HTMLElement>(`[name=q${miss}]`) : null)
    )?.focus();
  }, [s, miss, lost, ref]);
  return (
    <form ref={ref} action={run} key={`${s.score ?? 'open'}${s.picked ?? ''}`} className="grid gap-10">
      {s.score !== undefined && (
        <p role="status" tabIndex={-1} data-score className="text-xl">
          You got{' '}
          <b className="tnum">
            {s.score} of {s.total}
          </b>{' '}
          right.
        </p>
      )}
      <input type="hidden" name="lesson" value={lesson} />
      {questions.map((q, i) => {
        const m = s.marks?.[i];
        return (
          <fieldset key={i} aria-describedby={miss === i ? 'q-miss' : undefined}>
            <legend className="text-lg">{q.q}</legend>
            {miss === i && (
              <p id="q-miss" className="mt-2 text-danger">
                Choose an answer here, then check again.
              </p>
            )}
            <div className="mt-3 grid gap-1">
              {q.options.map((o, j) => (
                <label key={j} className="check min-h-11 items-center !gap-3">
                  <input
                    type="radio"
                    name={`q${i}`}
                    value={j}
                    defaultChecked={s.picked?.[i] === j}
                    className="!mt-0"
                  />
                  <span>
                    {o}
                    {m && j === m.answer && <b className="text-ok"> (correct answer)</b>}
                  </span>
                </label>
              ))}
            </div>
            {m && (
              <p className={`note mt-3 ${m.right ? 'note-ok' : ''}`}>
                <b>{m.right ? 'Right.' : 'Not quite.'}</b> {m.why}
              </p>
            )}
          </fieldset>
        );
      })}
      <Lost lost={lost} note={note} />
      {s.error && miss < 0 && !lost && (
        <p role="alert" className="note note-bad">
          {s.error}
        </p>
      )}
      <Submit className="btn btn-ghost justify-self-start" busy="Checking…">
        {s.score === undefined ? 'Check my answers' : 'Check again'}
      </Submit>
    </form>
  );
}
export const Complete = ({ lesson, done, next }: { lesson: string; done: boolean; next: string | null }) => (
  <ActionForm action={completeLesson} className="grid justify-items-start gap-3">
    <input type="hidden" name="lesson" value={lesson} />
    {next && <input type="hidden" name="next" value={next} />}
    {done ? (
      <Submit name="undo" value="1" className="link min-h-11" busy="Saving…">
        Mark as not done
      </Submit>
    ) : (
      <Submit busy="Saving…">{next ? 'Done, next lesson' : 'Finish the course'}</Submit>
    )}
  </ActionForm>
);
export const Notes = ({ lesson, notes }: { lesson: string; notes: string }) => (
  <ActionForm action={saveNotes} className="grid gap-3">
    {(s) => (
      <>
        <input type="hidden" name="lesson" value={lesson} />
        <Field
          label="Your notes"
          hint="Only you can see these."
          name="notes"
          textarea
          rows={6}
          maxLength={10000}
          defaultValue={notes}
          state={s}
        />
        <Submit className="btn btn-ghost btn-sm justify-self-start" busy="Saving…">
          Save notes
        </Submit>
      </>
    )}
  </ActionForm>
);
export const Enrol = ({ course, label }: { course: string; label: string }) => (
  <ActionForm action={enrol} className="grid justify-items-start gap-3">
    <input type="hidden" name="course" value={course} />
    <Submit busy="Opening…">{label}</Submit>
  </ActionForm>
);
