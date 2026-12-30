'use client';
import { useActionState } from 'react';
import { checkQuiz, completeLesson, enrol, saveNotes } from '@/app/actions/learn';
import { ActionForm, Field, Submit } from './form';
export function Quiz({ lesson, questions }: { lesson: string; questions: { q: string; options: string[] }[] }) {
  const [s, run] = useActionState(checkQuiz, {});
  return <form action={run} key={s.score === undefined ? 'open' : 'marked'} className="grid gap-10"><input type="hidden" name="lesson" value={lesson} />
    {questions.map((q, i) => { const m = s.marks?.[i]; return <fieldset key={i}><legend className="text-lg">{q.q}</legend><div className="mt-3 grid gap-1">{q.options.map((o, j) => <label key={j} className="check min-h-11 items-center !gap-3"><input type="radio" name={`q${i}`} value={j} defaultChecked={s.picked?.[i] === j} className="!mt-0" /><span>{o}{m && j === m.answer && <b className="text-ok"> (correct answer)</b>}</span></label>)}</div>{m && <p className={`note mt-3 ${m.right ? 'note-ok' : ''}`}><b>{m.right ? 'Right.' : 'Not quite.'}</b> {m.why}</p>}</fieldset>; })}
    {s.error && <p role="alert" className="note note-bad">{s.error}</p>}{s.score !== undefined && <p role="status" className="text-xl">You got <b className="tnum">{s.score} of {s.total}</b> right.</p>}
    <Submit className="btn btn-ghost justify-self-start" busy="Checking…">{s.score === undefined ? 'Check my answers' : 'Check again'}</Submit></form>;
}
export const Complete = ({ lesson, done, next }: { lesson: string; done: boolean; next: string | null }) => <ActionForm action={completeLesson} className="grid justify-items-start gap-3"><input type="hidden" name="lesson" value={lesson} />{next && <input type="hidden" name="next" value={next} />}
  {done ? <Submit name="undo" value="1" className="link min-h-11" busy="Saving…">Mark as not done</Submit> : <Submit busy="Saving…">{next ? 'Done, next lesson' : 'Finish the course'}</Submit>}</ActionForm>;
export const Notes = ({ lesson, notes }: { lesson: string; notes: string }) => <ActionForm action={saveNotes} className="grid gap-3">{(s) => <><input type="hidden" name="lesson" value={lesson} /><Field label="Your notes" hint="Only you can see these." name="notes" textarea rows={6} maxLength={10000} defaultValue={notes} state={s} /><Submit className="btn btn-ghost btn-sm justify-self-start" busy="Saving…">Save notes</Submit></>}</ActionForm>;
export const Enrol = ({ course, label }: { course: string; label: string }) => <ActionForm action={enrol} className="grid justify-items-start gap-3"><input type="hidden" name="course" value={course} /><Submit busy="Opening…">{label}</Submit></ActionForm>;
