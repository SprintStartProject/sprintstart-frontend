import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { OffboardingPage } from "../../../src/pages/OffboardingPage";
import {
  beyondCode,
  guess,
  hiro,
  member,
  open,
  sure,
  thinkSo,
} from "../features/departures/fixtures";
import { server } from "../setup/vitest.setup";

vi.mock("../../../src/features/projects/useProjectContext", () => ({
  useProjectContext: () => ({ selectedProjectId: "proj1" }),
}));

const base = "/api/v1/projects/proj1/offboarding";

function stub(lines: unknown[]) {
  server.use(
    http.get(`${base}/departures`, () => HttpResponse.json([hiro])),
    http.get(`${base}/departures/d1/knowledge`, () => HttpResponse.json({ lines })),
    http.get(`${base}/identities/members`, () =>
      HttpResponse.json({ matched: 1, total: 1, members: [member("m2", "Mara Lindqvist")] }),
    ),
  );
}

function renderPage() {
  return render(
    <MemoryRouter>
      <OffboardingPage />
    </MemoryRouter>,
  );
}

describe("OffboardingPage accessibility", () => {
  it("has no violations with a leaver who has not started", async () => {
    stub([]);
    const { baseElement } = renderPage();

    expect(await screen.findByText("Not started")).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it("has no violations with every kind of line open, and a face picked", async () => {
    stub([sure, thinkSo, guess, open, beyondCode]);
    const user = userEvent.setup();
    const { baseElement } = renderPage();

    await user.click(await screen.findByRole("button", { name: /Show the lines/ }));
    await user.click(await screen.findByRole("button", { name: /Mara Lindqvist/ }));

    expect(await axe(baseElement)).toHaveNoViolations();
  });
});
