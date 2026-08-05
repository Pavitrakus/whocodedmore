import { redirect } from "next/navigation";

export default async function MessagesRedirect({
  searchParams,
}: {
  searchParams: Promise<{ with?: string }>;
}) {
  const { with: withHandle } = await searchParams;
  const q = new URLSearchParams({ tab: "messages" });
  if (withHandle) q.set("with", withHandle);
  redirect(`/app/friends?${q.toString()}`);
}
