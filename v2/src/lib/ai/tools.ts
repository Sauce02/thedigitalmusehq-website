/** The eight AI tools: what each one asks for, and the instructions it works under. Safe to import anywhere; the instructions are only sent from the server. */
import { AI } from '../site';
export type AiField = {
  name: string;
  label: string;
  hint?: string;
  long?: boolean;
  options?: string[];
  required?: boolean;
};
export type AiTool = {
  slug: string;
  name: string;
  does: string;
  fields: AiField[];
  go: string;
  follow: string;
};
export const TOOLS: AiTool[] = [
  {
    slug: 'chat',
    name: AI.chat,
    does: 'Think a problem through in conversation.',
    go: 'Send',
    follow: 'Reply',
    fields: [{ name: 'message', label: 'What is on your mind?', long: true, required: true }],
  },
  {
    slug: 'prompt-architect',
    name: 'Prompt Architect',
    does: 'Turn a rough idea into a prompt you can reuse.',
    go: 'Write the prompt',
    follow: 'Ask for a change',
    fields: [
      { name: 'task', label: 'What should the AI do?', long: true, required: true },
      {
        name: 'context',
        label: 'What does it need to know?',
        hint: 'Audience, source material, examples',
        long: true,
      },
      { name: 'output', label: 'What should come back?', hint: 'For example, a table with three columns' },
    ],
  },
  {
    slug: 'research-assistant',
    name: 'Research Assistant',
    does: 'Plan a research question and make sense of material you paste in.',
    go: 'Start',
    follow: 'Ask about this',
    fields: [
      { name: 'question', label: 'Your question', required: true },
      {
        name: 'material',
        label: 'Material to work from',
        hint: 'Paste notes, an article or data. Without it you get a research plan, not facts.',
        long: true,
      },
    ],
  },
  {
    slug: 'career-companion',
    name: 'Career Companion',
    does: 'Work on a CV, an application or an interview.',
    go: 'Get feedback',
    follow: 'Continue',
    fields: [
      {
        name: 'need',
        label: 'What are you working on?',
        options: ['Improve my CV', 'Match my CV to a job', 'Practise an interview', 'Plan a career change'],
        required: true,
      },
      {
        name: 'background',
        label: 'Your experience or CV text',
        hint: 'Leave out your address, phone number and ID numbers',
        long: true,
        required: true,
      },
      { name: 'role', label: 'The role or job advert', long: true },
    ],
  },
  {
    slug: 'business-builder',
    name: 'Business Builder',
    does: 'Test an idea, price an offer or plan the first month.',
    go: 'Work on it',
    follow: 'Continue',
    fields: [
      { name: 'idea', label: 'The business or offer', long: true, required: true },
      { name: 'customer', label: 'Who buys it?' },
      {
        name: 'stage',
        label: 'Where are you now?',
        options: ['Only an idea', 'Getting ready to sell', 'Already selling'],
      },
      { name: 'place', label: 'Country and currency' },
    ],
  },
  {
    slug: 'workflow-designer',
    name: 'Workflow Designer',
    does: 'Map a repeated job and decide what to automate.',
    go: 'Map the workflow',
    follow: 'Adjust it',
    fields: [
      { name: 'process', label: 'Describe the job from start to finish', long: true, required: true },
      { name: 'tools', label: 'Tools you already use' },
      { name: 'trouble', label: 'Where does it slow down or go wrong?' },
    ],
  },
  {
    slug: 'content-studio',
    name: 'Content Studio',
    does: 'Draft a post, email or article from your own material.',
    go: 'Write a draft',
    follow: 'Revise it',
    fields: [
      {
        name: 'format',
        label: 'Format',
        options: ['Social post', 'Email', 'Article outline', 'Article', 'Video script'],
        required: true,
      },
      {
        name: 'material',
        label: 'What do you want to say?',
        hint: 'Facts, stories and opinions that are yours',
        long: true,
        required: true,
      },
      { name: 'audience', label: 'Who is it for?' },
      {
        name: 'voice',
        label: 'How should it sound?',
        hint: 'Paste a short sample of your writing if you have one',
        long: true,
      },
    ],
  },
  {
    slug: 'learning-companion',
    name: 'Learning Companion',
    does: 'Learn a topic with explanations, questions and practice.',
    go: 'Start learning',
    follow: 'Answer or ask',
    fields: [
      { name: 'topic', label: 'What do you want to learn?', required: true },
      {
        name: 'level',
        label: 'How much do you know?',
        options: ['Nothing yet', 'Some basics', 'Quite a lot'],
      },
      { name: 'goal', label: 'What do you want to be able to do?' },
    ],
  },
];
export const toolBySlug = (s: string) => TOOLS.find((t) => t.slug === s);
