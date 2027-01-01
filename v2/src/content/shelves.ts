/** What each shelf says to people who arrive from a search: its title and description in results, and a short guide under the
    products. Each shelf owns its own search phrase, so the pages of this site do not compete with one another.
    The keyword map is kept with the project files (01_WEBSITE_DEVELOPMENT/seo). */
export type Shelf = { title: string; description: string; heading: string; guide: string };
export const SHELVES: Record<string, Shelf> = {
  'career-remote-work': {
    title: 'Resume (CV) Templates and Job Search Tools',
    description:
      'CV and resume templates, job application trackers and interview kits for office, remote and freelance work. Look inside each one before you buy.',
    heading: 'How to choose',
    guide: `**If you are applying for customer service jobs,** the [Customer Service Advocate Job Kit](/products/customer-service-advocate-job-kit/) covers that one role in depth, with CV templates, role-plays and tests.

**If you are still deciding between a job, freelancing and something of your own,** read the [Remote Work Playbook](/products/remote-work-playbook-2027-complete/), which compares five routes and includes four CV templates.

**If you want a CV template for your profession,** the [Professional CV Kit](/products/professional-cv-kit/) has a one-page Word template and a finished example for each of 12 professions, in A4 and US Letter.

**If you already have a CV and hear nothing back,** the problem is usually the match or the follow-up. Read [what recruiters say about CV software](/journal/does-an-ats-reject-your-cv/) first. The [Job Search System](/products/job-search-system/) works from one advert at a time and shows which version of your CV brings interviews.

Not ready to pay for anything? The [Application Tracker](/products/application-tracker-lite/) and the [Career-Readiness Self-Check](/products/career-readiness-self-check/) are free and need no email address.`,
  },
  'ai-productivity': {
    title: 'AI Prompts and Skills for Everyday Office Work',
    description:
      'AI prompts, skills and work kits for inboxes, quotes, reports and client work, with example results and the checks to make before you press send.',
    heading: 'Prompts or skills?',
    guide: `**A prompt** is something you paste into a chat when you need it. It works in any assistant, and it suits a job you do now and then. The [AI Work Kit for Virtual Assistants](/products/ai-work-kit-virtual-assistants/) teaches twelve client jobs this way, with example results.

**A skill** is a small file your assistant keeps, so it follows the same steps every time without being told. It suits a job you repeat each week. The [AI Work Skills Pack](/products/ai-work-skills-pack/) has ten of them, with the same ten jobs written as plain prompts for assistants that do not take skills.

Our guide to [Claude skills and prompts](/journal/claude-skills-or-prompts/) explains the difference with an example. Whichever you choose, read the result before it leaves your computer. AI tools still get names, dates and sums wrong.`,
  },
  'business-entrepreneurship': {
    title: 'Freelance and Small Business Templates',
    description:
      'Contracts, proposals, invoices, profit trackers and budgets for freelancers and one-person businesses. Word and Excel files, each with a filled example.',
    heading: 'Which file answers which question',
    guide: `Start with the method, which costs nothing. Read [how to budget on an irregular income](/journal/how-to-budget-on-an-irregular-income/), [what a freelance client really pays you](/journal/what-a-freelance-client-really-pays-per-hour/) and [late payment emails](/journal/late-payment-emails-for-freelancers/). The files below do the sums and the wording for you.

**“What do I send this client?”** The [Freelance Client Kit](/products/freelance-client-kit/) has the proposal, agreement, welcome pack, invoice and late-payment messages in the order you need them.

**“Did I make money this month?”** The [Freelance Profit Tracker](/products/freelance-profit-tracker/) takes off fees, costs and tax savings, and compares clients by what they pay you for each hour.

**“What can I safely pay myself?”** The [Uneven Income Budget](/products/uneven-income-budget/) turns irregular income into one steady monthly amount and tests it against your worst months.

The three do different jobs and share no data, so you can start with the one you need now.`,
  },
  'templates-digital-tools': {
    title: 'Excel Templates and Trackers',
    description:
      'Spreadsheets, trackers and checklists for Excel and Google Sheets, with the formulas built in. Start with a free job application tracker.',
    heading: 'Before you download a spreadsheet',
    guide: `Our spreadsheets use ordinary formulas and no macros, so your computer should not show a security warning when you open one. Each product page lists what the file holds and what it does not do.

Most of our other kits include a spreadsheet as well. If you are looking for a particular job, try the [business shelf](/shop/business-entrepreneurship/) for profit and budget files, or the [career shelf](/shop/career-remote-work/) for job-search trackers.`,
  },
  'learning-professional-development': {
    title: 'Career Self-Assessments and Learning Plans',
    description:
      'Self-checks, workbooks and learning plans that show where you stand and what to work on first. Start with the free career self-check.',
    heading: 'Where to start',
    guide: `Start with the free [Career-Readiness Self-Check](/products/career-readiness-self-check/). You score twenty statements and it points to your weakest area. Then take the free course, [Remote work: start with the facts](/learn/remote-work-start-with-the-facts/), which has six short lessons and a quick check at the end of each.`,
  },
};
