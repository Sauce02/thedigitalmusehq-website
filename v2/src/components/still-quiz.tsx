import type { Quiz } from '@/lib/learning';
/** A quick check that marks itself in the browser. Used on the plain-file site, for free courses only. */
export const StillQuiz = ({ quiz }: { quiz: Quiz }) => (
  <form data-quiz className="grid gap-10">
    <p data-score role="status" tabIndex={-1} className="text-xl empty:hidden" />
    {quiz.map((q, i) => (
      <fieldset key={q.q} data-answer={q.answer}>
        <legend className="text-lg">{q.q}</legend>
        <div className="mt-3 grid gap-1">
          {q.options.map((o, j) => (
            <label key={o} className="check min-h-11 items-center !gap-3">
              <input type="radio" name={`q${i}`} value={j} className="!mt-0" />
              <span>{o}</span>
            </label>
          ))}
        </div>
        <p data-why hidden className="note mt-3">
          <b /> {q.why}
        </p>
      </fieldset>
    ))}
    <button className="btn btn-ghost justify-self-start">Check my answers</button>
  </form>
);
