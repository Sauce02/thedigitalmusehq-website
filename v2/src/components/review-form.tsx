'use client';
import { writeReview } from '@/app/actions/account';
import { ActionForm, Field, Submit } from './form';
export const ReviewForm = ({
  product,
  review,
  name,
}: {
  product: string;
  review: { rating: number; title: string; body: string; displayName: string; status: string } | null;
  name: string;
}) => (
  <ActionForm action={writeReview} className="mt-4 grid max-w-xl gap-5">
    {(s) => (
      <>
        {review && (
          <p className="text-muted">
            {review.status === 'approved'
              ? 'Your review is public. If you change it, we check it again first.'
              : review.status === 'pending'
                ? 'We are checking your review.'
                : 'Your review was not published. You can edit it and send it again.'}
          </p>
        )}
        <input type="hidden" name="product" value={product} />
        <Field
          label="Rating"
          name="rating"
          defaultValue={String(review?.rating ?? '')}
          state={s}
          options={[
            { value: '', label: 'Choose' },
            ...['5: Excellent', '4: Good', '3: Fine', '2: Poor', '1: Bad'].map((l) => ({
              value: l[0],
              label: l,
            })),
          ]}
        />
        <Field
          label="Headline"
          hint="Optional"
          name="title"
          defaultValue={review?.title}
          state={s}
          maxLength={120}
        />
        <Field
          label="Your review"
          hint="What did you use it for, and did it help?"
          name="body"
          textarea
          rows={5}
          defaultValue={review?.body}
          state={s}
          maxLength={3000}
        />
        <Field
          label="Name to show"
          name="displayName"
          defaultValue={review?.displayName ?? name}
          state={s}
          maxLength={60}
        />
        <Submit className="btn btn-ghost justify-self-start" busy="Sending…">
          Send review
        </Submit>
      </>
    )}
  </ActionForm>
);
