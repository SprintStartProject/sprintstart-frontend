import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { OffboardingPage } from "../../../src/pages/OffboardingPage";
import { server } from "../setup/vitest.setup";
import { hiro, sure } from "../features/departures/fixtures";

vi.mock("../../../src/features/projects/useProjectContext", () => ({
  useProjectContext: () => ({ selectedProjectId: "proj1" }),
}));

const base = "/api/v1/projects/proj1/offboarding";

function renderPage() {
  render(
    <MemoryRouter>
      <OffboardingPage />
    </MemoryRouter>,
  );
}

describe("OffboardingPage", () => {
  it("is one screen about who is leaving, without tabs", async () => {
    server.use(
      http.get(`${base}/departures`, () => HttpResponse.json([])),
      http.get(`${base}/identities/members`, () =>
        HttpResponse.json({ matched: 0, total: 0, members: [] }),
      ),
    );

    renderPage();

    expect(screen.getByRole("heading", { name: "Offboarding" })).toBeInTheDocument();
    expect(await screen.findByText("Nobody is leaving")).toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
  });

  it("shows how much of what a leaver knows is saved", async () => {
    server.use(
      http.get(`${base}/departures`, () => HttpResponse.json([hiro])),
      http.get(`${base}/departures/d1/knowledge`, () => HttpResponse.json({ lines: [sure] })),
      http.get(`${base}/identities/members`, () =>
        HttpResponse.json({ matched: 0, total: 0, members: [] }),
      ),
    );

    renderPage();

    expect(await screen.findByRole("img", { name: "1 of 1 lines answered" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Hiro Tanaka" })).toBeInTheDocument();
  });
});
