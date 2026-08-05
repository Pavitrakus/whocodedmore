import { completeOnboarding } from "@/app/app/actions";

export function OnboardingForm({
  handle,
  bio,
}: {
  handle: string;
  bio: string;
}) {
  return (
    <form action={completeOnboarding} className="mt-10 space-y-8">
      <ol className="space-y-5 text-[14px]">
        <li className="border border-[var(--line)] p-4">
          <div className="font-mono text-[11px] text-[var(--mint)]">01</div>
          <div className="mt-1 text-white">Run the command</div>
          <code className="mt-2 block font-mono text-[12px] text-[var(--muted)]">
            npx whocodedmore@latest
          </code>
        </li>
        <li className="border border-[var(--line)] p-4">
          <div className="font-mono text-[11px] text-[var(--mint)]">02</div>
          <div className="mt-1 text-white">Keep a streak</div>
          <p className="mt-1 text-[13px] text-[var(--muted)]">
            Sync on consecutive days — your streak shows on the board.
          </p>
        </li>
        <li className="border border-[var(--line)] p-4">
          <div className="font-mono text-[11px] text-[var(--mint)]">03</div>
          <div className="mt-1 text-white">Find friends</div>
          <p className="mt-1 text-[13px] text-[var(--muted)]">
            Follow people, message them, compete without the chaos.
          </p>
        </li>
      </ol>

      <div>
        <label className="text-[12px] text-[var(--muted)]">
          One-liner bio (optional)
        </label>
        <input
          name="bio"
          defaultValue={bio}
          maxLength={160}
          placeholder={`@${handle} ships late and syncs early`}
          className="mt-2 w-full border border-[var(--line)] bg-black px-3 py-2.5 text-[14px] text-white outline-none placeholder:text-[#444] focus:border-[#444]"
        />
      </div>

      <button type="submit" className="btn-white w-full">
        Enter the board →
      </button>
    </form>
  );
}
