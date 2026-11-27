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

  const chip = (selected: boolean) =>
    `rounded-full border-2 px-3 py-1 text-sm font-semibold transition ${
      selected
        ? "border-wood-dark bg-wood text-parchment"
        : "border-sand bg-parchment text-wood hover:border-wood"
    }`;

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
