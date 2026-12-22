import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { TeamMap } from "../../../../src/features/leaving/TeamMap";
import type { TeamMap as TeamMapData } from "../../../../src/services/teamMapTypes";
import { server } from "../../setup/vitest.setup";
import { BASE, edge, member, teamMap } from "./fixtures";

vi.mock("../../../../src/features/projects/useProjectContext", () => ({
  useProjectContext: () => ({ selectedProjectId: "proj1" }),
}));

function Harness() {
  const [focusId, setFocusId] = useState<string | null>(null);
  return <TeamMap focusId={focusId} onFocus={setFocusId} />;
}

function renderMap(data: TeamMapData = teamMap()) {
  server.use(
    http.get(`${BASE}/team-map`, () => HttpResponse.json(data)),
    http.get(`${BASE}/contacts`, () => HttpResponse.json([])),
  );
  render(<Harness />);
  return userEvent.setup();
}

const details = () => screen.getByRole("complementary");
const map = () => screen.getByRole("group", { name: "Relationship map" });
const node = (name: RegExp) => within(map()).getByRole("button", { name });

describe("TeamMap", () => {
  it("starts on the leaver and says who they share knowledge with", async () => {
    renderMap();

    expect(await screen.findByRole("heading", { name: "Ada Lovelace" })).toBeInTheDocument();
    expect(within(details()).getByRole("button", { name: /Ben Franklin/ })).toBeEnabled();
    expect(within(details()).getByText(/Knows 4 files, 1 of them/)).toBeInTheDocument();
    expect(within(details()).getByText(/2 identities in the sources/)).toBeInTheDocument();
  });

  it("selects a member by click and by keyboard", async () => {
    const user = renderMap();
    await screen.findByRole("heading", { name: "Ada Lovelace" });

    await user.click(node(/Ben Franklin/));
    expect(screen.getByRole("heading", { name: "Ben Franklin" })).toBeInTheDocument();

    node(/Cleo Young/).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { name: "Cleo Young" })).toBeInTheDocument();
    expect(within(details()).getByText("Nobody yet.")).toBeInTheDocument();
    expect(within(details()).getByText(/No traces/)).toBeInTheDocument();
  });

  it("selects a member from the list and leaves outside contacts as pictures", async () => {
    const user = renderMap();
    await screen.findByRole("heading", { name: "Ada Lovelace" });

    await user.click(within(details()).getByRole("button", { name: /Ben Franklin/ }));

    expect(within(details()).getByRole("button", { name: /Nordbank/ })).toBeDisabled();
    expect(within(map()).getByRole("img", { name: /Nordbank/ })).toBeInTheDocument();
  });

  it("shows only outside contact in the external view", async () => {
    const user = renderMap();
    await screen.findByRole("heading", { name: "Ada Lovelace" });

    await user.click(screen.getByRole("button", { name: "External" }));

    expect(screen.getByRole("heading", { name: "Ben Franklin" })).toBeInTheDocument();
    expect(within(map()).queryByRole("button", { name: /Ada Lovelace/ })).not.toBeInTheDocument();
    expect(within(details()).queryByRole("button", { name: /Ada Lovelace/ })).toBeNull();
    expect(within(details()).getByRole("button", { name: /Nordbank/ })).toBeInTheDocument();
  });

  it("says when no member knows any contact", async () => {
    const user = renderMap(teamMap({ edges: [] }));
    await screen.findByRole("heading", { name: "Ada Lovelace" });

    await user.click(screen.getByRole("button", { name: "External" }));

    expect(screen.getByRole("heading", { name: "No external contact yet" })).toBeInTheDocument();
  });

  it("highlights a large team's links without centring on the selection", async () => {
    const nodes = Array.from({ length: 14 }, (_, i) => member(`m${i}`, `Person ${i}`));
    const user = renderMap(teamMap({ nodes, edges: [edge("m0", "m1", 1)], unlinkedIdentities: 0 }));

    expect(await screen.findByText(/highlight their links/)).toBeInTheDocument();
    const before = node(/Person 5/).getAttribute("transform");
    await user.click(node(/Person 5/));
    expect(node(/Person 5/).getAttribute("transform")).toBe(before);
    expect(screen.queryByRole("group", { name: "Team map filter" })).not.toBeInTheDocument();
  });

  it("says when the project has no members", async () => {
    renderMap(teamMap({ nodes: [], edges: [] }));

    expect(await screen.findByText("This project has no members yet.")).toBeInTheDocument();
  });

  it("says when the map could not be loaded", async () => {
    server.use(http.get(`${BASE}/team-map`, () => new HttpResponse(null, { status: 500 })));

    render(<Harness />);

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
  });
});
