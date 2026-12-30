import { markdown } from '@/lib/markdown';
export const Prose = ({ md, className = '' }: { md: string; className?: string }) => (
  <div className={`prose ${className}`} dangerouslySetInnerHTML={{ __html: markdown(md).html }} />
);
