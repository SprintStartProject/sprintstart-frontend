import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAnswerReview } from "../../../../src/features/interview/useAnswerReview";
import { interviewService } from "../../../../src/services/interviewService";

afterEach(() => vi.restoreAllMocks());

describe("useAnswerReview", () => {
  it("confirms an answer, perhaps reworded, and tells that it was decided", async () => {
    const confirm = vi.spyOn(interviewService, "confirmAnswer").mockResolvedValue({} as never);
    const decided = vi.fn();
    const { result } = renderHook(() => useAnswerReview(decided));

    await act(() => result.current.confirm("a1", "Reworded"));

    expect(confirm).toHaveBeenCalledWith("a1", "Reworded");
    expect(decided).toHaveBeenCalledOnce();
    expect(result.current.error).toBeNull();
    expect(result.current.busy).toBe(false);
  });

  it("rejects an answer and tells that it was decided", async () => {
    const reject = vi.spyOn(interviewService, "rejectAnswer").mockResolvedValue({} as never);
    const decided = vi.fn();
    const { result } = renderHook(() => useAnswerReview(decided));

    await act(() => result.current.reject("a1"));

    expect(reject).toHaveBeenCalledWith("a1");
    expect(decided).toHaveBeenCalledOnce();
  });

  it("says so when a decision could not be saved, and does not tell it was decided", async () => {
    vi.spyOn(interviewService, "rejectAnswer").mockRejectedValue(new Error("down"));
    const decided = vi.fn();
    const { result } = renderHook(() => useAnswerReview(decided));

    await act(() => result.current.reject("a1"));

    expect(result.current.error).toBe("That could not be saved.");
    expect(decided).not.toHaveBeenCalled();
    expect(result.current.busy).toBe(false);
  });
});
