import { HexTile, ResourceStrip } from "@/components/catan";

/** A page with one thing to say: not found, an error, an expired link. */
export function MessagePanel({
  title,
  emoji,
  action,
  children,
}: {
  title: string;
  emoji?: string;
  action: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md">
      <section className="panel flex flex-col items-center gap-4 p-5 text-center sm:p-8">
        {emoji ? <HexTile emoji={emoji} fill="#6f7782" size={72} /> : <ResourceStrip size={34} />}
        <h1 className="panel-title text-3xl">{title}</h1>
        <div className="text-ink-soft">{children}</div>
        {action}
      </section>
    </div>
  );
}
