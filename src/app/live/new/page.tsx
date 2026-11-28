import { redirect } from "next/navigation";

// "Start a game" now lives on the unified New game page.
export default function StartGameRedirect() {
  redirect("/games/new");
}
