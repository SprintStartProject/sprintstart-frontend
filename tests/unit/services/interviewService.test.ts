import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiClient } from "../../../src/services/apiClient";
import { interviewService } from "../../../src/services/interviewService";
import * as stream from "../../../src/services/buddy/readBuddyStream";
import type { BuddyStreamChunk } from "../../../src/services/buddy/streamChunk";

afterEach(() => vi.restoreAllMocks());

function handlers() {
  return { onToken: vi.fn(), onReset: vi.fn(), onToolUse: vi.fn(), onError: vi.fn() };
}

async function play(chunks: BuddyStreamChunk[], h = handlers()) {
  vi.spyOn(stream, "readBuddyStream").mockImplementation((_path, _body, onChunk) => {
    for (const chunk of chunks) if (onChunk(chunk) === "stop") break;
    return Promise.resolve("terminated");
  });
  await interviewService.sendMessage("s 1", "hi", h);
  return h;
}

describe("interviewService", () => {
  it("answers null when nobody marked the user as leaving", async () => {
    vi.spyOn(apiClient, "fetch").mockRejectedValue(new ApiError(404, "none"));

    expect(await interviewService.getMine()).toBeNull();
  });

  it("passes on any other failure", async () => {
    vi.spyOn(apiClient, "fetch").mockRejectedValue(new ApiError(500, "down"));

    await expect(interviewService.getMine()).rejects.toThrow("down");
  });

  it("posts to the session paths", async () => {
    const fetch = vi.spyOn(apiClient, "fetch").mockResolvedValue({});

    await interviewService.startSession();
    await interviewService.getSession("a b");
    await interviewService.endSession("a b");

    expect(fetch.mock.calls.map((c) => c[0])).toEqual([
      "/api/v1/me/interview/sessions",
      "/api/v1/me/interview/sessions/a%20b",
      "/api/v1/me/interview/sessions/a%20b/end",
    ]);
  });

  it("hands tokens, resets and tool uses to the handlers and stops at done", async () => {
    const h = await play([
      { type: "tool_use", name: "check_records" },
      { type: "token", content: "a" },
      { type: "reset" },
      { type: "token", content: "b" },
      { type: "done" },
      { type: "token", content: "never" },
    ]);

    expect(h.onToolUse).toHaveBeenCalledWith("check_records");
    expect(h.onToken.mock.calls).toEqual([["a"], ["b"]]);
    expect(h.onReset).toHaveBeenCalledOnce();
  });

  it("reports an error event and stops", async () => {
    const h = await play([
      { type: "error", message: "boom" },
      { type: "token", content: "x" },
    ]);

    expect(h.onError).toHaveBeenCalledWith("boom");
    expect(h.onToken).not.toHaveBeenCalled();
  });

  it("falls back to a sentence when the error carries none", async () => {
    const h = await play([{ type: "error" }]);

    expect(h.onError).toHaveBeenCalledWith("The interview could not continue.");
  });

  it("starts and reads the run of the leaver's agent, and decides on its answers", async () => {
    const fetch = vi.spyOn(apiClient, "fetch").mockResolvedValue({});

    await interviewService.startAgentRun("a b", { url: "https://agent.example/mcp", token: "t" });
    await interviewService.getAgentRun("a b");
    await interviewService.confirmAnswer("x y", "Reworded");
    await interviewService.confirmAnswer("x y");
    await interviewService.rejectAnswer("x y");

    const base = "/api/v1/me/interview";
    expect(fetch.mock.calls).toEqual([
      [
        `${base}/sessions/a%20b/agent-run`,
        { method: "POST", body: JSON.stringify({ url: "https://agent.example/mcp", token: "t" }) },
      ],
      [`${base}/sessions/a%20b/agent-run`],
      [
        `${base}/answers/x%20y/confirm`,
        { method: "POST", body: JSON.stringify({ answer: "Reworded" }) },
      ],
      [`${base}/answers/x%20y/confirm`, { method: "POST", body: JSON.stringify({}) }],
      [`${base}/answers/x%20y/reject`, { method: "POST" }],
    ]);
  });
});
