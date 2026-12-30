import { Mark } from './mark';
export const AuthPage = ({
  title,
  children,
  foot,
}: {
  title: string;
  children: React.ReactNode;
  foot?: React.ReactNode;
}) => (
  <div className="grid min-h-[72vh] lg:grid-cols-2">
    <div className="wrap flex flex-col justify-center py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="!text-title">{title}</h1>
        <div className="mt-9">{children}</div>
        {foot && <p className="mt-8 border-t pt-6">{foot}</p>}
      </div>
    </div>
    <div className="stage-0 hidden place-items-center lg:grid" aria-hidden="true">
      <Mark size={300} />
    </div>
  </div>
);
