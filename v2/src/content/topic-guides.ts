/** A short "where to start" under the articles of each Journal topic. It only points to articles that exist: the static
    build stops on a link that leads nowhere. Add a line when a topic gets a new article. */
export const TOPIC_GUIDES: Record<string, { title: string; guide: string }> = {
  ai: {
    title: 'AI at Work: Practical Guides',
    guide: `**If your team already uses AI without any rules,** begin with [an AI policy for a small team](/journal/ai-policy-for-a-small-team/). It shows what two pages should say, and above all what nobody may paste into a tool.

**If you type the same instructions every week,** read [skills or prompts](/journal/claude-skills-or-prompts/). You will find out when a saved skill is worth an hour of work, and how to test one before you trust it.

**If you want a job to run without you,** use the test in [what to automate first](/journal/what-should-a-small-business-automate-first/). It includes a sum that tells you when an automation will never pay for itself.

One rule is in all three articles: a person reads the result before it leaves the company. AI tools still get names, dates and sums wrong, and they sound just as sure when they do.`,
  },
  productivity: {
    title: 'Planning and Productivity Guides',
    guide: `**If you keep giving up on planners,** begin with [paper, PDF, app or Notion](/journal/paper-pdf-app-or-notion-planner/). It starts from what went wrong last time, and has a test with a sheet of paper that costs nothing.

**If you are planning a large event,** the [guest list for a wedding with several days](/journal/guest-list-for-a-multi-day-wedding/) shows how one list can hold every event, each caterer's numbers and what each family pays. It also works for a reunion or a small conference.

**If routine office work fills your week,** look at the topic [AI](/journal/topic/ai/) as well. Some of that work can be handed over, and [this test](/journal/what-should-a-small-business-automate-first/) helps you choose.

We write about small systems: one list, one place, one look a day. If a method needs more care than the work itself, it isn't worth keeping.`,
  },
  careers: {
    title: 'CV, Interview and Job Search Guides',
    guide: `**If you send applications and hear nothing,** read [does an ATS reject your CV?](/journal/does-an-ats-reject-your-cv/) first. It explains what the software does, what recruiters say about it, and where your time is better spent.

**If you have an interview,** prepare four true stories with our [customer service interview questions](/journal/customer-service-interview-questions/). The questions are about one job, and the method fits most of them.

**If an offer came too easily,** compare it with the [ten signs of a job scam](/journal/ten-red-flags-of-a-remote-job-scam/) before you send any document.

**Looking for work you can do from home?** The topic [Remote work](/journal/topic/remote-work/) has the numbers for 2027 and six ways to earn.

Two free files go with these articles: the [Application Tracker](/products/application-tracker-lite/) and the [Career-Readiness Self-Check](/products/career-readiness-self-check/). Neither asks for your email address.`,
  },
  'remote-work': {
    title: 'Remote Work and Freelancing Guides',
    guide: `**If you are still choosing,** start with [six ways to earn remotely](/journal/six-ways-to-earn-remotely/) and then look at [the numbers for 2027](/journal/remote-work-in-2027-what-the-numbers-say/).

**If you have a request on the table,** go through [six questions before you take the job](/journal/should-i-take-this-freelance-job/). To know your lowest price, work out [what a client really pays per hour](/journal/what-a-freelance-client-really-pays-per-hour/).

**If a new client said yes,** use the [onboarding checklist](/journal/freelance-client-onboarding-checklist/). Later, send [a monthly report on one page](/journal/monthly-report-on-one-page/).

**If somebody hasn't paid,** copy the [four late-payment emails](/journal/late-payment-emails-for-freelancers/).`,
  },
  business: {
    title: 'Small Business Guides: Prices, Money and Rules',
    guide: `**Money.** [How to price a cleaning job](/journal/how-to-price-a-house-cleaning-job/) works for most services that go to the customer. If your income changes every month, read [how to budget on an irregular income](/journal/how-to-budget-on-an-irregular-income/).

**Running things.** Hosts can take the order of work from the [Airbnb turnover checklist](/journal/airbnb-turnover-checklist/).

**Customers who ask for proof.** [Cyber Essentials for a small firm](/journal/cyber-essentials-for-a-small-firm/) explains what the UK scheme wants, what fails at once and what it costs.

**How you look.** A [one-page brand guide](/journal/one-page-brand-guide/) keeps your colours and your tone the same everywhere. If you make your own pictures, see [how to give a drawing a printed look](/journal/make-a-digital-drawing-look-printed/).`,
  },
  'digital-skills': {
    title: 'Learning and Teaching Guides',
    guide: `**If you use Microsoft 365 at work,** the exam AB-730 tests how well you use Copilot. Our [guide to the exam](/journal/how-to-prepare-for-exam-ab-730/) says what it covers, who doesn't need it, and how to prepare in fourteen days.

**If you teach Grade 4,** see [how to teach equivalent fractions](/journal/how-to-teach-equivalent-fractions/). It begins with paper strips and ends with the rule, and lists four mistakes to listen for.

**If you want to learn for a job,** first find out what the job tests. The [customer service interview article](/journal/customer-service-interview-questions/) shows how to practise without experience, and our [free course](/learn/remote-work-start-with-the-facts/) helps you decide if remote work suits you.

Before you pay for any course or exam, write down one task you want to do better afterwards. If you can't name it, wait.`,
  },
};
