"use client";

import { useEffect, useState } from "react";

export function ShareLink({ path, title }: { path: string; title: string }) {
  const [url, setUrl] = useState(path);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs window, unavailable during SSR
    setUrl(`${window.location.origin}${path}`);
    setCanShare(typeof navigator.share === "function");
  }, [path]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        readOnly
        aria-label="Link to this game"
        value={url}
        onFocus={(e) => e.target.select()}
        className="input basis-full font-mono text-xs sm:flex-1"
      />
      <button
        type="button"
        className="btn btn-secondary !py-2 text-sm"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? "Copied!" : "Copy link"}
      </button>
      {canShare ? (
        <button
          type="button"
          className="btn !py-2 text-sm"
          onClick={() => navigator.share({ title, text: "Join my Catan game", url }).catch(() => {})}
        >
          Share
        </button>
      ) : null}
    </div>
  );
}
