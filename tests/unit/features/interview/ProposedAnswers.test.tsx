import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProposedAnswers } from "../../../../src/features/interview/components/ProposedAnswers";
import type { InterviewAnswer } from "../../../../src/services/interviewService";

const proposed: InterviewAnswer = {
  id: "a1",
  probeRef: "src/Retry.kt:12",
  question: "Why 7?",
  answer: "From my notes: the provider allows seven",
  confidence: "think-so",
  link: null,
  recordedAt: "2026-12-14T09:05:00Z",
  origin: "AGENT",
  status: "PROPOSED",
};

function renderList(over: Partial<Parameters<typeof ProposedAnswers>[0]> = {}) {
  const onConfirm = vi.fn();
  const onReject = vi.fn();
  render(
    <ProposedAnswers
      answers={[proposed]}
      busy={false}
      error={null}
      onConfirm={onConfirm}
      onReject={onReject}
      {...over}
    />,
  );
  return { onConfirm, onReject };
}

describe("ProposedAnswers", () => {
  it("shows nothing when the agent proposed nothing", () => {
    const { container } = render(
      <ProposedAnswers
        answers={[]}
        busy={false}
        error={null}
        onConfirm={vi.fn()}
        onReject={vi.fn()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("shows the line and what the agent answered", () => {
    renderList();

    expect(screen.getByText("Retry.kt:12")).toBeInTheDocument();
    expect(screen.getByText("From my notes: the provider allows seven")).toBeInTheDocument();
  });

  it("confirms the answer as it stands", async () => {
    const { onConfirm } = renderList();

    await userEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("a1", undefined);
  });

  it("confirms the answer reworded by the leaver", async () => {
    const { onConfirm } = renderList();

    await userEvent.click(screen.getByRole("button", { name: "Reword" }));
    const box = screen.getByLabelText("Your wording");
    await userEvent.clear(box);
    await userEvent.type(box, "The provider allows seven calls");
    await userEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("a1", "The provider allows seven calls");
  });

  it("confirms without rewording when the text was opened but not changed", async () => {
    const { onConfirm } = renderList();

    await userEvent.click(screen.getByRole("button", { name: "Reword" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("a1", undefined);
  });

  it("cannot confirm an empty wording", async () => {
    renderList();

    await userEvent.click(screen.getByRole("button", { name: "Reword" }));
    await userEvent.clear(screen.getByLabelText("Your wording"));

    expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
  });

  it("rejects the answer", async () => {
    const { onReject } = renderList();

    await userEvent.click(screen.getByRole("button", { name: "Reject" }));

    expect(onReject).toHaveBeenCalledExactlyOnceWith("a1");
  });

  it("calls an answer that is not about a line general", () => {
    renderList({ answers: [{ ...proposed, probeRef: null }] });

    expect(screen.getByText("General")).toBeInTheDocument();
  });

  it("blocks the buttons while a decision is saved and shows when it failed", () => {
    renderList({ busy: true, error: "That could not be saved." });

    expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reject" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("That could not be saved.");
  });
});
