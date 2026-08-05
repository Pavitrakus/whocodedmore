"use client";

import { useEffect, useRef, useState, useTransition } from "react";

export type ChatMessage = {
  id: string;
  from_id: string;
  body: string;
  created_at: string;
  pending?: boolean;
  failed?: boolean;
};

export function ChatThread({
  peerId,
  peerHandle,
  meId,
  initialMessages,
}: {
  peerId: string;
  peerHandle: string;
  meId: string;
  initialMessages: ChatMessage[];
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages, peerId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || pending) return;

    const tempId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      from_id: meId,
      body: text,
      created_at: new Date().toISOString(),
      pending: true,
    };

    setBody("");
    setMessages((prev) => [...prev, optimistic]);

    startTransition(async () => {
      try {
        const res = await fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ to_id: peerId, body: text }),
        });
        if (!res.ok) throw new Error("send failed");
        const data = (await res.json()) as { message: ChatMessage };
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...data.message } : m))
        );
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId ? { ...m, pending: false, failed: true } : m
          )
        );
      } finally {
        inputRef.current?.focus();
      }
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1 py-2">
        {messages.length === 0 ? (
          <p className="m-auto text-[13px] text-[var(--muted)]">
            Say hi to @{peerHandle}
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.from_id === meId;
            return (
              <div
                key={m.id}
                className={`max-w-[min(80%,28rem)] break-words px-3 py-2 text-[13px] ${
                  mine
                    ? "ml-auto bg-white text-black"
                    : "mr-auto border border-[var(--line)] bg-[#0a0a0a] text-white"
                } ${m.pending ? "opacity-70" : ""} ${
                  m.failed ? "ring-1 ring-red-500/60" : ""
                }`}
              >
                {m.body}
                {m.failed ? (
                  <span className="mt-1 block text-[10px] text-red-600">
                    failed to send
                  </span>
                ) : null}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="mt-3 flex gap-2 border-t border-[var(--line)] pt-3">
        <input
          ref={inputRef}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={2000}
          placeholder={`Message @${peerHandle}…`}
          className="min-w-0 flex-1 border border-[var(--line)] bg-black px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#444]"
        />
        <button
          type="submit"
          disabled={!body.trim()}
          className="btn-white shrink-0 !px-4 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
