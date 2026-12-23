import Link from "next/link";
import { EXPANSIONS, type Expansion } from "@/lib/types";

export function ExpansionFilter({
  basePath,
  active,
  extraParams = {},
}: {
  basePath: string;
  active: Expansion | null;
  extraParams?: Record<string, string | undefined>;
}) {
  const href = (expansion?: string) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(extraParams)) if (v) params.set(k, v);
    if (expansion) params.set("expansion", expansion);
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const chip = (selected: boolean) => `chip ${selected ? "chip-on" : ""}`;

  return (
    <div className="flex flex-wrap gap-2">
      <Link href={href()} className={chip(!active)} scroll={false}>
        All games
      </Link>
      {(Object.keys(EXPANSIONS) as Expansion[]).map((key) => (
        <Link key={key} href={href(key)} className={chip(active === key)} scroll={false}>
          {EXPANSIONS[key]}
        </Link>
      ))}
    </div>
  );
}
