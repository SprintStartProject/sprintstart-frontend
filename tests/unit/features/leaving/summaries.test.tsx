import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { DashboardLeavingCard } from "../../../../src/features/leaving/DashboardLeavingCard";
import { formatDaysLeft } from "../../../../src/features/leaving/format";
import { HistoryPanel } from "../../../../src/features/leaving/HistoryPanel";
import type { Departure } from "../../../../src/services/departureService";
import { server } from "../../setup/vitest.setup";
import { BASE, departure } from "./fixtures";

vi.mock("../../../../src/features/projects/useProjectContext", () => ({
  useProjectContext: () => ({ selectedProjectId: "proj1" }),
}));

const done = departure({ id: "d2", displayName: "Felix Krause", step: "COMPLETE" });

function answer(departures: Departure[] | null) {
  server.use(
    http.get(`${BASE}/departures`, () =>
      departures ? HttpResponse.json(departures) : new HttpResponse(null, { status: 500 }),
    ),
  );
}

const renderCard = () =>
  render(
    <MemoryRouter>
      <DashboardLeavingCard />
    </MemoryRouter>,
  );

describe("HistoryPanel", () => {
  it("lists finished departures only", async () => {
    answer([departure(), done]);

    render(<HistoryPanel />);

    expect(await screen.findByText("Felix Krause")).toBeInTheDocument();
    expect(screen.queryByText("Ada Lovelace")).not.toBeInTheDocument();
  });

  it("says when nothing is finished", async () => {
    answer([departure()]);

    render(<HistoryPanel />);

    expect(await screen.findByText("No finished offboardings yet")).toBeInTheDocument();
  });

  it("says when the departures could not be loaded", async () => {
    answer(null);

    render(<HistoryPanel />);

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
  });
});

describe("DashboardLeavingCard", () => {
  it("lists who is leaving with their step", async () => {
    answer([departure(), done]);

    renderCard();

    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("1/4")).toBeInTheDocument();
    expect(screen.queryByText("Felix Krause")).not.toBeInTheDocument();
  });

  it("says when nobody is leaving", async () => {
    answer([]);

    renderCard();

    expect(await screen.findByText("Nobody is leaving.")).toBeInTheDocument();
  });

  it("says when the departures could not be loaded", async () => {
    answer(null);

    renderCard();

    expect(await screen.findByText("The departures could not be loaded.")).toBeInTheDocument();
  });
});

describe("formatDaysLeft", () => {
  it.each([
    [-1, "last day passed"],
    [0, "today"],
    [1, "1 day"],
    [5, "5 days"],
  ])("writes %i as %s", (days, text) => {
    expect(formatDaysLeft(days)).toBe(text);
  });
});
