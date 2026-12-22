import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";
import { OffboardingPage } from "../../../src/pages/OffboardingPage";
import { server } from "../setup/vitest.setup";

vi.mock("../../../src/features/projects/useProjectContext", () => ({
  useProjectContext: () => ({ selectedProjectId: "proj1" }),
}));

const map = {
  asOf: "2026-11-20T12:00:00Z",
  settings: {
    halfLifeDays: 152,
    inactiveAfterDays: 365,
    authorThreshold: 0.75,
    knowledgeWeight: 0.7,
    activityWeight: 0.3,
    name: "default",
    sourceWeights: { commits: 1, reviews: 0.5 },
  },
  departing: ["ada"],
  unknownDeparting: ["typo@x.org"],
  summary: { files: 6, orphaned: 1, hoarded: 1, alreadyOrphaned: 0, listed: 2 },
  files: [
    {
      repository: "github:acme/app",
      path: "src/Engine.kt",
      level: "ORPHANED",
      score: 0.9,
      departingShare: 1,
      sourceBreakdown: { commits: 1, reviews: 0.5 },
      recentActivity: 0.5,
      fragmentation: 0,
      remainingKnowers: [],
      lastChangedAt: "2026-11-01T00:00:00Z",
    },
    {
      repository: "github:acme/app",
      path: "src/Util.kt",
      level: "HOARDED",
      score: 0.4,
      departingShare: 0.5,
      sourceBreakdown: { commits: 0.5 },
      recentActivity: 0.2,
      fragmentation: 0.5,
      remainingKnowers: ["ben"],
      lastChangedAt: "2026-10-01T00:00:00Z",
    },
  ],
};

const members = {
  matched: 2,
  total: 3,
  members: [
    {
      member: "u1",
      displayName: "Ada Lovelace",
      githubLogin: "ada-lovelace",
      matched: true,
      identities: [
        {
          identity: "ada-lovelace",
          person: "ada-lovelace",
          touches: { commits: 4 },
          lastSeenAt: "x",
        },
      ],
      suggestions: [],
    },
    {
      member: "u2",
      displayName: "Ben Franklin",
      githubLogin: null,
      matched: true,
      identities: [
        {
          identity: "ben@example.com",
          person: "ben@example.com",
          touches: { commits: 2 },
          lastSeenAt: "x",
        },
      ],
      suggestions: [],
    },
    {
      member: "u3",
      displayName: "Newcomer",
      githubLogin: "newcomer",
      matched: false,
      identities: [],
      suggestions: [],
    },
  ],
};

const membersEndpoint = () => [
  http.get("/api/v1/projects/proj1/offboarding/identities/members", () =>
    HttpResponse.json(members),
  ),
  http.get("/api/v1/projects/proj1/offboarding/departures", () => HttpResponse.json([])),
  http.get("/api/v1/projects/proj1/offboarding/team-map", () =>
    HttpResponse.json({ asOf: "", nodes: [], edges: [], unlinkedIdentities: 0 }),
  ),
];

describe("OffboardingPage accessibility", () => {
  it("has no violations before a departure is named", async () => {
    server.use(...membersEndpoint());
    const { baseElement } = render(
      <MemoryRouter>
        <OffboardingPage />
      </MemoryRouter>,
    );

    await userEvent.setup().click(screen.getByRole("button", { name: "Ranking" }));
    expect(await screen.findByLabelText(/Ada Lovelace/)).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it("has no violations with a ranking, a warning and a validation message", async () => {
    server.use(
      ...membersEndpoint(),
      http.get("/api/v1/projects/proj1/offboarding/risk", () => HttpResponse.json(map)),
    );
    const user = userEvent.setup();
    const { baseElement } = render(
      <MemoryRouter>
        <OffboardingPage />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Ranking" }));
    await user.click(screen.getByRole("button", { name: "Rank files" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await user.click(await screen.findByLabelText(/Ada Lovelace/));
    await user.click(screen.getByRole("button", { name: "Rank files" }));
    expect(await screen.findByText("src/Engine.kt")).toBeInTheDocument();

    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it("has no violations on the departures it opens with", async () => {
    server.use(...membersEndpoint());
    const { baseElement } = render(
      <MemoryRouter>
        <OffboardingPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Nobody is leaving")).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});
