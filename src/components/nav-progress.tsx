"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** A bar along the top of the screen from the moment a link or filter is tapped until the new page shows. */
export function NavProgress() {
  const here = `${usePathname()}?${useSearchParams()}`;
  // The address we were on when a link was tapped. Loading ends once the address changes.
  const [leaving, setLeaving] = useState<string | null>(null);
  const loading = leaving === here;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a");
      if (!link?.href || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const to = new URL(link.href);
      if (to.origin !== location.origin) return;
      if (to.pathname === location.pathname && to.search === location.search) return;
      setLeaving(`${location.pathname}?${new URLSearchParams(location.search)}`);
    };
    // Capture, so this runs before the link's own handler.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Never leave the bar running if a tap ends up back on the same page.
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLeaving(null), 15_000);
    return () => clearTimeout(timer);
  }, [loading]);

  if (!loading) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 h-1 bg-wheat/30 pt-[env(safe-area-inset-top)]">
      <div className="nav-progress h-1 origin-left bg-wheat" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
