import { useEffect, useRef } from "react";
import type { InterviewMessage } from "../../services/interviewService";

function Bubble({ author, children }: { author: InterviewMessage["role"]; children: string }) {
  const mine = author === "USER";
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <p
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
          mine ? "bg-app-brand text-white" : "border border-app-border bg-app-surface text-app-text"
        }`}
      >
        {children}
      </p>
    </div>
  );
}

/** The conversation so far, the reply being written, and what the agent is doing meanwhile. */
export function ChatThread({
  messages,
  draft,
  activity,
}: {
  messages: InterviewMessage[];
  draft: string;
  activity: string | null;
}) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [messages.length, draft, activity]);

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
      {messages.map((m) => (
        <Bubble key={m.id} author={m.role}>
          {m.content}
        </Bubble>
      ))}
      {draft && <Bubble author="ASSISTANT">{draft}</Bubble>}
      {activity && <p className="text-xs text-app-text-muted">{activity}…</p>}
      <div ref={end} />
    </div>
  );
}
