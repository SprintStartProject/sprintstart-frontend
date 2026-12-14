import { describe, expect, it } from "vitest";
import {
  placeLabel,
  shortenSourceLinks,
  sourceLinkLabel,
} from "../../../../src/features/interview/sourceLinks";

const LONG =
  "https://github.com/payments-bench/payments/blob/a81ebd0525d6a67009f12c841bfc78e4b011d5f1/settlement/src/test/kotlin/bench/SettlementEngineTest.kt#L57";

describe("sourceLinkLabel", () => {
  it("names the file and the line of a GitHub link", () => {
    expect(sourceLinkLabel(LONG)).toBe("SettlementEngineTest.kt:57");
  });

  it("reads the line of a Bitbucket link", () => {
    expect(sourceLinkLabel("https://bitbucket.org/acme/app/src/abc/a.kt#lines-7")).toBe("a.kt:7");
  });

  it("names just the file when the link has no line", () => {
    expect(sourceLinkLabel("https://github.com/acme/app/blob/abc/src/a.kt")).toBe("a.kt");
  });

  it("falls back to the host for a link without a path", () => {
    expect(sourceLinkLabel("https://example.com")).toBe("example.com");
  });

  it("decodes the file name", () => {
    expect(sourceLinkLabel("https://github.com/a/b/blob/c/my%20file.kt#L2")).toBe("my file.kt:2");
  });

  it("returns what it was given when that is not an address", () => {
    expect(sourceLinkLabel("not a url")).toBe("not a url");
  });
});

describe("placeLabel", () => {
  it("keeps the file and line of a path", () => {
    expect(placeLabel("settlement/src/Engine.kt:57")).toBe("Engine.kt:57");
  });

  it("leaves a bare name alone", () => {
    expect(placeLabel("Engine.kt:57")).toBe("Engine.kt:57");
  });
});

describe("shortenSourceLinks", () => {
  it("turns a bare address into a short link and drops the link emoji", () => {
    expect(shortenSourceLinks(`See 🔗 ${LONG}`)).toBe(`See [SettlementEngineTest.kt:57](${LONG})`);
  });

  it("keeps a full stop after the address outside the link", () => {
    expect(shortenSourceLinks(`Look at ${LONG}.`)).toBe(
      `Look at [SettlementEngineTest.kt:57](${LONG}).`,
    );
  });

  it("leaves a link the agent already wrote as Markdown", () => {
    const written = `[the test](${LONG})`;

    expect(shortenSourceLinks(written)).toBe(written);
  });

  it("shortens several addresses", () => {
    const text = `${LONG} and https://github.com/a/b/blob/c/x.kt#L3`;

    expect(shortenSourceLinks(text)).toBe(
      `[SettlementEngineTest.kt:57](${LONG}) and [x.kt:3](https://github.com/a/b/blob/c/x.kt#L3)`,
    );
  });

  it("leaves text without addresses alone", () => {
    expect(shortenSourceLinks("Why is 640 used?")).toBe("Why is 640 used?");
  });

  it("drops the internal probe marker in front of a line, bold or not", () => {
    expect(shortenSourceLinks("P1 — Why is it off?")).toBe("Why is it off?");
    expect(shortenSourceLinks("Next:\n**P12** — Why 640?")).toBe("Next:\nWhy 640?");
  });

  it("keeps a P that is part of a word or a sentence", () => {
    expect(shortenSourceLinks("Plan B — later")).toBe("Plan B — later");
    expect(shortenSourceLinks("Use P1 — again")).toBe("Use P1 — again");
  });

  it("shrinks a path in code to its file name and leaves other code alone", () => {
    expect(shortenSourceLinks("In `settlement/src/Engine.kt`, line 5 and `maxBatch = 640`")).toBe(
      "In `Engine.kt`, line 5 and `maxBatch = 640`",
    );
  });
});
