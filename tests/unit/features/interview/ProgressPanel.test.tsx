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
  origin: "LEAVER",
  status: "CONFIRMED",
};

describe("ProgressPanel", () => {
  it("shows how many of the lines were answered", () => {
    render(<ProgressPanel session={session({ progress: { probes: 12, answered: 3, open: 9 } })} />);

    expect(screen.getByText("3 of 12 lines")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Lines answered" });
    expect(bar).toHaveAttribute("aria-valuenow", "3");
    expect(bar).toHaveAttribute("aria-valuemax", "12");
    expect(bar.firstElementChild).toHaveStyle({ width: "25%" });
  });

  it("shows an empty bar before any line was handed out", () => {
    render(<ProgressPanel session={session()} />);

    expect(screen.getByRole("progressbar").firstElementChild).toHaveStyle({ width: "0%" });
    expect(screen.getByText("Nothing saved yet.")).toBeInTheDocument();
    expect(screen.getByText("No lines yet")).toBeInTheDocument();
    expect(screen.queryByText("0 of 0 lines")).not.toBeInTheDocument();
  });

  it("says line, not lines, when there is only one", () => {
    render(<ProgressPanel session={session({ progress: { probes: 1, answered: 1, open: 0 } })} />);

    expect(screen.getByText("1 of 1 line")).toBeInTheDocument();
  });

  it("lists a saved answer with its confidence and a short link to the line", () => {
    render(<ProgressPanel session={session({ answers: [answer] })} />);

    expect(screen.queryByText("Nothing saved yet.")).not.toBeInTheDocument();
    expect(screen.getByText("The provider allows seven")).toBeInTheDocument();
    expect(screen.getByText("Think so")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Retry.kt:12" });
    expect(link).toHaveAttribute("href", answer.link);
    expect(link).toHaveAttribute("title", "src/Retry.kt:12");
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
    expect(screen.getByText("Retry.kt:12")).toHaveAttribute("title", "src/Retry.kt:12");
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

  it("lists only what the leaver confirmed", () => {
    const proposed: InterviewAnswer = {
      ...answer,
      id: "a2",
      answer: "Maybe from notes",
      status: "PROPOSED",
    };

    render(<ProgressPanel session={session({ answers: [answer, proposed] })} />);

    expect(screen.getByText("The provider allows seven")).toBeInTheDocument();
    expect(screen.queryByText("Maybe from notes")).not.toBeInTheDocument();
  });
});
