import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAgentRun } from "../../../../src/features/interview/useAgentRun";
import { ApiError } from "../../../../src/services/apiClient";
import { interviewService } from "../../../../src/services/interviewService";

const IDLE = { running: false, failure: null };
const GOING = { running: true, failure: null };

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(interviewService, "getAgentRun").mockResolvedValue(IDLE);
  vi.spyOn(interviewService, "followAgentRun").mockReturnValue(new Promise(() => undefined));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useAgentRun", () => {
  it("starts the run with the address, and no token when none was given", async () => {
    const start = vi
      .spyOn(interviewService, "startAgentRun")
      .mockResolvedValue({ running: true, failure: null });
    const { result } = renderHook(() => useAgentRun("s1", vi.fn()));

    await act(() => result.current.start("https://agent.example/mcp", ""));

    expect(start).toHaveBeenCalledWith("s1", {
      url: "https://agent.example/mcp",
      token: undefined,
    });
    expect(result.current.run?.running).toBe(true);
  });

  it("does nothing without a session", async () => {
    const start = vi.spyOn(interviewService, "startAgentRun");
    const { result } = renderHook(() => useAgentRun(undefined, vi.fn()));

    await act(() => result.current.start("https://agent.example/mcp", "t"));

    expect(start).not.toHaveBeenCalled();
  });

  it("says so when the address was refused", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockRejectedValue(new Error("400"));
    const { result } = renderHook(() => useAgentRun("s1", vi.fn()));

    await act(() => result.current.start("http://nope", ""));

    expect(result.current.error).toBe("That address could not be used.");
    expect(result.current.run?.running).not.toBe(true);
  });

  it("follows the run through its events and tells once it is over", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockResolvedValue(GOING);
    const follow = vi
      .spyOn(interviewService, "followAgentRun")
      .mockImplementation((_id, onState) => {
        onState(GOING);
        onState(GOING);
        onState({ running: false, failure: "x" });
        return Promise.resolve();
      });
    const stopped = vi.fn();
    const progress = vi.fn();
    const { result } = renderHook(() => useAgentRun("s1", stopped, progress));

    await act(() => result.current.start("https://agent.example/mcp", ""));

    await waitFor(() => expect(stopped).toHaveBeenCalledOnce());
    expect(progress).toHaveBeenCalledTimes(2);
    expect(result.current.run).toEqual({ running: false, failure: "x" });
    expect(follow).toHaveBeenCalledOnce();
  });

  it("does not poll while it follows the events", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockResolvedValue(GOING);
    const read = vi.spyOn(interviewService, "getAgentRun").mockResolvedValue(IDLE);
    const { result } = renderHook(() => useAgentRun("s1", vi.fn()));
    await act(() => result.current.start("https://agent.example/mcp", ""));

    await act(() => vi.advanceTimersByTimeAsync(20000));

    expect(read).toHaveBeenCalledOnce();
  });

  it("picks up a run that is already going when the page opens", async () => {
    vi.spyOn(interviewService, "getAgentRun").mockResolvedValue(GOING);
    const follow = vi.spyOn(interviewService, "followAgentRun").mockResolvedValue();

    renderHook(() => useAgentRun("s1", vi.fn()));

    await waitFor(() =>
      expect(follow).toHaveBeenCalledWith("s1", expect.any(Function), expect.anything()),
    );
  });

  it("shows nothing when no run has been started", async () => {
    const read = vi.spyOn(interviewService, "getAgentRun").mockResolvedValue(IDLE);
    const follow = vi.spyOn(interviewService, "followAgentRun");
    const { result } = renderHook(() => useAgentRun("s1", vi.fn()));

    await waitFor(() => expect(read).toHaveBeenCalledOnce());

    expect(result.current.run?.running).toBe(false);
    expect(follow).not.toHaveBeenCalled();
  });

  it("looks at the run again when the connection drops, and follows on while it goes", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockResolvedValue(GOING);
    const read = vi
      .spyOn(interviewService, "getAgentRun")
      .mockResolvedValueOnce(IDLE)
      .mockResolvedValue(GOING);
    const follow = vi
      .spyOn(interviewService, "followAgentRun")
      .mockRejectedValueOnce(new Error("dropped"))
      .mockImplementation((_id, onState) => {
        onState(IDLE);
        return Promise.resolve();
      });
    const stopped = vi.fn();
    const { result } = renderHook(() => useAgentRun("s1", stopped));

    await act(() => result.current.start("https://agent.example/mcp", ""));
    await act(() => vi.advanceTimersByTimeAsync(3000));

    await waitFor(() => expect(stopped).toHaveBeenCalledOnce());
    expect(follow).toHaveBeenCalledTimes(2);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("takes a run that ended while the connection was down as over", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockResolvedValue(GOING);
    vi.spyOn(interviewService, "getAgentRun")
      .mockResolvedValueOnce(IDLE)
      .mockResolvedValue({ running: false, failure: "y" });
    vi.spyOn(interviewService, "followAgentRun").mockRejectedValue(new Error("dropped"));
    const stopped = vi.fn();
    const { result } = renderHook(() => useAgentRun("s1", stopped));

    await act(() => result.current.start("https://agent.example/mcp", ""));

    await waitFor(() => expect(stopped).toHaveBeenCalledOnce());
    expect(result.current.run?.failure).toBe("y");
  });

  it("stops following when the page is left", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockResolvedValue(GOING);
    let signal: AbortSignal | undefined;
    vi.spyOn(interviewService, "followAgentRun").mockImplementation((_id, _on, given) => {
      signal = given;
      return new Promise(() => undefined);
    });
    const { result, unmount } = renderHook(() => useAgentRun("s1", vi.fn()));
    await act(() => result.current.start("https://agent.example/mcp", ""));
    await waitFor(() => expect(signal).toBeDefined());

    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it("gives up when the server says the run cannot be followed, and says so", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockResolvedValue(GOING);
    const follow = vi
      .spyOn(interviewService, "followAgentRun")
      .mockRejectedValue(new ApiError(404, "gone"));
    vi.spyOn(interviewService, "getAgentRun")
      .mockResolvedValueOnce(IDLE)
      .mockRejectedValue(new ApiError(404, "gone"));
    const stopped = vi.fn();
    const { result } = renderHook(() => useAgentRun("s1", stopped));

    await act(() => result.current.start("https://agent.example/mcp", ""));
    await act(() => vi.advanceTimersByTimeAsync(60000));

    await waitFor(() => expect(stopped).toHaveBeenCalledOnce());
    expect(follow).toHaveBeenCalledOnce();
    expect(result.current.run).toEqual({
      running: false,
      failure: "Your agent's run could not be followed.",
    });
  });

  it("waits longer after each failed attempt to reach the server", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockResolvedValue(GOING);
    const follow = vi
      .spyOn(interviewService, "followAgentRun")
      .mockRejectedValue(new Error("down"));
    vi.spyOn(interviewService, "getAgentRun")
      .mockResolvedValueOnce(IDLE)
      .mockRejectedValue(new Error("down"));
    const { result } = renderHook(() => useAgentRun("s1", vi.fn()));
    await act(() => result.current.start("https://agent.example/mcp", ""));

    await act(() => vi.advanceTimersByTimeAsync(2100));
    expect(follow).toHaveBeenCalledTimes(2);
    await act(() => vi.advanceTimersByTimeAsync(2100));
    expect(follow).toHaveBeenCalledTimes(2);
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(follow).toHaveBeenCalledTimes(3);
    await act(() => vi.advanceTimersByTimeAsync(8100));
    expect(follow).toHaveBeenCalledTimes(4);
  });
});
