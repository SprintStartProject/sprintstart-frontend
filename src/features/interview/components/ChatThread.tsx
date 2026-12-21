import { useEffect, useRef } from "react";
import { BuddyMarkdown, BuddyMessage, BuddyTypingMessage } from "../../buddy";
import type { InterviewMessage } from "../../../services/interviewService";
import { shortenSourceLinks } from "../sourceLinks";

function Turn({
  from,
  streaming = false,
  children,
}: {
  from: InterviewMessage["role"];
  streaming?: boolean;
  children: string;
}) {
  if (from === "USER") return <BuddyMessage speaker="YOU">{children}</BuddyMessage>;
  return (
    <BuddyMessage speaker="BUDDY" showName isStreaming={streaming}>
      <BuddyMarkdown content={shortenSourceLinks(children)} />
    </BuddyMessage>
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
  const opened = useRef(false);
  useEffect(() => {
    // A long conversation is too far for a smooth scroll, which stops short while the page is still laying out.
    const behavior = opened.current ? "smooth" : "auto";
    opened.current = true;
    end.current?.scrollIntoView?.({ block: "end", behavior });
  }, [messages.length, draft, activity]);

  return (
    <div className="space-y-5" aria-live="polite">
      {messages.map((m, index) => (
        <Turn key={`${index}-${m.createdAt}`} from={m.role}>
          {m.content}
        </Turn>
      ))}
      {draft && (
        <Turn from="ASSISTANT" streaming>
          {draft}
        </Turn>
      )}
      {activity && !draft && <BuddyTypingMessage showName label={`${activity}…`} />}
      <div ref={end} className="scroll-mb-28" />
    </div>
  );
}
