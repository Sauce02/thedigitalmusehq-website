'use client';
import { joinCommunity, removePost, reportPost, writePost } from '@/app/actions/community';
import { ActionForm, Field, Submit } from './form';
const I = ['discussions', 'learning groups', 'workshops', 'challenges', 'events', 'mentorship'];
export const JoinForm = ({
  name,
  bio = '',
  interests = [],
  label,
}: {
  name: string;
  bio?: string;
  interests?: string[];
  label: string;
}) => (
  <ActionForm action={joinCommunity} className="grid max-w-xl gap-6">
    {(s) => (
      <>
        <Field label="Name others will see" name="displayName" defaultValue={name} state={s} maxLength={60} />
        <Field
          label="What are you working on?"
          hint="Optional"
          name="bio"
          textarea
          rows={3}
          defaultValue={bio}
          state={s}
          maxLength={600}
        />
        <fieldset>
          <legend>What would you join in with?</legend>
          <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {I.map((x) => (
              <label key={x} className="check min-h-11 items-center">
                <input
                  type="checkbox"
                  name="interests"
                  value={x}
                  defaultChecked={interests.includes(x)}
                  className="!mt-0"
                />
                <span className="first-letter:uppercase">{x}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Submit className="btn justify-self-start" busy="Saving…">
          {label}
        </Submit>
      </>
    )}
  </ActionForm>
);
export const PostForm = ({ group, parent }: { group: string; parent?: string }) => (
  <ActionForm action={writePost} className="grid max-w-2xl gap-5">
    {(s) => (
      <>
        <input type="hidden" name="group" value={group} />
        {parent && <input type="hidden" name="parent" value={parent} />}
        {!parent && <Field label="Title" name="title" state={s} maxLength={160} />}
        <Field
          label={parent ? 'Your reply' : 'What do you want to ask or share?'}
          name="body"
          textarea
          rows={parent ? 4 : 6}
          state={s}
          maxLength={8000}
        />
        <Submit className="btn justify-self-start" busy="Posting…">
          {parent ? 'Reply' : 'Start the discussion'}
        </Submit>
      </>
    )}
  </ActionForm>
);
export const Remove = ({ id }: { id: string }) => (
  <form action={removePost}>
    <input type="hidden" name="id" value={id} />
    <Submit
      className="min-h-11 text-muted underline"
      busy="Removing…"
      confirm="Remove this post and its replies?"
    >
      Remove
    </Submit>
  </form>
);

export const Report = ({ id }: { id: string }) => (
  <details className="mt-2">
    <summary className="inline-flex min-h-11 cursor-pointer items-center text-muted underline">
      Report this post
    </summary>
    <ActionForm action={reportPost} hideOnOk className="mt-2 grid max-w-md gap-4">
      {(s) => (
        <>
          <input type="hidden" name="id" value={id} />
          <Field
            label="What is wrong with it?"
            hint="Optional. Only our team sees this."
            name="reason"
            state={s}
            maxLength={500}
          />
          <Submit className="btn btn-ghost justify-self-start" busy="Sending…">
            Send report
          </Submit>
        </>
      )}
    </ActionForm>
  </details>
);
