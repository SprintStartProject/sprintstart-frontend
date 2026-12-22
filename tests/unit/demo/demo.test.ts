import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { installDemo } from "../../../src/demo/installDemo";
import { PROJECT_ID } from "../../../src/demo/demoData";

/** The demo keeps its data in memory, so these tests build on each other in order. */
describe("demo mode", () => {
  const offboarding = `/api/v1/projects/${PROJECT_ID}/offboarding`;
  const interview = "/api/v1/me/interview";
  let realFetch: typeof window.fetch;

  beforeAll(() => {
    realFetch = window.fetch;
    installDemo();
  });
  afterAll(() => {
    window.fetch = realFetch;
  });

  const call = async <T>(url: string, method = "GET", body?: object): Promise<T> => {
    const response = await window.fetch(url, {
      method,
      body: body ? JSON.stringify(body) : undefined,
    });
    return (await response.json()) as T;
  };

  it("answers the offboarding views from test data", async () => {
    const map = await call<{ nodes: unknown[]; edges: unknown[] }>(`${offboarding}/team-map`);
    const contacts = await call<{ links: unknown[] }[]>(`${offboarding}/contacts`);

    expect(map.nodes.length).toBeGreaterThan(0);
    expect(map.edges.length).toBeGreaterThan(0);
    expect(contacts.every((c) => c.links.length > 0)).toBe(true);
  });

  it("marks, changes and removes a departure", async () => {
    const url = `${offboarding}/departures`;
    const list = () => call<{ id: string; step: string; lastDay: string }[]>(url);

    await call(url, "POST", { memberId: "mara", lastDay: "2027-03-01" });
    await call(`${url}/d-mara`, "PATCH", { step: "INTERVIEW_READY" });
    await call(`${url}/d-mara`, "PATCH", { lastDay: "2027-04-01" });
    expect((await list()).find((d) => d.id === "d-mara")).toMatchObject({
      step: "INTERVIEW_READY",
      lastDay: "2027-04-01",
    });

    await call(`${url}/d-mara`, "DELETE");
    expect((await list()).some((d) => d.id === "d-mara")).toBe(false);
  });

  it("runs the scripted interview", async () => {
    await call(`${interview}/sessions`, "POST");
    const first = await window.fetch(`${interview}/sessions/demo-session/messages`, {
      method: "POST",
      body: JSON.stringify({ content: "Because of the bank" }),
    });
    const second = await window.fetch(`${interview}/sessions/demo-session/messages`, {
      method: "POST",
      body: JSON.stringify({ content: "Yes" }),
    });

    expect(await first.text()).toContain('"type":"done"');
    expect(await second.text()).toContain("record_answer");
    const ended = await call<{ status: string; answers: unknown[] }>(
      `${interview}/sessions/demo-session/end`,
      "POST",
    );
    expect(ended).toMatchObject({ status: "ENDED" });
    expect(ended.answers).toHaveLength(1);
  });

  it("answers 404 where it has no test data", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const response = await window.fetch(new URL("http://localhost/api/v1/nothing"));

    expect(response.status).toBe(404);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
