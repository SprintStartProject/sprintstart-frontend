import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { TeamMap } from "../../../src/features/leaving/TeamMap";
import { BASE, teamMap } from "../features/leaving/fixtures";
import { server } from "../setup/vitest.setup";

vi.mock("../../../src/features/projects/useProjectContext", () => ({
  useProjectContext: () => ({ selectedProjectId: "proj1" }),
}));

describe("TeamMap accessibility", () => {
  it("has no violations with a member selected", async () => {
    server.use(
      http.get(`${BASE}/team-map`, () => HttpResponse.json(teamMap())),
      http.get(`${BASE}/contacts`, () => HttpResponse.json([])),
    );

    const { baseElement } = render(
      <main>
        <TeamMap focusId={null} onFocus={vi.fn()} />
      </main>,
    );

    expect(await screen.findByRole("heading", { name: "Ada Lovelace" })).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});
