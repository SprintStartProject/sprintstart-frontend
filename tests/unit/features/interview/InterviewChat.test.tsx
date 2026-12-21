import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InterviewChat } from "../../../../src/features/interview";
import type { InterviewState } from "../../../../src/features/interview/useInterview";
import { interviewService } from "../../../../src/services/interviewService";
import { mine, session } from "./fixtures";

vi.mock("../../../../src/context/useAuth", () => ({
  useAuth: () => ({
    profile: { id: "u1", firstName: "Test", lastName: "User", profileIcon: null },
  }),
}));

function state(patch: Partial<InterviewState> = {}): InterviewState {
  return {
    mine: mine(),
    session: session(),
    draft: "",
    activity: null,
    busy: false,
    loading: false,
    error: null,
    send: vi.fn().mockResolvedValue(undefined),
    end: vi.fn().mockResolvedValue(undefined),
    reload: vi.fn().mockResolvedValue(undefined),
    ...patch,
  };
}

describe("InterviewChat", () => {
  it("renders nothing without a session", () => {
    const { container } = render(<InterviewChat state={state({ session: null })} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("offers the answer box and the way to end while the session is open", () => {
    render(<InterviewChat state={state()} />);

    expect(screen.getByLabelText("Your answer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "End the interview" })).toBeEnabled();
    expect(screen.queryByText("The interview has ended. Thank you.")).not.toBeInTheDocument();
  });

  it("thanks the leaver and takes the box away once it has ended", () => {
    render(<InterviewChat state={state({ session: session({ status: "ENDED" }) })} />);

    expect(screen.getByText("The interview has ended. Thank you.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Your answer")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "End the interview" })).not.toBeInTheDocument();
  });

  it("sends what the leaver writes", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    render(<InterviewChat state={state({ send })} />);

    await userEvent.type(screen.getByLabelText("Your answer"), "Seven{Enter}");

    expect(send).toHaveBeenCalledExactlyOnceWith("Seven");
  });

  it("ends the interview on request", async () => {
    const end = vi.fn().mockResolvedValue(undefined);
    render(<InterviewChat state={state({ end })} />);

    await userEvent.click(screen.getByRole("button", { name: "End the interview" }));

    expect(end).toHaveBeenCalledOnce();
  });

  it("cannot end the interview while a reply is being written", () => {
    render(<InterviewChat state={state({ busy: true })} />);

    expect(screen.getByRole("button", { name: "End the interview" })).toBeDisabled();
  });

  it("shows an error as an alert", () => {
    render(<InterviewChat state={state({ error: "The reply could not be completed." })} />);

    expect(screen.getByRole("alert")).toHaveTextContent("The reply could not be completed.");
  });

  it("shows no alert without an error", () => {
    render(<InterviewChat state={state()} />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the conversation and what was saved beside it", () => {
    render(<InterviewChat state={state({ draft: "Writing now" })} />);

    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("Writing now")).toBeInTheDocument();
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it("takes no answers from the leaver while their agent is answering", async () => {
    vi.spyOn(interviewService, "getAgentRun").mockResolvedValue({ running: true, failure: null });
    vi.spyOn(interviewService, "followAgentRun").mockReturnValue(new Promise(() => undefined));
    render(<InterviewChat state={state()} />);

    await waitFor(() => expect(screen.getByLabelText("Your answer")).toBeDisabled());
    expect(screen.getByLabelText("Your answer")).toHaveAttribute(
      "placeholder",
      "Your agent is answering the questions. You can write again when it is done.",
    );
  });

  it("keeps the side column within the screen so its last button stays reachable", () => {
    render(<InterviewChat state={state()} />);

    const side = screen.getByRole("complementary", { name: "Your agent and what is saved" });
    expect(side).toHaveClass("lg:max-h-[calc(100vh-3rem)]", "lg:overflow-y-auto");
    expect(side).toContainElement(screen.getByRole("button", { name: "End the interview" }));
  });
});
