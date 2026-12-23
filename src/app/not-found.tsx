import Link from "next/link";
import { MessagePanel } from "@/components/message-panel";

export default function NotFound() {
  return (
    <MessagePanel
      title="The robber took this page"
      emoji="🥷"
      action={
        <Link href="/" className="btn">
          Back to the leaderboard
        </Link>
      }
    >
      Whatever you were looking for has been moved to the desert.
    </MessagePanel>
  );
}
