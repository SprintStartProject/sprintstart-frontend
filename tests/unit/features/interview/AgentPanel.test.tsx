import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AgentPanel } from "../../../../src/features/interview/components/AgentPanel";

describe("AgentPanel", () => {
  it("asks nothing until an address is given", () => {
    render(<AgentPanel run={null} error={null} onStart={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Ask my agent" })).toBeDisabled();
  });

  it("hands the address and token to the run, trimmed", async () => {
    const onStart = vi.fn();
    render(<AgentPanel run={null} error={null} onStart={onStart} />);

    await userEvent.type(screen.getByLabelText("Agent address"), " https://agent.example/mcp ");
    await userEvent.type(screen.getByLabelText("Agent token"), "secret");
    await userEvent.click(screen.getByRole("button", { name: "Ask my agent" }));

    expect(onStart).toHaveBeenCalledExactlyOnceWith("https://agent.example/mcp", "secret");
  });

  it("keeps the token out of sight", () => {
    render(<AgentPanel run={null} error={null} onStart={vi.fn()} />);

    expect(screen.getByLabelText("Agent token")).toHaveAttribute("type", "password");
  });

  it("says the agent is answering and takes the button and fields away while it does", () => {
    render(<AgentPanel run={{ running: true, failure: null }} error={null} onStart={vi.fn()} />);

    expect(screen.getByText("Your agent is answering")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ask my agent" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Agent address")).toBeDisabled();
  });

  it("says why the last run stopped", () => {
    render(
      <AgentPanel
        run={{ running: false, failure: "Your agent could not be asked" }}
        error={null}
        onStart={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Your agent could not be asked");
  });

  it("says when the address could not be used", () => {
    render(<AgentPanel run={null} error="That address could not be used." onStart={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("That address could not be used.");
  });
});
