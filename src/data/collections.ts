// Catalogue areas. status 'live' = has products on sale; 'coming-soon' = planned, labelled as such.
export type Collection = {
  slug: string;
  name: string;
  short: string;
  description: string;
  status: 'live' | 'coming-soon';
  planned: string[];
  art: 'routes' | 'prompt' | 'ledger' | 'grid' | 'sheet';
};

export const collections: Collection[] = [
  {
    slug: 'career-remote-work',
    name: 'Career & Remote Work',
    short: 'Find remote work you can legally do from where you live, and get hired or paid for it.',
    description:
      'Guides, CV and LinkedIn templates, job-search trackers and client-finding scripts for international remote employment and freelancing.',
    status: 'live',
    planned: ['Remote Work Playbook 2027', 'career development guides', 'Remote job-search resources', 'freelance client acquisition resources', 'CV and LinkedIn templates'],
    art: 'routes',
  },
  {
    slug: 'ai-productivity',
    name: 'AI & Digital Productivity',
    short: 'Prompt libraries and workflows that take the repetitive work off your week.',
    description: 'AI prompt libraries, productivity guides, workflow resources, automation templates and learning materials.',
    status: 'coming-soon',
    planned: ['AI prompt libraries', 'AI productivity guides', 'AI workflow resources', 'automation templates', 'AI learning materials'],
    art: 'prompt',
  },
  {
    slug: 'business-entrepreneurship',
    name: 'Business & Entrepreneurship',
    short: 'Plan, price and sell a small digital business with clear numbers.',
    description: 'Digital business guides, business planning templates, digital product resources, and marketing and sales workbooks.',
    status: 'coming-soon',
    planned: ['digital business guides', 'business planning templates', 'digital product resources', 'marketing and sales workbooks'],
    art: 'ledger',
  },
  {
    slug: 'digital-skills',
    name: 'Digital Skills & Learning',
    short: 'Structured learning materials for the skills employers and clients pay for.',
    description: 'Self-paced learning materials and workbooks for in-demand digital skills.',
    status: 'coming-soon',
    planned: ['skill guides', 'practice workbooks', 'learning plans'],
    art: 'grid',
  },
  {
    slug: 'templates-workbooks',
    name: 'Professional Templates & Workbooks',
    short: 'Excel and Google Sheets trackers, Notion templates, checklists and editable documents.',
    description: 'Excel trackers, Google Sheets templates, Notion templates, workbooks, checklists and editable documents.',
    status: 'coming-soon',
    planned: ['Excel trackers', 'Google Sheets templates', 'Notion templates', 'workbooks', 'checklists', 'editable documents'],
    art: 'sheet',
  },
];
