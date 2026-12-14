import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useInterview } from "../../../../src/features/interview";
import { interviewService } from "../../../../src/services/interviewService";
import { mine, session } from "./fixtures";

afterEach(() => vi.restoreAllMocks());

describe("useInterview", () => {
  it("shows no interview for somebody who is not leaving", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(null);

    const { result } = renderHook(() => useInterview());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.mine).toBeNull();
    expect(result.current.session).toBeNull();
  });

  it("starts a session when the leaver has none yet", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine());
    const start = vi.spyOn(interviewService, "startSession").mockResolvedValue(session());

    const { result } = renderHook(() => useInterview());

    await waitFor(() => expect(result.current.session?.id).toBe("s1"));
    expect(start).toHaveBeenCalledOnce();
  });

  it("resumes the open session without starting another", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));
    const start = vi.spyOn(interviewService, "startSession");

    const { result } = renderHook(() => useInterview());

    await waitFor(() => expect(result.current.session?.id).toBe("s1"));
    expect(start).not.toHaveBeenCalled();
  });

  it("does not start a new session once the knowledge was added", async () => {
    const ended = session({ status: "ENDED" });
    vi.spyOn(interviewService, "getMine").mockResolvedValue(
      mine({ step: "KNOWLEDGE_ADDED", session: ended }),
    );
    const start = vi.spyOn(interviewService, "startSession");

    const { result } = renderHook(() => useInterview());

    await waitFor(() => expect(result.current.session?.status).toBe("ENDED"));
    expect(start).not.toHaveBeenCalled();
  });

  it("reports a failure to load", async () => {
    vi.spyOn(interviewService, "getMine").mockRejectedValue(new Error("boom"));

    const { result } = renderHook(() => useInterview());

    await waitFor(() => expect(result.current.error).toBe("The interview could not be loaded."));
  });

  it("streams a reply, drops what a reset takes back, and reloads the session", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));
    const after = session({
      messages: [{ role: "ASSISTANT", content: "Final", createdAt: "2026-12-14T09:01:00Z" }],
    });
    vi.spyOn(interviewService, "getSession").mockResolvedValue(after);
    vi.spyOn(interviewService, "sendMessage").mockImplementation((_id, _text, handlers) => {
      handlers.onToolUse("check_records");
      handlers.onToken("Let me look");
      handlers.onReset();
      handlers.onToken("Final");
      return Promise.resolve();
    });

    const { result } = renderHook(() => useInterview());
    await waitFor(() => expect(result.current.session).not.toBeNull());
    await act(async () => {
      await result.current.send("Ready");
    });

    expect(interviewService.sendMessage).toHaveBeenCalledWith(
      "s1",
      "Ready",
      expect.anything(),
      expect.anything(),
    );
    expect(result.current.session?.messages[0].content).toBe("Final");
    expect(result.current.draft).toBe("");
  });

  it("ignores an empty message", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));
    const sendMessage = vi.spyOn(interviewService, "sendMessage");

    const { result } = renderHook(() => useInterview());
    await waitFor(() => expect(result.current.session).not.toBeNull());
    await act(async () => {
      await result.current.send("   ");
    });

    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("ends the session", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));
    vi.spyOn(interviewService, "endSession").mockResolvedValue(session({ status: "ENDED" }));

    const { result } = renderHook(() => useInterview());
    await waitFor(() => expect(result.current.session).not.toBeNull());
    await act(async () => {
      await result.current.end();
    });

    expect(result.current.session?.status).toBe("ENDED");
  });

  it("shows the leaver's message at once, and the reply as it is written", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));
    vi.spyOn(interviewService, "getSession").mockResolvedValue(session());
    let release: () => void = () => {};
    vi.spyOn(interviewService, "sendMessage").mockImplementation((_id, _text, handlers) => {
      handlers.onToolUse("record_answer");
      return new Promise<void>((resolve) => {
        release = () => {
          handlers.onToken("Thanks");
          handlers.onToken(" a lot");
          resolve();
        };
      });
    });

    const { result } = renderHook(() => useInterview());
    await waitFor(() => expect(result.current.session).not.toBeNull());
    let sending: Promise<void> = Promise.resolve();
    act(() => {
      sending = result.current.send("Seven");
    });

    await waitFor(() => expect(result.current.busy).toBe(true));
    expect(result.current.session?.messages.at(-1)).toMatchObject({
      role: "USER",
      content: "Seven",
    });
    expect(result.current.activity).toBe("Saving your answer");
    await act(async () => {
      release();
      await sending;
    });
    expect(result.current.busy).toBe(false);
    expect(result.current.activity).toBeNull();
  });

  it("reports an error event of the stream", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));
    vi.spyOn(interviewService, "getSession").mockResolvedValue(session());
    vi.spyOn(interviewService, "sendMessage").mockImplementation((_id, _text, handlers) => {
      handlers.onError("The interview could not continue.");
      return Promise.resolve();
    });

    const { result } = renderHook(() => useInterview());
    await waitFor(() => expect(result.current.session).not.toBeNull());
    await act(async () => {
      await result.current.send("x");
    });

    expect(result.current.error).toBe("The interview could not continue.");
  });

  it("reports a reply that could not be completed and lets the leaver try again", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));
    vi.spyOn(interviewService, "sendMessage").mockRejectedValue(new Error("down"));

    const { result } = renderHook(() => useInterview());
    await waitFor(() => expect(result.current.session).not.toBeNull());
    await act(async () => {
      await result.current.send("x");
    });

    expect(result.current.error).toBe("The reply could not be completed.");
    expect(result.current.busy).toBe(false);
  });

  it("clears an earlier error when the next message is sent", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));
    vi.spyOn(interviewService, "getSession").mockResolvedValue(session());
    const send = vi
      .spyOn(interviewService, "sendMessage")
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useInterview());
    await waitFor(() => expect(result.current.session).not.toBeNull());
    await act(async () => {
      await result.current.send("x");
    });
    await act(async () => {
      await result.current.send("y");
    });

    expect(send).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBeNull();
  });

  it("does not send a second message while one is being answered", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));
    vi.spyOn(interviewService, "getSession").mockResolvedValue(session());
    let finish: () => void = () => {};
    const send = vi.spyOn(interviewService, "sendMessage").mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );

    const { result } = renderHook(() => useInterview());
    await waitFor(() => expect(result.current.session).not.toBeNull());
    act(() => {
      void result.current.send("first");
    });
    await waitFor(() => expect(result.current.busy).toBe(true));
    await act(async () => {
      await result.current.send("second");
    });

    expect(send).toHaveBeenCalledTimes(1);
    act(() => finish());
  });

  it("does nothing when asked to end without a session", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(null);
    const end = vi.spyOn(interviewService, "endSession");

    const { result } = renderHook(() => useInterview());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.end();
    });

    expect(end).not.toHaveBeenCalled();
  });

  it("treats a finished departure as done without starting another session", async () => {
    const ended = session({ status: "ENDED" });
    vi.spyOn(interviewService, "getMine").mockResolvedValue(
      mine({ step: "COMPLETE", session: ended }),
    );
    const start = vi.spyOn(interviewService, "startSession");

    const { result } = renderHook(() => useInterview());

    await waitFor(() => expect(result.current.session?.status).toBe("ENDED"));
    expect(start).not.toHaveBeenCalled();
  });

  it("starts a new session when the last one ended but the knowledge was not added", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(
      mine({ step: "INTERVIEW_READY", session: session({ status: "ENDED" }) }),
    );
    const start = vi.spyOn(interviewService, "startSession").mockResolvedValue(session());

    const { result } = renderHook(() => useInterview());

    await waitFor(() => expect(result.current.session?.status).toBe("OPEN"));
    expect(start).toHaveBeenCalledOnce();
  });
});
