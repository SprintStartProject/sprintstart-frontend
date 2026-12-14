import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KnowledgeRing } from "../../../../src/features/departures/components/KnowledgeRing";
import type { KnowledgeStats } from "../../../../src/features/departures/knowledgeStats";

const CIRCUMFERENCE = 2 * Math.PI * 44;

function stats(over: Partial<KnowledgeStats>): KnowledgeStats {
  return {
    total: 0,
    answered: 0,
    sure: 0,
    thinkSo: 0,
    guess: 0,
    proposed: 0,
    open: 0,
    beyondCode: 0,
    ...over,
  };
}

function arcs() {
  return Array.from(document.querySelectorAll("circle")).slice(1);
}

describe("KnowledgeRing", () => {
  it("draws one arc per colour in proportion to its lines, one after the other", () => {
    render(
      <KnowledgeRing stats={stats({ total: 4, answered: 3, sure: 2, thinkSo: 1, open: 1 })} />,
    );

    const [sure, thinkSo] = arcs();
    expect(arcs()).toHaveLength(2);
    expect(sure).toHaveClass("stroke-app-success-solid");
    expect(thinkSo).toHaveClass("stroke-app-warning-solid");
    expect(Number(sure.getAttribute("stroke-dasharray")?.split(" ")[0])).toBeCloseTo(
      CIRCUMFERENCE / 2,
    );
    expect(Number(thinkSo.getAttribute("stroke-dasharray")?.split(" ")[0])).toBeCloseTo(
      CIRCUMFERENCE / 4,
    );
    expect(Number(sure.getAttribute("stroke-dashoffset"))).toBeCloseTo(0);
    expect(Number(thinkSo.getAttribute("stroke-dashoffset"))).toBeCloseTo(-CIRCUMFERENCE / 2);
  });

  it("colours a guess as danger", () => {
    render(<KnowledgeRing stats={stats({ total: 1, answered: 1, guess: 1 })} />);

    expect(arcs()[0]).toHaveClass("stroke-app-danger-solid");
  });

  it("draws no arc and a dash while nothing was asked", () => {
    render(<KnowledgeRing stats={stats({})} />);

    expect(arcs()).toHaveLength(0);
    expect(screen.getByText("–")).toBeInTheDocument();
    expect(screen.queryByText(/^of /)).not.toBeInTheDocument();
  });

  it("writes the count in the middle", () => {
    render(<KnowledgeRing stats={stats({ total: 25, answered: 4, sure: 4 })} />);

    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("of 25")).toBeInTheDocument();
  });
});
