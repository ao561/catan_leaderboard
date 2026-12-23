"use client";

import { MessagePanel } from "@/components/message-panel";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <MessagePanel
      title="You rolled a 7"
      emoji="🎲"
      action={
        <button onClick={reset} className="btn">
          Roll again
        </button>
      }
    >
      Something went wrong: {error.message}
    </MessagePanel>
  );
}
