import { ResourceStrip } from "@/components/catan";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md">
      <div className="panel p-5 sm:p-8">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <ResourceStrip size={34} />
          <h1 className="panel-title text-3xl">{title}</h1>
          {subtitle ? <p className="text-ink-soft">{subtitle}</p> : null}
        </div>
        {children}
      </div>
    </div>
  );
}
