import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChatThread } from "../../../../src/features/interview/components/ChatThread";
import type { InterviewMessage } from "../../../../src/services/interviewService";

vi.mock("../../../../src/context/useAuth", () => ({
  useAuth: () => ({
    profile: { id: "u1", firstName: "Test", lastName: "User", profileIcon: null },
  }),
}));

const LINK = "https://github.com/acme/pay/blob/abc123/src/main/Retry.kt#L12";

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

  it("names the agent above its turn, and not the leaver above theirs", () => {
    render(<ChatThread messages={messages} draft="" activity={null} />);

    expect(screen.getAllByText("Buddy")).toHaveLength(1);
    expect(screen.queryByText("You")).not.toBeInTheDocument();
  });

  it("shows a link to a line of code by its file and line, not by its address", () => {
    const withLink: InterviewMessage[] = [
      { role: "ASSISTANT", content: `Look at 🔗 ${LINK}`, createdAt: "2026-12-14T09:00:00Z" },
    ];

    render(<ChatThread messages={withLink} draft="" activity={null} />);

    const link = screen.getByRole("link", { name: "Retry.kt:12" });
    expect(link).toHaveAttribute("href", LINK);
    expect(screen.queryByText(LINK)).not.toBeInTheDocument();
    expect(screen.queryByText(/🔗/u)).not.toBeInTheDocument();
  });

  it("shows the reply being written as the agent's", () => {
    render(<ChatThread messages={[]} draft="Let me think" activity={null} />);

    expect(screen.getByText("Let me think")).toBeInTheDocument();
    expect(screen.getByText("Buddy")).toBeInTheDocument();
  });

  it("shows nothing extra without a draft or an activity", () => {
    render(<ChatThread messages={[]} draft="" activity={null} />);

    expect(screen.queryByText("Buddy")).not.toBeInTheDocument();
    expect(screen.queryByText(/…/)).not.toBeInTheDocument();
  });

  it("says what the agent is doing while it has not started writing", () => {
    render(<ChatThread messages={[]} draft="" activity="Checking what is left" />);

    expect(screen.getByText("Checking what is left…")).toBeInTheDocument();
  });

  it("stops saying what it is doing once the reply is being written", () => {
    render(<ChatThread messages={[]} draft="Hello" activity="Checking what is left" />);

    expect(screen.queryByText("Checking what is left…")).not.toBeInTheDocument();
  });

  it("announces new messages politely", () => {
    const { container } = render(<ChatThread messages={messages} draft="" activity={null} />);

    expect(container.firstElementChild).toHaveAttribute("aria-live", "polite");
  });
});
