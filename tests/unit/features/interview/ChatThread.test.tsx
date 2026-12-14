import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChatThread } from "../../../../src/features/interview/components/ChatThread";
import type { InterviewMessage } from "../../../../src/services/interviewService";

const messages: InterviewMessage[] = [
  { role: "ASSISTANT", content: "Why is **7** used?", createdAt: "2026-12-14T09:00:00Z" },
  { role: "USER", content: "**not markdown**", createdAt: "2026-12-14T09:01:00Z" },
];

describe("ChatThread", () => {
  it("renders the agent's words as markdown and the leaver's as plain text", () => {
    render(<ChatThread messages={messages} draft="" activity={null} />);

    expect(screen.getByText("7").tagName).toBe("STRONG");
    expect(screen.getByText("**not markdown**")).toBeInTheDocument();
  });

  it("puts the leaver's bubble on the right and the agent's on the left", () => {
    render(<ChatThread messages={messages} draft="" activity={null} />);

    expect(screen.getByText("**not markdown**").parentElement).toHaveClass("justify-end");
    expect(screen.getByText("7").closest(".flex")).toHaveClass("justify-start");
  });

  it("shows the reply being written as an agent bubble", () => {
    render(<ChatThread messages={[]} draft="Let me think" activity={null} />);

    expect(screen.getByText("Let me think").closest(".flex")).toHaveClass("justify-start");
  });

  it("shows nothing extra without a draft or an activity", () => {
    const { container } = render(<ChatThread messages={[]} draft="" activity={null} />);

    expect(container.querySelectorAll(".flex.justify-start, .flex.justify-end")).toHaveLength(0);
    expect(screen.queryByText(/…/)).not.toBeInTheDocument();
  });

  it("says what the agent is doing while it has not started writing", () => {
    render(<ChatThread messages={[]} draft="" activity="Checking what is left" />);

    expect(screen.getByText("Checking what is left…")).toBeInTheDocument();
  });

  it("announces new messages politely", () => {
    const { container } = render(<ChatThread messages={messages} draft="" activity={null} />);

    expect(container.firstElementChild).toHaveAttribute("aria-live", "polite");
  });
});
