import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureProfile } from "@/lib/profile";
import { followUser, unfollowUser } from "@/app/app/actions";
import { formatLines } from "@/lib/types";
import { ChatThread } from "@/components/ChatThread";
import { InstantLink } from "@/components/InstantLink";

export const dynamic = "force-dynamic";
export const metadata = { title: "Friends" };

export default async function FriendsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; with?: string }>;
}) {
  const { tab: rawTab, with: withHandle } = await searchParams;
  const tab =
    rawTab === "messages" || withHandle ? "messages" : "people";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const me = await ensureProfile(user);
  const admin = createAdminClient();

  const { data: followingRows } = await admin
    .from("follows")
    .select("following_id")
    .eq("follower_id", user.id);

  const followingIds = (followingRows || []).map((r) => r.following_id);

  const [{ data: followingProfiles }, { data: suggestions }, inboxRes] =
    await Promise.all([
      followingIds.length
        ? admin
            .from("profiles")
            .select(
              "id, handle, avatar_url, display_name, total_lines, streak_current"
            )
            .in("id", followingIds)
        : Promise.resolve({ data: [] as never[] }),
      admin
        .from("profiles")
        .select(
          "id, handle, avatar_url, display_name, total_lines, streak_current"
        )
        .eq("is_public", true)
        .neq("id", user.id)
        .gt("total_lines", 0)
        .order("total_lines", { ascending: false })
        .limit(24),
      admin
        .from("messages")
        .select("id, from_id, to_id, body, created_at")
        .or(`from_id.eq.${user.id},to_id.eq.${user.id}`)
        .order("created_at", { ascending: false })
        .limit(80),
    ]);

  const inbox = inboxRes.data;
  const followingSet = new Set(followingIds);
  const suggest = (suggestions || []).filter((p) => !followingSet.has(p.id));

  let peer: {
    id: string;
    handle: string;
    avatar_url: string | null;
  } | null = null;

  if (withHandle) {
    const { data } = await admin
      .from("profiles")
      .select("id, handle, avatar_url")
      .eq("handle", withHandle.toLowerCase())
      .maybeSingle();
    peer = data;
  }

  const peerIds = new Set<string>();
  for (const m of inbox || []) {
    peerIds.add(m.from_id === user.id ? m.to_id : m.from_id);
  }

  const { data: peerProfiles } = peerIds.size
    ? await admin
        .from("profiles")
        .select("id, handle, avatar_url")
        .in("id", Array.from(peerIds))
    : { data: [] };

  const threads = (peerProfiles || []).map((p) => {
    const last = (inbox || []).find(
      (m) => m.from_id === p.id || m.to_id === p.id
    );
    return { ...p, last };
  });

  let threadMsgs: {
    id: string;
    from_id: string;
    body: string;
    created_at: string;
  }[] = [];
  if (peer) {
    const { data } = await admin
      .from("messages")
      .select("id, from_id, body, created_at")
      .or(
        `and(from_id.eq.${user.id},to_id.eq.${peer.id}),and(from_id.eq.${peer.id},to_id.eq.${user.id})`
      )
      .order("created_at", { ascending: true })
      .limit(100);
    threadMsgs = data || [];
  }

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-1 border-b border-[var(--line)] px-4 md:px-6">
        <InstantLink
          href="/app/friends"
          className={`relative px-4 py-3 text-[13px] transition ${
            tab === "people"
              ? "text-white"
              : "text-[var(--muted)] hover:text-white"
          }`}
        >
          People
          {tab === "people" ? (
            <span className="absolute inset-x-4 bottom-0 h-px bg-[var(--mint)]" />
          ) : null}
        </InstantLink>
        <InstantLink
          href="/app/friends?tab=messages"
          className={`relative px-4 py-3 text-[13px] transition ${
            tab === "messages"
              ? "text-white"
              : "text-[var(--muted)] hover:text-white"
          }`}
        >
          Messages
          {tab === "messages" ? (
            <span className="absolute inset-x-4 bottom-0 h-px bg-[var(--mint)]" />
          ) : null}
        </InstantLink>
      </div>

      {tab === "people" ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-8 md:px-8">
          <h1 className="text-2xl font-medium text-white">Friends</h1>
          <p className="mt-1 text-[13px] text-[var(--muted)]">
            Follow people you code with. Message them without leaving this page.
          </p>

          <section className="mt-10">
            <h2 className="text-[13px] text-white">Following</h2>
            <ul className="mt-4 space-y-2">
              {(followingProfiles || []).length === 0 ? (
                <li className="text-[13px] text-[var(--muted)]">
                  Nobody yet — pick someone below.
                </li>
              ) : (
                followingProfiles!.map((p) => (
                  <li
                    key={p.id}
                    className="flex min-w-0 items-center gap-3 overflow-hidden border border-[var(--line)] p-3"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        p.avatar_url ||
                        `https://avatars.githubusercontent.com/${p.handle}`
                      }
                      alt=""
                      className="h-9 w-9 shrink-0 border border-[var(--line)] bg-[#111] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/u/${p.handle}`}
                        className="block truncate text-[14px] text-white hover:text-[var(--mint)]"
                      >
                        @{p.handle}
                      </Link>
                      <div className="truncate font-mono text-[11px] text-[var(--muted)]">
                        {formatLines(p.total_lines)} lines ·{" "}
                        {p.streak_current || 0}d streak
                      </div>
                    </div>
                    <InstantLink
                      href={`/app/friends?tab=messages&with=${p.handle}`}
                      className="shrink-0 text-[12px] text-[var(--muted)] hover:text-white"
                    >
                      message
                    </InstantLink>
                    <form action={unfollowUser}>
                      <input type="hidden" name="following_id" value={p.id} />
                      <button
                        type="submit"
                        className="shrink-0 text-[12px] text-[var(--muted)] hover:text-white"
                      >
                        unfollow
                      </button>
                    </form>
                  </li>
                ))
              )}
            </ul>
          </section>

          <section className="mt-12 pb-10">
            <h2 className="text-[13px] text-white">Discover</h2>
            <ul className="mt-4 space-y-2">
              {suggest.slice(0, 12).map((p) => (
                <li
                  key={p.id}
                  className="flex min-w-0 items-center gap-3 overflow-hidden border border-[var(--line)] p-3"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      p.avatar_url ||
                      `https://avatars.githubusercontent.com/${p.handle}`
                    }
                    alt=""
                    className="h-9 w-9 shrink-0 border border-[var(--line)] bg-[#111] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/u/${p.handle}`}
                      className="block truncate text-[14px] text-white hover:text-[var(--mint)]"
                    >
                      @{p.handle}
                    </Link>
                    <div className="truncate font-mono text-[11px] text-[var(--muted)]">
                      {formatLines(p.total_lines)} lines
                    </div>
                  </div>
                  <form action={followUser}>
                    <input type="hidden" name="following_id" value={p.id} />
                    <button
                      type="submit"
                      className="btn-white shrink-0 !h-8 !px-3 !text-[12px]"
                    >
                      Follow
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 lg:grid-cols-[280px_1fr]">
          <aside className="min-h-0 overflow-y-auto border-b border-[var(--line)] lg:border-b-0 lg:border-r">
            <div className="px-4 py-4 md:px-5">
              <p className="text-[12px] text-[var(--muted)]">
                Conversations
              </p>
              <ul className="mt-3 space-y-1">
                {threads.length === 0 ? (
                  <li className="py-6 text-[13px] text-[var(--muted)]">
                    No chats yet. Follow someone and hit message.
                  </li>
                ) : (
                  threads.map((t) => (
                    <li key={t.id}>
                      <InstantLink
                        href={`/app/friends?tab=messages&with=${t.handle}`}
                        className={`block min-w-0 overflow-hidden border border-transparent px-2 py-2.5 text-[13px] hover:border-[var(--line)] ${
                          peer?.id === t.id
                            ? "bg-[#0a0a0a] text-white"
                            : "text-[var(--muted)]"
                        }`}
                      >
                        <span className="block truncate">@{t.handle}</span>
                        {t.last ? (
                          <span className="mt-0.5 block truncate text-[11px] text-[#555]">
                            {t.last.body}
                          </span>
                        ) : null}
                      </InstantLink>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </aside>

          <section className="flex min-h-[50vh] min-w-0 flex-col p-4 md:p-6 lg:min-h-0">
            {!peer ? (
              <div className="flex flex-1 items-center justify-center text-[13px] text-[var(--muted)]">
                Pick a conversation — or open People to start one.
              </div>
            ) : (
              <>
                <div className="mb-3 flex shrink-0 items-center gap-3 border-b border-[var(--line)] pb-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      peer.avatar_url ||
                      `https://avatars.githubusercontent.com/${peer.handle}`
                    }
                    alt=""
                    className="h-9 w-9 border border-[var(--line)] bg-[#111] object-cover"
                  />
                  <Link
                    href={`/u/${peer.handle}`}
                    className="truncate text-white hover:text-[var(--mint)]"
                  >
                    @{peer.handle}
                  </Link>
                </div>
                <ChatThread
                  peerId={peer.id}
                  peerHandle={peer.handle}
                  meId={user.id}
                  initialMessages={threadMsgs}
                />
                <p className="mt-2 shrink-0 text-[11px] text-[var(--muted)]">
                  Signed in as @{me.handle}
                </p>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
