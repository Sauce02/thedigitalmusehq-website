# Server endpoints

Forms use server actions in `src/app/actions`. These are the only addresses other systems or scripts call.

| Address | Method | Who | What |
| --- | --- | --- | --- |
| `/api/webhooks/paystack/`, `/api/webhooks/flutterwave/` | POST | Provider, signed | Prompts a server check of the payment. 401 bad signature, 503 not confirmed yet (provider retries), 200 handled |
| `/api/download/?e&f&x&s` | GET | Signed link or the signed-in owner | Streams one file. 404 not yours, 410 expired, 429 over 30 a day, 503 file missing |
| `/api/ai/` | POST | Signed-in customer, same site | Streams one JSON object per line: `t` text, `done`, `error`. 401, 403, 429, 503 closed |
| `/api/my-data/` | GET | Signed-in customer | JSON copy of their data, 5 an hour |
| `/api/view/` | POST | Anyone | Counts a page view without identifying the visitor |
| `/api/jobs/run/` | POST | Timer, `Authorization: Bearer JOBS_SECRET` | Finishes payments, resends email, cleans up. 404 without the secret |
