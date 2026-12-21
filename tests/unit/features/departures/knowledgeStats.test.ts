import { describe, expect, it } from "vitest";
import { summarize } from "../../../../src/features/departures/knowledgeStats";
import { beyondCode, guess, open, proposed, sure, thinkSo } from "./fixtures";

describe("summarize", () => {
  it("counts the lines of code by how sure the leaver was and what is still open", () => {
    expect(summarize([sure, sure, thinkSo, guess, open])).toEqual({
      total: 5,
      answered: 4,
      sure: 2,
      thinkSo: 1,
      guess: 1,
      proposed: 0,
      open: 1,
      beyondCode: 0,
    });
  });

  it("counts what is not about a line apart from the lines", () => {
    const stats = summarize([sure, open, beyondCode, beyondCode]);

    expect(stats.total).toBe(2);
    expect(stats.answered).toBe(1);
    expect(stats.beyondCode).toBe(2);
  });

  it("is all zeros without lines", () => {
    expect(summarize([])).toEqual({
      total: 0,
      answered: 0,
      sure: 0,
      thinkSo: 0,
      guess: 0,
      proposed: 0,
      open: 0,
      beyondCode: 0,
    });
  });

  it("does not count what the leaver's agent answered until the leaver confirms it", () => {
    const stats = summarize([sure, proposed, open]);

    expect(stats.total).toBe(3);
    expect(stats.answered).toBe(1);
    expect(stats.proposed).toBe(1);
    expect(stats.thinkSo).toBe(0);
    expect(stats.open).toBe(1);
  });
});
