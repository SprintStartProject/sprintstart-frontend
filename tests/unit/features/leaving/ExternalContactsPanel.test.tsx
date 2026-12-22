import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { ExternalContactsPanel } from "../../../../src/features/leaving/ExternalContactsPanel";
import type { ExternalContact } from "../../../../src/services/teamMapTypes";
import { server } from "../../setup/vitest.setup";
import { BASE } from "./fixtures";

const bank: ExternalContact = {
  id: "c1",
  name: "Nordbank",
  person: "A. Becker",
  topic: "Payouts",
  links: [{ memberId: "ada", memberName: "Ada Lovelace", strength: 3 }],
};

const members = [
  { id: "ada", name: "Ada Lovelace" },
  { id: "ben", name: "Ben Franklin" },
];

function renderPanel(contacts: ExternalContact[] = [bank]) {
  const sent: { method: string; body: unknown }[] = [];
  const record = async ({ request }: { request: Request }) => {
    const text = await request.text();
    sent.push({ method: request.method, body: text ? JSON.parse(text) : null });
    return HttpResponse.json(bank);
  };
  server.use(
    http.get(`${BASE}/contacts`, () => HttpResponse.json(contacts)),
    http.post(`${BASE}/contacts`, record),
    http.put(`${BASE}/contacts/c1`, record),
    http.delete(`${BASE}/contacts/c1`, record),
  );
  render(<ExternalContactsPanel projectId="proj1" members={members} />);
  return { user: userEvent.setup(), sent };
}

describe("ExternalContactsPanel", () => {
  it("lists a contact with who knows it", async () => {
    renderPanel();

    expect(
      await screen.findByText("A. Becker · Payouts — known by Ada Lovelace"),
    ).toBeInTheDocument();
  });

  it("adds a contact and who knows it", async () => {
    const { user, sent } = renderPanel([]);
    await screen.findByText("No external contacts yet.");

    await user.click(screen.getByRole("button", { name: "Add contact" }));
    const name = screen.getByLabelText(/Company or name/);
    expect(name).toHaveFocus();
    await user.type(name, "Paynova");
    await user.type(screen.getByLabelText(/Contact person/), "K. Moreau");
    await user.type(screen.getByLabelText(/Topic/), "Support");
    await user.click(screen.getByRole("checkbox", { name: "Ben Franklin" }));
    await user.selectOptions(screen.getByRole("combobox"), "1");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(sent).toEqual([
        {
          method: "POST",
          body: {
            name: "Paynova",
            person: "K. Moreau",
            topic: "Support",
            links: [{ memberId: "ben", strength: 1 }],
          },
        },
      ]),
    );
  });

  it("changes a contact", async () => {
    const { user, sent } = renderPanel();

    await user.click(await screen.findByRole("button", { name: "Edit" }));
    await user.click(screen.getByRole("checkbox", { name: "Ada Lovelace" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(sent).toEqual([
        {
          method: "PUT",
          body: { name: "Nordbank", person: "A. Becker", topic: "Payouts", links: [] },
        },
      ]),
    );
  });

  it("removes a contact", async () => {
    const { user, sent } = renderPanel();

    await user.click(await screen.findByRole("button", { name: "Remove" }));

    await waitFor(() => expect(sent).toEqual([{ method: "DELETE", body: null }]));
  });

  it("keeps the form open when saving fails, and closes it on cancel", async () => {
    const { user } = renderPanel();
    server.use(http.put(`${BASE}/contacts/c1`, () => new HttpResponse(null, { status: 500 })));

    await user.click(await screen.findByRole("button", { name: "Edit" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be saved");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Add contact" })).toBeInTheDocument();
  });

  it("says when the contacts could not be loaded", async () => {
    server.use(http.get(`${BASE}/contacts`, () => new HttpResponse(null, { status: 500 })));

    render(<ExternalContactsPanel projectId="proj1" members={members} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
  });
});
