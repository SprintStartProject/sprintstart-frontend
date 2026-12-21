import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeparturesPanel } from "../../../../src/features/departures";
import { departureService, type KnowledgeLine } from "../../../../src/services/departureService";
import { beyondCode, guess, hiro, MEMBERS, open, proposed, sure, thinkSo } from "./fixtures";

afterEach(() => vi.restoreAllMocks());

function leaving(lines: KnowledgeLine[], daysLeft = 17) {
  vi.spyOn(departureService, "list").mockResolvedValue([{ ...hiro, daysLeft }]);
  vi.spyOn(departureService, "knowledge").mockResolvedValue({ lines });
}

function renderPanel() {
  render(<DeparturesPanel projectId="p1" members={MEMBERS} />);
  return userEvent.setup();
}

describe("DeparturesPanel: who is leaving", () => {
  it("says so when nobody is leaving", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([]);

    renderPanel();

    expect(await screen.findByText("Nobody is leaving")).toBeInTheDocument();
  });

  it("offers only the members who are not leaving yet, as faces to pick from", async () => {
    leaving([]);

    renderPanel();

    await screen.findByRole("heading", { name: "Hiro Tanaka" });
    const faces = within(screen.getByRole("list", { name: "Who is leaving?" }));
    expect(faces.getAllByRole("button").map((b) => b.textContent)).toEqual(["Mara Lindqvist"]);
  });

  it("asks for a last day only once a face is picked, and marks the member with it", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([]);
    const mark = vi.spyOn(departureService, "mark").mockResolvedValue(hiro);
    const user = renderPanel();
    await screen.findByText("Nobody is leaving");
    expect(screen.queryByLabelText("Last day")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Mara Lindqvist/ }));
    expect(screen.getByRole("button", { name: "Mark as leaving" })).toBeDisabled();
    await user.type(screen.getByLabelText("Last day"), "2027-01-15");
    await user.click(screen.getByRole("button", { name: "Mark as leaving" }));

    await waitFor(() => expect(mark).toHaveBeenCalledWith("p1", "m2", "2027-01-15"));
    await waitFor(() => expect(screen.queryByLabelText("Last day")).not.toBeInTheDocument());
  });

  it("takes a picked face back when it is clicked again", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([]);
    const user = renderPanel();
    await screen.findByText("Nobody is leaving");
    const face = screen.getByRole("button", { name: /Mara Lindqvist/ });

    await user.click(face);
    expect(face).toHaveAttribute("aria-pressed", "true");
    await user.click(face);

    expect(face).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByLabelText("Last day")).not.toBeInTheDocument();
  });

  it("tells the manager when marking failed", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([]);
    vi.spyOn(departureService, "mark").mockRejectedValue(new Error("conflict"));
    const user = renderPanel();
    await screen.findByText("Nobody is leaving");

    await user.click(screen.getByRole("button", { name: /Mara Lindqvist/ }));
    await user.type(screen.getByLabelText("Last day"), "2027-01-15");
    await user.click(screen.getByRole("button", { name: "Mark as leaving" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be marked");
  });

  it("says so when the departures could not be loaded", async () => {
    vi.spyOn(departureService, "list").mockRejectedValue(new Error("boom"));

    renderPanel();

    expect(await screen.findByText("The departures could not be loaded.")).toBeInTheDocument();
  });
});

describe("DeparturesPanel: how much is taken", () => {
  it("shows the lines answered of all lines, and a count per colour", async () => {
    leaving([sure, thinkSo, guess, open]);

    renderPanel();

    expect(await screen.findByRole("img", { name: "3 of 4 lines answered" })).toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeInTheDocument();
    const counts = screen.getAllByRole("listitem").filter((li) => li.title !== "");
    expect(counts.map((li) => `${li.title}:${li.textContent}`)).toEqual(
      expect.arrayContaining(["Sure:1Sure", "Think so:1Think so", "Guess:1Guess", "Open:1Open"]),
    );
  });

  it("writes out what each count is, so nobody has to hover to learn the colours", async () => {
    leaving([sure, open]);

    renderPanel();

    await screen.findByRole("img", { name: "1 of 2 lines answered" });
    for (const label of ["Sure", "Open"]) {
      expect(screen.getByText(label)).not.toHaveClass("sr-only");
    }
  });

  it("marks each line of the strip by how sure the leaver was, or open", async () => {
    leaving([sure, thinkSo, open]);

    renderPanel();

    const strip = within(await screen.findByRole("list", { name: "Lines" }));
    expect(strip.getAllByRole("listitem").map((s) => s.getAttribute("aria-label"))).toEqual([
      "Retry.kt:12, Sure",
      "Job.kt:88, Think so",
      "Pay.kt:5, Open",
    ]);
  });

  it("counts what the leaver told beyond the code apart from the lines", async () => {
    leaving([sure, beyondCode]);

    renderPanel();

    expect(await screen.findByRole("img", { name: "1 of 1 lines answered" })).toBeInTheDocument();
    expect(screen.getByTitle("Not in the code")).toHaveTextContent("1");
  });

  it("says the interview is not started while no line was handed out", async () => {
    leaving([]);

    renderPanel();

    expect(await screen.findByText("Not started")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "0 of 0 lines answered" })).toBeInTheDocument();
  });

  it("says done once every line is answered", async () => {
    leaving([sure, thinkSo]);

    renderPanel();

    expect(await screen.findByText("Done")).toBeInTheDocument();
  });

  it("says so when the knowledge could not be loaded", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
    vi.spyOn(departureService, "knowledge").mockRejectedValue(new Error("boom"));

    renderPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
  });
});

describe("DeparturesPanel: what the leaver's agent answered", () => {
  it("does not count a proposed line as answered and says it waits for the leaver", async () => {
    leaving([sure, proposed, open]);

    renderPanel();

    expect(await screen.findByRole("img", { name: "1 of 3 lines answered" })).toBeInTheDocument();
    const strip = within(screen.getByRole("list", { name: "Lines" }));
    expect(strip.getAllByRole("listitem").map((s) => s.getAttribute("aria-label"))).toEqual([
      "Retry.kt:12, Sure",
      "Batch.kt:9, Waiting for the leaver",
      "Pay.kt:5, Open",
    ]);
    expect(screen.getByTitle("Waiting for the leaver")).toHaveTextContent("1");
  });

  it("shows no count for proposed lines when there are none", async () => {
    leaving([sure, open]);

    renderPanel();

    await screen.findByRole("img", { name: "1 of 2 lines answered" });
    expect(screen.queryByTitle("Waiting for the leaver")).not.toBeInTheDocument();
  });

  it("says the leaver is awaited once every open line was answered by their agent", async () => {
    leaving([sure, proposed]);

    renderPanel();

    expect(await screen.findAllByText("Waiting for the leaver")).not.toHaveLength(0);
    expect(screen.queryByText("Done")).not.toBeInTheDocument();
  });
});

describe("DeparturesPanel: how soon", () => {
  it.each([
    [3, "3 d", "bg-app-danger-bg"],
    [7, "7 d", "bg-app-danger-bg"],
    [8, "8 d", "bg-app-warning-bg"],
    [30, "30 d", "bg-app-warning-bg"],
    [31, "31 d", "bg-app-neutral-bg"],
  ])("colours %i days left by how urgent it is", async (days, text, background) => {
    leaving([], days);

    renderPanel();

    const chip = (await screen.findByText(text)).closest("span");
    expect(chip).toHaveClass(background);
    expect(chip).toHaveAttribute("title", "Last day 2026-12-31");
  });

  it("says left once the last day has passed", async () => {
    leaving([], -2);

    renderPanel();

    expect(await screen.findByText("Left")).toBeInTheDocument();
  });
});

describe("DeparturesPanel: the lines", () => {
  it("keeps the lines folded until they are asked for", async () => {
    leaving([sure, open]);
    const user = renderPanel();
    const toggle = await screen.findByRole("button", { name: "Show the lines of Hiro Tanaka" });
    expect(screen.queryByText("The provider allows seven")).not.toBeInTheDocument();

    await user.click(toggle);

    expect(screen.getByText("The provider allows seven")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide the lines of Hiro Tanaka" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("links an answered line to its place and shows the code of an open one", async () => {
    leaving([sure, open, beyondCode]);
    const user = renderPanel();
    await user.click(await screen.findByRole("button", { name: /Show the lines/ }));

    const list = within(screen.getAllByRole("list").at(-1) as HTMLElement);
    expect(list.getByRole("link", { name: "Retry.kt:12" })).toHaveAttribute("href", sure.link);
    expect(list.getByText("// do not reorder")).toBeInTheDocument();
    expect(list.getByText("Pay.kt:5")).toBeInTheDocument();
    expect(list.getByText("Whom do you call when the export fails?")).toBeInTheDocument();
    expect(list.getByText("The bank desk")).toBeInTheDocument();
  });

  it("offers nothing to fold while there are no lines", async () => {
    leaving([]);

    renderPanel();

    await screen.findByRole("heading", { name: "Hiro Tanaka" });
    expect(screen.queryByRole("button", { name: /the lines of/ })).not.toBeInTheDocument();
  });
});
