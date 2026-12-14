import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeparturesPanel } from "../../../../src/features/departures";
import {
  departureService,
  type Departure,
  type DepartureAnswer,
} from "../../../../src/services/departureService";
import type { MemberMatch } from "../../../../src/services/offboardingTypes";

afterEach(() => vi.restoreAllMocks());

const hiro: Departure = {
  id: "d1",
  memberId: "m1",
  displayName: "Hiro Tanaka",
  lastDay: "2026-12-31",
  step: "KNOWLEDGE_ADDED",
  createdAt: "2026-12-14T09:00:00Z",
};

const answer: DepartureAnswer = {
  id: "a1",
  probeRef: "src/Retry.kt:12",
  question: "Why 7?",
  answer: "The provider allows seven",
  confidence: "sure",
  link: "https://github.com/acme/pay/blob/abc/src/Retry.kt#L12",
  recordedAt: "2026-12-14T09:05:00Z",
};

function member(id: string, name: string): MemberMatch {
  return {
    member: id,
    displayName: name,
    githubLogin: null,
    matched: true,
    identities: [],
    suggestions: [],
  };
}

const MEMBERS = [member("m1", "Hiro Tanaka"), member("m2", "Mara Lindqvist")];

describe("DeparturesPanel", () => {
  it("says so when nobody is leaving", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([]);

    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);

    expect(await screen.findByText("Nobody is leaving")).toBeInTheDocument();
  });

  it("lists a departure with its step and offers only members who are not leaving yet", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([hiro]);

    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);

    expect(await screen.findByText("Knowledge added")).toBeInTheDocument();
    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["Who is leaving?", "Mara Lindqvist"]);
  });

  it("marks the chosen member with the chosen day", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([]);
    const mark = vi.spyOn(departureService, "mark").mockResolvedValue(hiro);
    const user = userEvent.setup();
    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);
    await screen.findByText("Nobody is leaving");

    await user.selectOptions(screen.getByLabelText("Member"), "m2");
    await user.type(screen.getByLabelText("Last day"), "2027-01-15");
    await user.click(screen.getByRole("button", { name: "Mark as leaving" }));

    await waitFor(() => expect(mark).toHaveBeenCalledWith("p1", "m2", "2027-01-15"));
  });

  it("cannot mark anybody before a member and a day are chosen", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([]);
    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);
    await screen.findByText("Nobody is leaving");

    expect(screen.getByRole("button", { name: "Mark as leaving" })).toBeDisabled();
  });

  it("tells the manager when marking failed", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([]);
    vi.spyOn(departureService, "mark").mockRejectedValue(new Error("conflict"));
    const user = userEvent.setup();
    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);
    await screen.findByText("Nobody is leaving");

    await user.selectOptions(screen.getByLabelText("Member"), "m2");
    await user.type(screen.getByLabelText("Last day"), "2027-01-15");
    await user.click(screen.getByRole("button", { name: "Mark as leaving" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be marked");
  });

  it("shows what the leaver confirmed, linked to the line, once opened", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
    const answers = vi.spyOn(departureService, "answers").mockResolvedValue([answer]);
    const user = userEvent.setup();
    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);
    expect(answers).not.toHaveBeenCalled();

    await user.click(await screen.findByRole("button", { name: /Hiro Tanaka/ }));

    expect(await screen.findByText("The provider allows seven")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retry.kt:12" })).toHaveAttribute("href", answer.link);
    expect(answers).toHaveBeenCalledWith("p1", "d1");
  });

  it("says so when nothing was confirmed yet", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
    vi.spyOn(departureService, "answers").mockResolvedValue([]);
    const user = userEvent.setup();
    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);

    await user.click(await screen.findByRole("button", { name: /Hiro Tanaka/ }));

    expect(await screen.findByText("Nothing confirmed yet.")).toBeInTheDocument();
  });

  it("says so when the answers could not be loaded", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
    vi.spyOn(departureService, "answers").mockRejectedValue(new Error("boom"));
    const user = userEvent.setup();
    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);

    await user.click(await screen.findByRole("button", { name: /Hiro Tanaka/ }));

    expect(await screen.findByText("The answers could not be loaded.")).toBeInTheDocument();
  });

  it("shows the last day and names each step in words", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([
      { ...hiro, id: "d1", step: "MARKED" },
      { ...hiro, id: "d2", memberId: "m3", displayName: "B", step: "INTERVIEW_READY" },
      { ...hiro, id: "d3", memberId: "m4", displayName: "C", step: "COMPLETE" },
    ]);

    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);

    expect(await screen.findByText("Marked as leaving")).toBeInTheDocument();
    expect(screen.getByText("Interview ready")).toBeInTheDocument();
    expect(screen.getByText("Complete")).toBeInTheDocument();
    expect(screen.getAllByText("Last day 2026-12-31")).toHaveLength(3);
  });

  it("closes an opened departure again", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
    vi.spyOn(departureService, "answers").mockResolvedValue([answer]);
    const user = userEvent.setup();
    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);
    const row = await screen.findByRole("button", { name: /Hiro Tanaka/ });
    expect(row).toHaveAttribute("aria-expanded", "false");

    await user.click(row);
    expect(row).toHaveAttribute("aria-expanded", "true");
    await screen.findByText("The provider allows seven");
    await user.click(row);

    expect(row).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("The provider allows seven")).not.toBeInTheDocument();
  });

  it("empties the form after marking, and shows no empty state once somebody is leaving", async () => {
    const list = vi.spyOn(departureService, "list").mockResolvedValueOnce([]);
    vi.spyOn(departureService, "mark").mockResolvedValue(hiro);
    const user = userEvent.setup();
    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);
    await screen.findByText("Nobody is leaving");
    list.mockResolvedValue([hiro]);

    await user.selectOptions(screen.getByLabelText("Member"), "m2");
    await user.type(screen.getByLabelText("Last day"), "2027-01-15");
    await user.click(screen.getByRole("button", { name: "Mark as leaving" }));

    expect(await screen.findByText("Knowledge added")).toBeInTheDocument();
    expect(screen.queryByText("Nobody is leaving")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Member")).toHaveValue("");
    expect(screen.getByLabelText("Last day")).toHaveValue("");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("needs both a member and a day before it can mark", async () => {
    vi.spyOn(departureService, "list").mockResolvedValue([]);
    const user = userEvent.setup();
    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);
    await screen.findByText("Nobody is leaving");
    const mark = screen.getByRole("button", { name: "Mark as leaving" });

    await user.selectOptions(screen.getByLabelText("Member"), "m2");
    expect(mark).toBeDisabled();
    await user.type(screen.getByLabelText("Last day"), "2027-01-15");
    expect(mark).toBeEnabled();
  });

  it("says so when the departures could not be loaded, and not that nobody is leaving", async () => {
    vi.spyOn(departureService, "list").mockRejectedValue(new Error("boom"));

    render(<DeparturesPanel projectId="p1" members={MEMBERS} />);

    expect(await screen.findByText("The departures could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText("Nobody is leaving")).not.toBeInTheDocument();
  });

  it("asks for nothing while no project is selected", () => {
    const list = vi.spyOn(departureService, "list").mockResolvedValue([]);

    render(<DeparturesPanel projectId="" members={MEMBERS} />);

    expect(list).not.toHaveBeenCalled();
  });

  describe("changing a departure", () => {
    async function openHiro() {
      vi.spyOn(departureService, "answers").mockResolvedValue([]);
      const user = userEvent.setup();
      render(<DeparturesPanel projectId="p1" members={MEMBERS} />);
      await user.click(await screen.findByRole("button", { name: /Hiro Tanaka/ }));
      return user;
    }

    it("offers every step in words, at the departure's own step", async () => {
      vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
      await openHiro();

      const step = screen.getByLabelText("Step of Hiro Tanaka");
      expect(step).toHaveValue("KNOWLEDGE_ADDED");
      expect(
        within(step)
          .getAllByRole("option")
          .map((o) => o.textContent),
      ).toEqual(["Marked as leaving", "Interview ready", "Knowledge added", "Complete"]);
    });

    it("cannot save before anything is changed", async () => {
      vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
      await openHiro();

      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    });

    it("saves the new step and day, then loads the list again", async () => {
      const list = vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
      const update = vi.spyOn(departureService, "update").mockResolvedValue(hiro);
      const user = await openHiro();

      await user.selectOptions(screen.getByLabelText("Step of Hiro Tanaka"), "COMPLETE");
      fireEvent.change(screen.getByLabelText("Last day of Hiro Tanaka"), {
        target: { value: "2027-02-01" },
      });
      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() =>
        expect(update).toHaveBeenCalledWith("p1", "d1", {
          lastDay: "2027-02-01",
          step: "COMPLETE",
        }),
      );
      await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    });

    it("cannot save without a day", async () => {
      vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
      await openHiro();

      fireEvent.change(screen.getByLabelText("Last day of Hiro Tanaka"), { target: { value: "" } });
      await userEvent.selectOptions(screen.getByLabelText("Step of Hiro Tanaka"), "COMPLETE");

      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    });

    it("tells the manager when saving failed", async () => {
      vi.spyOn(departureService, "list").mockResolvedValue([hiro]);
      vi.spyOn(departureService, "update").mockRejectedValue(new Error("boom"));
      const user = await openHiro();

      await user.selectOptions(screen.getByLabelText("Step of Hiro Tanaka"), "COMPLETE");
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(await screen.findByRole("alert")).toHaveTextContent("could not be saved");
    });
  });
});
