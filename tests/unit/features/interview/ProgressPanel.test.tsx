import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProgressPanel } from "../../../../src/features/interview/components/ProgressPanel";
import type { InterviewAnswer } from "../../../../src/services/interviewService";
import { session } from "./fixtures";

const answer: InterviewAnswer = {
  id: "a1",
  probeRef: "src/Retry.kt:12",
  question: "Why 7?",
  answer: "The provider allows seven",
  confidence: "think-so",
  link: "https://github.com/acme/pay/blob/abc/src/Retry.kt#L12",
  recordedAt: "2026-12-14T09:05:00Z",
};

describe("ProgressPanel", () => {
  it("shows how many lines were asked about, saved and are still open", () => {
    render(<ProgressPanel session={session({ progress: { probes: 12, answered: 3, open: 9 } })} />);

    expect(screen.getByText("Asked about").previousElementSibling).toHaveTextContent("12");
    expect(screen.getByText("Saved").previousElementSibling).toHaveTextContent("3");
    expect(screen.getByText("Open").previousElementSibling).toHaveTextContent("9");
  });

  it("says nothing was saved yet", () => {
    render(<ProgressPanel session={session()} />);

    expect(screen.getByText("Nothing yet.")).toBeInTheDocument();
  });

  it("lists a saved answer with its confidence and a link to the line", () => {
    render(<ProgressPanel session={session({ answers: [answer] })} />);

    expect(screen.queryByText("Nothing yet.")).not.toBeInTheDocument();
    expect(screen.getByText("The provider allows seven")).toBeInTheDocument();
    expect(screen.getByText("Think so")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "src/Retry.kt:12" });
    expect(link).toHaveAttribute("href", answer.link);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("shows an answer without a link as plain text", () => {
    render(
      <ProgressPanel
        session={session({ answers: [{ ...answer, link: null, confidence: "sure" }] })}
      />,
    );

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("src/Retry.kt:12")).toBeInTheDocument();
    expect(screen.getByText("Sure")).toBeInTheDocument();
  });

  it("calls an answer that was not about a line a general one", () => {
    render(
      <ProgressPanel
        session={session({
          answers: [{ ...answer, probeRef: null, link: null, confidence: "guess" }],
        })}
      />,
    );

    expect(screen.getByText("General")).toBeInTheDocument();
    expect(screen.getByText("Guess")).toBeInTheDocument();
  });
});
