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
    title: 'AI Prompts, Skills and Productivity Tools for Work',
    description:
      'AI prompts, Claude skills, n8n workflows, an AI policy template and simple planners for everyday work. See example results before you choose.',
    heading: 'Prompts or skills?',
    guide: `**A prompt** is something you paste into a chat when you need it. It works in any assistant, and it suits a job you do now and then. The [AI Work Kit for Virtual Assistants](/products/ai-work-kit-virtual-assistants/) teaches twelve client jobs this way, with example results.

**A skill** is a small file your assistant keeps, so it follows the same steps every time without being told. It suits a job you repeat each week. The [AI Work Skills Pack](/products/ai-work-skills-pack/) has ten of them, with the same ten jobs written as plain prompts for assistants that do not take skills.

Our guide to [Claude skills and prompts](/journal/claude-skills-or-prompts/) explains the difference with an example. Whichever you choose, read the result before it leaves your computer. AI tools still get names, dates and sums wrong.

**Work that should run without you** is a job for the [Automation Blueprints](/products/automation-blueprints/), nine n8n workflows for a small service business. You need your own n8n account or server.

**Using AI with other people's information?** [Stand-In](/products/stand-in/) finds and hides many names and numbers before you paste. No tool finds every one, so read the text before you send it. The [AI Ground Rules Kit](/products/ai-ground-rules-kit/) helps a small team agree what is allowed.

**Planning your own day** needs no AI at all. The [Offline Life Planner](/products/offline-life-planner/) is one file for your computer. The [Low-Clutter Planner](/products/low-clutter-planner/) is twelve calm pages to print or fill in.`,
  },
  'business-entrepreneurship': {
    title: 'Freelance and Small Business Templates',
    description:
      'Proposals, contracts, invoices, profit trackers, budgets and client reports for freelancers, hosts and one-person businesses, in Word and Excel.',
    heading: 'Which file answers which question',
    guide: `Start with the method, which costs nothing. Read [how to budget on an irregular income](/journal/how-to-budget-on-an-irregular-income/), [what a freelance client really pays you](/journal/what-a-freelance-client-really-pays-per-hour/) and [late payment emails](/journal/late-payment-emails-for-freelancers/). The files below do the sums and the wording for you.

**“What do I send this client?”** The [Freelance Client Kit](/products/freelance-client-kit/) has the proposal, agreement, welcome pack, invoice and late-payment messages in the order you need them.

**“Did I make money this month?”** The [Freelance Profit Tracker](/products/freelance-profit-tracker/) takes off fees, costs and tax savings, and compares clients by what they pay you for each hour.

**“What can I safely pay myself?”** The [Uneven Income Budget](/products/uneven-income-budget/) turns irregular income into one steady monthly amount and tests it against your worst months.

**“Is my price too low?”** [Raise Your Prices](/products/raise-your-prices/) works out what your work has to cost, and has twelve letters for telling clients.

**“Can one file run the whole business?”** The [One-Person Business HQ](/products/one-person-business-hq/) joins clients, tasks, invoices and profit. It includes what the Client Kit and the Profit Tracker do, so you do not need all three.

**“What do I show the client each month?”** The [Monthly Report Dashboards](/products/monthly-report-dashboards/) turn a list of tickets or a work log into a one-page report.

**Renting out a home?** The [Host Operations Kit](/products/host-operations-kit/) has guest messages, a cleaning checklist and a sheet for bookings and profit.

**Running a cleaning business?** There is a [three-year forecast](/products/cleaning-business-forecast/), a [set of social media posts](/products/cleaning-business-social-media-pack/) and a [website template](/products/cleaning-business-website-template/).

**Working alone and want company?** The [Muse Workroom](/products/muse-membership/) is a monthly membership with one new tool and one small group call.`,
  },
  'templates-digital-tools': {
    title: 'Editable Templates, Planners and Trackers',
    description:
      'Editable templates for planning a wedding or a year, building a brand, client agreements and small-firm security, and a free job tracker for Excel.',
    heading: 'Find the one for your job',
    guide: `**Applying for jobs?** The [Application Tracker](/products/application-tracker-lite/) is free and needs no email address.

**Planning an event or a year?** The [Multi-Day Wedding Planner](/products/multi-day-wedding-planner/) is a spreadsheet for weddings with several events and more than one family paying. The [Digital Planner 2027](/products/digital-planner-2027/) is a PDF for handwriting on a tablet.

**Starting to look like a business?** The [Small Business Brand Kit](/products/small-business-brand-kit/) makes a logo, colours, posts and a guide from your name. The [Cleaning Business Website Template](/products/cleaning-business-website-template/) is for one trade and has the words already written.

**Need paperwork for a small firm?** The [Cyber Essentials toolkit](/products/compliance-document-toolkit/) helps you prepare. It is not a certificate. The [client agreements](/products/client-agreements-england-wales/) are for England and Wales only, and no solicitor has written or reviewed them.

**Making digital art?** The [Print Room set](/products/print-room-brush-set/) has 40 brushes and 24 seamless textures.

**Working as a licensed clinician?** [Between Sessions](/products/therapy-worksheets/) is a set of 22 CBT worksheets. It is not for self-help.

For contracts, invoices and profit sheets for freelancers, see the [business shelf](/shop/business-entrepreneurship/).`,
  },
  'learning-professional-development': {
    title: 'Practice Questions, Courses and Self-Checks',
    description:
      'Excel practice exercises, AB-730 practice questions, an n8n course for beginners, a Grade 4 fractions unit and a free career readiness checklist.',
    heading: 'Where to start',
    guide: `**Free, and a good first step:** the [Career-Readiness Self-Check](/products/career-readiness-self-check/). You score twenty statements and it points to your weakest area. Then take the free course, [Remote work: start with the facts](/learn/remote-work-start-with-the-facts/), which has six short lessons and a quick check at the end of each.

**Getting better at Excel?** [Excel Through Job Tasks](/products/excel-job-task-training/) gives you twelve messy files from an office and shows which cell is not right yet.

**Studying for Microsoft's AI Business Professional exam?** The [AB-730 Practice Questions](/products/ab-730-practice-questions/) explain every answer. They are our own questions, not real exam questions.

**Want to build automations?** [Automate Five Jobs](/products/automate-five-jobs/) teaches n8n from the beginning. If you only want finished workflows, the [Automation Blueprints](/products/automation-blueprints/) cost less.

**Teaching Grade 4?** [Fractions That Match](/products/classroom-topic-pack/) is two weeks of equivalent fractions, with lesson plans, student pages and games.`,
  },
};
