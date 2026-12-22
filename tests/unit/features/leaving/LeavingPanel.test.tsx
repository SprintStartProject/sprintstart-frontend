import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { LeavingPanel } from "../../../../src/features/leaving/LeavingPanel";
import type { Departure } from "../../../../src/services/departureService";
import { server } from "../../setup/vitest.setup";
import { BASE, departure, teamMap } from "./fixtures";

vi.mock("../../../../src/features/projects/useProjectContext", () => ({
  useProjectContext: () => ({ selectedProjectId: "proj1" }),
}));

function renderPanel(departures: Departure[] = [departure()]) {
  const sent: { method: string; body: unknown }[] = [];
  const record = async ({ request }: { request: Request }) => {
    const text = await request.text();
    sent.push({ method: request.method, body: text ? JSON.parse(text) : null });
    return HttpResponse.json(departure());
  };
  server.use(
    http.get(`${BASE}/departures`, () => HttpResponse.json(departures)),
    http.get(`${BASE}/team-map`, () => HttpResponse.json(teamMap())),
    http.post(`${BASE}/departures`, record),
    http.patch(`${BASE}/departures/d1`, record),
    http.delete(`${BASE}/departures/d1`, record),
  );
  const onShowInMap = vi.fn();
  render(<LeavingPanel onShowInMap={onShowInMap} />);
  return { user: userEvent.setup(), sent, onShowInMap };
}

const heading = () => screen.findByRole("heading", { name: "Ada Lovelace" });

describe("LeavingPanel", () => {
  it("lists who is leaving but not who has left", async () => {
    renderPanel([
      departure(),
      departure({ id: "d2", memberId: "ben", displayName: "Ben Franklin", step: "COMPLETE" }),
    ]);

    expect(await heading()).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Ben Franklin" })).not.toBeInTheDocument();
  });

  it("says when nobody is leaving", async () => {
    renderPanel([]);

    expect(await screen.findByText("Nobody is leaving")).toBeInTheDocument();
  });

  it("says when the departures could not be loaded", async () => {
    server.use(
      http.get(`${BASE}/departures`, () => new HttpResponse(null, { status: 500 })),
      http.get(`${BASE}/team-map`, () => HttpResponse.json(teamMap())),
    );

    render(<LeavingPanel onShowInMap={vi.fn()} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
  });

  it("advances to the next step", async () => {
    const { user, sent } = renderPanel();
    await heading();

    await user.click(screen.getByRole("button", { name: "Next step" }));

    await waitFor(() =>
      expect(sent).toEqual([{ method: "PATCH", body: { step: "INTERVIEW_READY" } }]),
    );
  });

  it("reports a step that could not be changed", async () => {
    const { user } = renderPanel();
    server.use(http.patch(`${BASE}/departures/d1`, () => new HttpResponse(null, { status: 500 })));
    await heading();

    await user.click(screen.getByRole("button", { name: "Next step" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The step could not be changed.");
  });

  it("changes the last day", async () => {
    const { user, sent } = renderPanel();
    await heading();

    await user.click(screen.getByRole("button", { name: /Change the last day/ }));
    const field = screen.getByLabelText("Last day of Ada Lovelace");
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: "2027-02-28" } });
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(sent).toEqual([{ method: "PATCH", body: { lastDay: "2027-02-28" } }]),
    );
    expect(await screen.findByRole("button", { name: /Change the last day/ })).toBeInTheDocument();
  });

  it("keeps the date field open when saving fails, and closes it on cancel", async () => {
    const { user } = renderPanel();
    server.use(http.patch(`${BASE}/departures/d1`, () => new HttpResponse(null, { status: 500 })));
    await heading();

    await user.click(screen.getByRole("button", { name: /Change the last day/ }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The last day could not be");
    expect(screen.getByLabelText("Last day of Ada Lovelace")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("Last day of Ada Lovelace")).not.toBeInTheDocument();
  });

  it("removes a marking after asking", async () => {
    const { user, sent } = renderPanel();
    await heading();

    await user.click(screen.getByRole("button", { name: "Remove marking" }));
    const dialog = screen.getByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(sent).toEqual([{ method: "DELETE", body: null }]));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("says why a marking could not be removed", async () => {
    const { user } = renderPanel();
    server.use(
      http.delete(`${BASE}/departures/d1`, () =>
        HttpResponse.json({ message: "The interview has been started." }, { status: 409 }),
      ),
    );
    await heading();

    await user.click(screen.getByRole("button", { name: "Remove marking" }));
    const dialog = screen.getByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    expect(await within(dialog).findByText("The interview has been started.")).toBeInTheDocument();
  });

  it("marks a member found by search", async () => {
    const { user, sent } = renderPanel();
    await heading();

    await user.click(screen.getByRole("button", { name: "Someone is leaving" }));
    expect(screen.getByLabelText("Search members")).toHaveFocus();
    // Ada is already marked, so she is not offered again.
    const form = screen.getByRole("dialog", { name: "Mark someone as leaving" });
    expect(within(form).queryByText("Ada Lovelace")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Search members"), "zzz");
    expect(within(form).getByText("Nobody found")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Search members"));
    await user.type(screen.getByLabelText("Search members"), "ben");
    await user.click(within(form).getByRole("button", { name: /Ben Franklin/ }));
    fireEvent.change(within(form).getByLabelText("Last day"), {
      target: { value: "2099-01-31" },
    });
    await user.click(within(form).getByRole("button", { name: "Mark as leaving" }));

    await waitFor(() =>
      expect(sent).toEqual([{ method: "POST", body: { memberId: "ben", lastDay: "2099-01-31" } }]),
    );
  });

  it("keeps the form open when marking fails, and closes it on cancel", async () => {
    const { user } = renderPanel();
    server.use(http.post(`${BASE}/departures`, () => new HttpResponse(null, { status: 500 })));
    await heading();

    await user.click(screen.getByRole("button", { name: "Someone is leaving" }));
    const form = screen.getByRole("dialog", { name: "Mark someone as leaving" });
    await user.click(await within(form).findByRole("button", { name: /Ben Franklin/ }));
    fireEvent.change(within(form).getByLabelText("Last day"), {
      target: { value: "2099-01-31" },
    });
    await user.click(within(form).getByRole("button", { name: "Mark as leaving" }));

    expect(await within(form).findByRole("alert")).toBeInTheDocument();
    await user.click(within(form).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("tells about a leaver and shows them in the map", async () => {
    const { user, onShowInMap } = renderPanel();
    await heading();

    await user.click(screen.getByRole("button", { name: "About Ada Lovelace" }));
    await user.click(screen.getByRole("button", { name: "Show in team map" }));

    expect(onShowInMap).toHaveBeenCalledWith("ada");
  });
});
