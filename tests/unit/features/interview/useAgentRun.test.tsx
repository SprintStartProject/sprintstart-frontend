import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAgentRun } from "../../../../src/features/interview/useAgentRun";
import { interviewService } from "../../../../src/services/interviewService";

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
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
    expect(result.current.run).toBeNull();
  });

  it("follows the run and tells once it is over", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockResolvedValue({ running: true, failure: null });
    const poll = vi
      .spyOn(interviewService, "getAgentRun")
      .mockResolvedValueOnce({ running: true, failure: null })
      .mockResolvedValue({ running: false, failure: null });
    const stopped = vi.fn();
    const { result } = renderHook(() => useAgentRun("s1", stopped));
    await act(() => result.current.start("https://agent.example/mcp", ""));

    await act(() => vi.advanceTimersByTimeAsync(2100));
    expect(stopped).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(2100));

    await waitFor(() => expect(stopped).toHaveBeenCalledOnce());
    expect(result.current.run?.running).toBe(false);
    expect(poll).toHaveBeenCalledTimes(2);
  });

  it("stops asking once the run is over", async () => {
    vi.spyOn(interviewService, "startAgentRun").mockResolvedValue({ running: true, failure: null });
    const poll = vi
      .spyOn(interviewService, "getAgentRun")
      .mockResolvedValue({ running: false, failure: "x" });
    const { result } = renderHook(() => useAgentRun("s1", vi.fn()));
    await act(() => result.current.start("https://agent.example/mcp", ""));

    await act(() => vi.advanceTimersByTimeAsync(2100));
    await act(() => vi.advanceTimersByTimeAsync(10000));

    expect(poll).toHaveBeenCalledTimes(1);
    expect(result.current.run?.failure).toBe("x");
  });
});
