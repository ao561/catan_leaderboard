import Link from "next/link";
import { MessagePanel } from "@/components/message-panel";

export default function NotFound() {
  return (
    <MessagePanel
      title="Page not found"
      action={
        <Link href="/" className="btn">
          Back to the leaderboard
        </Link>
      }
    >
      The link may be wrong, or the page was removed.
    </MessagePanel>
  );
}
