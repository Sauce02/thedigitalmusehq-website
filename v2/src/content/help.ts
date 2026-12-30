export type QA = { q: string; a: string };
export const HELP: { id: string; title: string; items: QA[] }[] = [
  { id: 'orders', title: 'Orders and downloads', items: [
    { q: 'How do I get my files?', a: 'After checkout on this website your files open straight away, and we email you the same links. If you bought on Selar, the download link comes from Selar by email.' },
    { q: 'My download link has expired. What now?', a: 'Links in emails work for 7 days. Create an account with the email address you used, confirm it, and your order appears in your library with fresh downloads.' },
    { q: 'I did not get an email.', a: 'Check your spam folder and the spelling of your address. If it is still missing, [contact us](/contact/) with your order number.' },
    { q: 'I bought on Selar. Can I see it in my library here?', a: 'Not automatically, because Selar keeps its own order records. Selar also gives you access from your account there.' },
    { q: 'Do I need an account to buy?', a: 'No. You can check out as a guest. An account lets you download again later, save things and keep your course progress.' }] },
  { id: 'payments', title: 'Payments and refunds', items: [
    { q: 'Which currencies can I pay in?', a: 'Each product page shows the price in the currencies it is sold in. If yours is not listed, you see the US dollar price and your bank converts it.' },
    { q: 'Is it safe to pay here?', a: 'You enter your card or bank details on the payment provider’s own page. We never see or store them, and we confirm every payment with the provider before we release a file.' },
    { q: 'My payment failed but I was charged.', a: 'Banks sometimes hold money for a failed payment and return it. [Send us](/contact/) your order number and we will trace it with the payment provider.' },
    { q: 'How do refunds work?', a: 'Email us within 14 days of your purchase and tell us briefly why. The full terms are in the [refund policy](/refund-policy/).' }] },
  { id: 'files', title: 'Using the files', items: [
    { q: 'What do I need to open them?', a: 'A PDF reader for guides. Spreadsheets open in Excel, Google Sheets or LibreOffice, and documents open in Word or Google Docs. Each product page says what is inside.' },
    { q: 'Can I share a product with my team?', a: 'Each purchase is a licence for one person. For a team, school or organisation, [ask us](/contact/) about a group licence.' },
    { q: 'Do I get updates?', a: 'When a product is updated, the new files replace the old ones in your library and you see a note there.' }] },
  { id: 'account', title: 'Your account', items: [
    { q: 'I forgot my password.', a: 'Use [reset your password](/forgot-password/). The link we send works once, for one hour.' },
    { q: 'How do I delete my account?', a: 'Open [account settings](/account/settings/) and choose Delete my account. Order records are kept for tax and accounting.' },
    { q: 'Do the AI tools keep my conversations?', a: 'Conversations are saved to your account so you can return to them, and you can delete any of them. Turn on private mode and we do not save the conversation at all.' }] },
];
