"use client";

import { useTransition } from "react";
import { deleteAccount } from "@/app/app/actions";

export function DangerZone() {
  const [pending, start] = useTransition();

  return (
    <div className="mt-5 flex flex-wrap gap-3">
      <form action="/auth/signout" method="post">
        <button
          type="submit"
          className="btn-outline !h-10 !text-[13px]"
          disabled={pending}
        >
          Sign out
        </button>
      </form>
      <button
        type="button"
        disabled={pending}
        className="border border-red-900/60 bg-red-950/40 px-4 py-2 text-[13px] text-red-300 transition hover:border-red-700 hover:bg-red-950/70 disabled:opacity-50"
        onClick={() => {
          const ok = window.confirm(
            "Delete your account forever? This cannot be undone."
          );
          if (!ok) return;
          start(() => {
            void deleteAccount();
          });
        }}
      >
        {pending ? "Deleting…" : "Delete account"}
      </button>
    </div>
  );
}
