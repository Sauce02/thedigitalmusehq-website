import 'server-only';
const v = (k: string) => process.env[k]?.trim() || undefined;
export const env = {
  get siteUrl() {
    return (v('SITE_URL') ?? 'https://thedigitalmusehq.com').replace(/\/$/, '');
  },
  get databaseUrl() {
    return v('DATABASE_URL');
  },
  get appSecret() {
    const s = v('APP_SECRET');
    if (!s || s.length < 32) throw new Error('APP_SECRET must be set to at least 32 characters');
    return s;
  },
  get paystackKey() {
    return v('PAYSTACK_SECRET_KEY');
  },
  get paystackWebhookSecret() {
    return v('PAYSTACK_WEBHOOK_SECRET');
  },
  get paystackUrl() {
    return v('PAYSTACK_BASE_URL') ?? 'https://api.paystack.co';
  },
  get flutterwaveKey() {
    return v('FLUTTERWAVE_SECRET_KEY');
  },
  get flutterwaveHash() {
    return v('FLUTTERWAVE_WEBHOOK_HASH');
  },
  get flutterwaveUrl() {
    return v('FLUTTERWAVE_BASE_URL') ?? 'https://api.flutterwave.com/v3';
  },
  get resendKey() {
    return v('RESEND_API_KEY');
  },
  get resendUrl() {
    return v('RESEND_BASE_URL') ?? 'https://api.resend.com';
  },
  get emailFrom() {
    return v('EMAIL_FROM') ?? 'The Digital Muse <hello@thedigitalmusehq.com>';
  },
  /** Have I Been Pwned's list of leaked passwords. Only five characters of a hash are sent. */
  get leakedUrl() {
    return v('LEAKED_PASSWORDS_URL') ?? 'https://api.pwnedpasswords.com';
  },
  get aiKey() {
    return v('AI_API_KEY');
  },
  get aiUrl() {
    return v('MUSE_AI_BASE_URL');
  },
  get jobsSecret() {
    return v('JOBS_SECRET');
  },
};
