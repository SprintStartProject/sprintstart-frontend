import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Composer } from "../../../../src/features/interview/components/Composer";

function setup(busy = false) {
  const onSend = vi.fn();
  render(<Composer busy={busy} onSend={onSend} />);
  return { onSend, user: userEvent.setup(), box: screen.getByLabelText("Your answer") };
}

describe("Composer", () => {
  it("sends on Enter and empties the box", async () => {
    const { onSend, user, box } = setup();

    await user.type(box, "It is seven{Enter}");

    expect(onSend).toHaveBeenCalledExactlyOnceWith("It is seven");
    expect(box).toHaveValue("");
  });

  it("breaks the line on Shift+Enter instead of sending", async () => {
    const { onSend, user, box } = setup();

    await user.type(box, "one{Shift>}{Enter}{/Shift}two");

    expect(onSend).not.toHaveBeenCalled();
    expect(box).toHaveValue("one\ntwo");
  });

  it("sends with the button", async () => {
    const { onSend, user, box } = setup();

    await user.type(box, "yes");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(onSend).toHaveBeenCalledExactlyOnceWith("yes");
  });

  it("cannot send an empty or blank answer", async () => {
    const { user, box } = setup();
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toBeDisabled();

    await user.type(box, "   ");

    expect(send).toBeDisabled();
  });

  it("cannot send while a reply is being written", async () => {
    const { user, box } = setup(true);

    await user.type(box, "hello");

    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });

  it("takes no answer while it is paused, and says why", async () => {
    const onSend = vi.fn();
    render(<Composer busy={false} paused="Your agent is answering." onSend={onSend} />);

    const box = screen.getByLabelText("Your answer");
    expect(box).toBeDisabled();
    expect(box).toHaveAttribute("placeholder", "Your agent is answering.");
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    await userEvent.type(box, "hello{Enter}");
    expect(onSend).not.toHaveBeenCalled();
  });
});
