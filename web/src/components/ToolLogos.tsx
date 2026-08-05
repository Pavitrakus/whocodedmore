import type { ReactNode } from "react";

/** Static hard-2D monochrome marks for AI coding CLIs / agents we track alongside */

type IconProps = { className?: string };

function Frame({
  children,
  className = "h-5 w-5",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export const TOOLS = [
  { id: "claude", name: "Claude Code", Icon: ClaudeIcon },
  { id: "codex", name: "Codex", Icon: CodexIcon },
  { id: "gemini", name: "Gemini CLI", Icon: GeminiIcon },
  { id: "openclaw", name: "OpenClaw", Icon: OpenClawIcon },
  { id: "cursor", name: "Cursor", Icon: CursorIcon },
  { id: "copilot", name: "Copilot", Icon: CopilotIcon },
  { id: "opencode", name: "OpenCode", Icon: OpenCodeIcon },
  { id: "windsurf", name: "Windsurf", Icon: WindsurfIcon },
  { id: "cline", name: "Cline", Icon: ClineIcon },
  { id: "aider", name: "Aider", Icon: AiderIcon },
  { id: "amp", name: "Amp", Icon: AmpIcon },
  { id: "continue", name: "Continue", Icon: ContinueIcon },
  { id: "goose", name: "Goose", Icon: GooseIcon },
  { id: "kiro", name: "Kiro", Icon: KiroIcon },
  { id: "roo", name: "Roo Code", Icon: RooIcon },
  { id: "zed", name: "Zed", Icon: ZedIcon },
  { id: "warp", name: "Warp", Icon: WarpIcon },
  { id: "droid", name: "Droid", Icon: DroidIcon },
  { id: "pi", name: "Pi", Icon: PiIcon },
  { id: "kimi", name: "Kimi CLI", Icon: KimiIcon },
  { id: "qwen", name: "Qwen CLI", Icon: QwenIcon },
  { id: "antigravity", name: "Antigravity", Icon: AntiGravityIcon },
  { id: "hermes", name: "Hermes", Icon: HermesIcon },
  { id: "ccusage", name: "ccusage", Icon: CcUsageIcon },
] as const;

function ClaudeIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M12 3L19 8.5V15.5L12 21L5 15.5V8.5L12 3Z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 12h6M12 9v6" stroke="currentColor" strokeWidth="1.5" />
    </Frame>
  );
}

function CodexIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 12h8M12 8v8" stroke="currentColor" strokeWidth="1.5" />
    </Frame>
  );
}

function GeminiIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path
        d="M12 3c2.5 4 4 6.5 4 9a4 4 0 11-8 0c0-2.5 1.5-5 4-9z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </Frame>
  );
}

function OpenClawIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path
        d="M7 16c0-3 2-5 5-5s5 2 5 5M8 9l-2-3M16 9l2-3M12 11V7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="12" cy="17.5" r="1.2" fill="currentColor" />
    </Frame>
  );
}

function CursorIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M6 4l12 8-5 1.5L11 20 6 4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </Frame>
  );
}

function CopilotIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <rect x="4" y="6" width="16" height="12" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="9" cy="12" r="1.5" fill="currentColor" />
      <circle cx="15" cy="12" r="1.5" fill="currentColor" />
    </Frame>
  );
}

function OpenCodeIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M8 8l-4 4 4 4M16 8l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

function WindsurfIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M4 16c3-4 6-4 8 0s5 4 8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M4 11c3-4 6-4 8 0s5 4 8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Frame>
  );
}

function ClineIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M5 7h14M5 12h10M5 17h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Frame>
  );
}

function AiderIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M7 18V7l5 6 5-6v11" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </Frame>
  );
}

function AmpIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M6 17l6-10 6 10M9 13h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

function ContinueIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M6 7v10l10-5L6 7z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M17 7v10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Frame>
  );
}

function GooseIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M8 16c0-4 2.5-7 6-7 0 2 1 4 3 5-3 1-5 3-5 5H8z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="16.5" cy="9" r="1" fill="currentColor" />
    </Frame>
  );
}

function KiroIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M7 5v14M7 12l9-7M7 12l9 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

function RooIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M6 18V6h5a4 4 0 010 8H6M14 14l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </Frame>
  );
}

function ZedIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M6 6h12L6 18h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

function WarpIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <rect x="4" y="5" width="16" height="14" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 15l3-6 3 4 2-2" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </Frame>
  );
}

function DroidIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <rect x="6" y="7" width="12" height="10" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 11h.01M14 11h.01M9 14h6M12 4v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Frame>
  );
}

function PiIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M6 8h12M9 8v10M15 8c0 6 3 8 3 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Frame>
  );
}

function KimiIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M7 5v14M7 12l5-5M7 12l5 5M14 19V9h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

function QwenIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 15l6-6M10 9h.01M14 15h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Frame>
  );
}

function AntiGravityIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M12 4v16M7 9l5-5 5 5M7 15l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

function HermesIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M12 4v16M8 8c2 2 4 2 8 0M8 16c2-2 4-2 8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Frame>
  );
}

function CcUsageIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <rect x="4" y="5" width="16" height="14" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 14V10h2.5a2 2 0 010 4H7zm7 0l3-4v4" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </Frame>
  );
}

/** Match a CLI-reported source name ("Claude Code", "Codex") to its mark */
export function iconForSource(source: string): (p: IconProps) => ReactNode {
  const key = source.toLowerCase().replace(/[^a-z]/g, "");
  const hit = TOOLS.find(
    (t) => key.includes(t.id) || t.name.toLowerCase().replace(/[^a-z]/g, "") === key
  );
  return hit?.Icon ?? CodexIcon;
}

export function ToolTile({
  name,
  Icon,
  dense,
}: {
  name: string;
  Icon: (p: IconProps) => ReactNode;
  dense?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 border border-[var(--line)] bg-[#0a0a0a] text-[var(--muted)] ${
        dense ? "px-2 py-1.5" : "px-2.5 py-2"
      }`}
      title={name}
    >
      <span className="text-white/80">
        <Icon className={dense ? "h-3.5 w-3.5" : "h-4 w-4"} />
      </span>
      <span
        className={`truncate font-mono tracking-tight ${
          dense ? "text-[10px]" : "text-[11px]"
        }`}
      >
        {name}
      </span>
    </div>
  );
}

export function ToolLogoWall({
  slice,
  dense,
  className = "",
}: {
  slice?: [number, number];
  dense?: boolean;
  className?: string;
}) {
  const list = slice ? TOOLS.slice(slice[0], slice[1]) : TOOLS;
  return (
    <div
      className={`grid grid-cols-2 gap-1.5 sm:grid-cols-3 ${className}`}
    >
      {list.map((t) => (
        <ToolTile key={t.id} name={t.name} Icon={t.Icon} dense={dense} />
      ))}
    </div>
  );
}
