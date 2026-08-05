import { redirect } from "next/navigation";

/** Legacy URL → logged-in board */
export default function LeaderboardRedirect() {
  redirect("/app");
}
