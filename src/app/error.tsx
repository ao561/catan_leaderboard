"use client";

import { MessagePanel } from "@/components/message-panel";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <MessagePanel
      title="Something went wrong"
      action={
        <button onClick={reset} className="btn">
          Try again
        </button>
      }
    >
      This page couldn&apos;t be loaded.
    </MessagePanel>
  );
}
