import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { InterviewPage } from "../../../../src/pages/InterviewPage";
import type { InterviewSession } from "../../../../src/services/interviewService";
import { server } from "../../setup/vitest.setup";

const BASE = "/api/v1/me/interview";

const session = (extra: Partial<InterviewSession> = {}): InterviewSession => ({
  id: "s1",
  status: "OPEN",
  messages: [{ id: "m0", role: "ASSISTANT", content: "Why 640?" }],
  answers: [],
  progress: { asked: 1, answered: 0, open: 2 },
  ...extra,
});

const events = (...list: object[]) =>
  new HttpResponse(list.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""), {
    headers: { "Content-Type": "text/event-stream" },
  });

function renderPage() {
  render(
    <MemoryRouter>
      <InterviewPage />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

const started = () =>
  server.use(
    http.get(BASE, () =>
      HttpResponse.json({ departureId: "d1", lastDay: "2027-01-31", session: null }),
    ),
    http.post(`${BASE}/sessions`, () => HttpResponse.json(session())),
  );

describe("InterviewPage", () => {
  it("says when there is no interview", async () => {
    server.use(http.get(BASE, () => new HttpResponse(null, { status: 404 })));

    renderPage();

    expect(await screen.findByText("No interview for you")).toBeInTheDocument();
  });

  it("says when the interview could not be loaded", async () => {
    server.use(http.get(BASE, () => new HttpResponse(null, { status: 500 })));

    renderPage();

    expect(await screen.findByText("The interview could not be loaded.")).toBeInTheDocument();
  });

  it("sends an answer and shows the stored reply and what was saved", async () => {
    started();
    const stored = session({
      messages: [
        ...session().messages,
        { id: "u1", role: "USER", content: "The bank times out" },
        { id: "m1", role: "ASSISTANT", content: "Saved." },
      ],
      answers: [
        {
          id: "a1",
          probeRef: "ExportJob.java:88",
          question: "Why?",
          answer: "Bank limit",
          confidence: "CONFIRMED",
        },
      ],
    });
    server.use(
      http.post(`${BASE}/sessions/s1/messages`, () =>
        events(
          { type: "tool_use", name: "record_answer" },
          { type: "token", content: "Saved." },
          { type: "done" },
        ),
      ),
      http.get(`${BASE}/sessions/s1`, () => HttpResponse.json(stored)),
    );
    const user = renderPage();

    const field = await screen.findByLabelText("Your answer");
    await user.type(field, "The bank times out{Enter}");

    expect(await screen.findByText("Bank limit")).toBeInTheDocument();
    expect(screen.getByText("The bank times out")).toBeInTheDocument();
    expect(field).toHaveValue("");
  });

  it("reports a reply that fails", async () => {
    started();
    server.use(
      http.post(`${BASE}/sessions/s1/messages`, () => new HttpResponse(null, { status: 500 })),
      http.get(`${BASE}/sessions/s1`, () => new HttpResponse(null, { status: 500 })),
    );
    const user = renderPage();

    await user.type(await screen.findByLabelText("Your answer"), "Hello");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("ends the interview", async () => {
    started();
    server.use(
      http.post(`${BASE}/sessions/s1/end`, () => HttpResponse.json(session({ status: "ENDED" }))),
    );
    const user = renderPage();

    await user.click(await screen.findByRole("button", { name: "End the interview" }));

    await waitFor(() =>
      expect(screen.getByText("The interview has ended. Thank you.")).toBeInTheDocument(),
    );
  });
});
