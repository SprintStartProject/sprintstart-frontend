import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InterviewPage } from "../../../../src/pages/InterviewPage";
import { interviewService } from "../../../../src/services/interviewService";
import { mine, session } from "./fixtures";

vi.mock("../../../../src/context/useAuth", () => ({
  useAuth: () => ({
    profile: { id: "u1", firstName: "Test", lastName: "User", profileIcon: null },
  }),
}));

afterEach(() => vi.restoreAllMocks());

describe("InterviewPage", () => {
  it("shows a loading note first", async () => {
    let load: (value: null) => void = () => {};
    vi.spyOn(interviewService, "getMine").mockReturnValue(
      new Promise((resolve) => {
        load = resolve;
      }),
    );

    render(<InterviewPage />);

    expect(screen.getByText("Loading…")).toBeInTheDocument();
    load(null);
    expect(await screen.findByText("No interview for you")).toBeInTheDocument();
  });

  it("tells somebody who is not leaving that there is no interview", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(null);

    render(<InterviewPage />);

    expect(await screen.findByText("No interview for you")).toBeInTheDocument();
    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
  });

  it("says so when the interview could not be loaded", async () => {
    vi.spyOn(interviewService, "getMine").mockRejectedValue(new Error("boom"));

    render(<InterviewPage />);

    expect(await screen.findByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByText("The interview could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText("No interview for you")).not.toBeInTheDocument();
  });

  it("shows the chat for a leaver", async () => {
    vi.spyOn(interviewService, "getMine").mockResolvedValue(mine({ session: session() }));

    render(<InterviewPage />);

    expect(await screen.findByLabelText("Your answer")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Your exit interview" })).toBeInTheDocument();
    expect(screen.queryByText("No interview for you")).not.toBeInTheDocument();
  });
});
