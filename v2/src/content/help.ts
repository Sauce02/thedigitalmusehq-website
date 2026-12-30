export type QA = { q: string; a: string };
export const HELP: { id: string; title: string; items: QA[] }[] = [
  {
    id: 'orders',
    title: 'Orders and downloads',
    items: [
      {
        q: 'How do I get my files?',
        a: 'You buy on Selar or Nestuge, and the download link comes from there by email. Free resources open here straight away, and we email you the same links.',
      },
      {
        q: 'My download link has expired. What now?',
        a: 'For something you bought, open the email from Selar or Nestuge, or sign in there. For a free resource, our links work for 7 days. Create an account with the same email address and it is in your library with fresh downloads.',
      },
      {
        q: 'I did not get an email.',
        a: 'Check your spam folder and the spelling of your address. If it is still missing, [contact us](/contact/) with your order number.',
      },
      {
        q: 'Can I see what I bought in my library here?',
        a: 'Not automatically, because Selar and Nestuge keep their own order records. [Send us](/contact/) your order number and the email address you used, and we can add it.',
      },
      {
        q: 'Do I need an account to buy?',
        a: 'No. An account here is for saving things, free downloads, courses and the AI tools.',
      },
    ],
  },
  {
    id: 'payments',
    title: 'Payments and refunds',
    items: [
      {
        q: 'Which currencies can I pay in?',
        a: 'The store shows the currencies it accepts before you pay. The price on the product page here is a guide in your currency where we have set one, or in US dollars.',
      },
      {
        q: 'Is it safe to pay here?',
        a: 'No payment is taken on this website. You enter your card or bank details on Selar or Nestuge, and we never see them.',
      },
      {
        q: 'My payment failed but I was charged.',
        a: 'Banks sometimes hold money for a failed payment and return it. [Send us](/contact/) the date, amount and email address you used, and we will ask the store to trace it.',
      },
      {
        q: 'How do refunds work?',
        a: 'Email us within 14 days of your purchase and tell us briefly why. The full terms are in the [refund policy](/refund-policy/).',
      },
    ],
  },
  {
    id: 'files',
    title: 'Using the files',
    items: [
      {
        q: 'What do I need to open them?',
        a: 'A PDF reader for guides. Spreadsheets open in Excel, Google Sheets or LibreOffice, and documents open in Word or Google Docs. Each product page says what is inside.',
      },
      {
        q: 'Can I share a product with my team?',
        a: 'Each purchase is a licence for one person. For a team, school or organisation, [ask us](/contact/) about a group licence.',
      },
      {
        q: 'Do I get updates?',
        a: 'When a product is updated, the store you bought it from gives you the new files.',
      },
    ],
  },
  {
    id: 'account',
    title: 'Your account',
    items: [
      {
        q: 'I forgot my password.',
        a: 'Use [reset your password](/forgot-password/). The link we send works once, for one hour.',
      },
      {
        q: 'How do I delete my account?',
        a: 'Open [account settings](/account/settings/) and choose Delete my account. Order records are kept for tax and accounting.',
      },
      {
        q: 'Do the AI tools keep my conversations?',
        a: 'Conversations are saved to your account so you can return to them, and you can delete any of them. Turn on private mode and we do not save the conversation at all.',
      },
    ],
  },
];
