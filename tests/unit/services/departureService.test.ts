import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../../../src/services/apiClient";
import { departureService } from "../../../src/services/departureService";

afterEach(() => vi.restoreAllMocks());

describe("departureService", () => {
  it("calls the departures of the project", async () => {
    const fetch = vi.spyOn(apiClient, "fetch").mockResolvedValue([]);

    await departureService.list("p 1");
    await departureService.answers("p 1", "d 1");
    await departureService.mark("p 1", "m1", "2027-01-15");
    await departureService.update("p 1", "d 1", { step: "COMPLETE" });

    const base = "/api/v1/projects/p%201/offboarding/departures";
    expect(fetch.mock.calls).toEqual([
      [base],
      [`${base}/d%201/answers`],
      [base, { method: "POST", body: JSON.stringify({ memberId: "m1", lastDay: "2027-01-15" }) }],
      [`${base}/d%201`, { method: "PATCH", body: JSON.stringify({ step: "COMPLETE" }) }],
    ]);
  });
});
