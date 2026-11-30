import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import CharmCard, { type CharmCardData, formatLastUpdated } from "../CharmCard";

const card = (deployments?: number | null): CharmCardData => ({
  package: {
    name: "postgresql",
    display_name: "PostgreSQL",
    description: "",
    summary: "Charmed PostgreSQL",
    platforms: ["vm"],
    channel: { name: "14/stable", risk: "stable", track: "14" },
    last_updated: "2026-03-27T00:00:00+00:00",
    deployments,
  },
  publisher: { display_name: "Canonical", name: "canonical" },
  categories: [],
});

describe("CharmCard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-27T12:00:00+00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("shows deployments, the channel and when it was updated", () => {
    render(<CharmCard data={card(537036)} />);

    const deployments = screen.getByTestId("charm-deployments");
    expect(deployments).toHaveTextContent("537k");
    expect(deployments).toHaveTextContent("537,036 deployments");
    expect(screen.getByText("14/stable")).toBeInTheDocument();
    expect(screen.getByText("8mo ago")).toBeInTheDocument();
    expect(screen.getByText("Updated 8 months ago")).toBeInTheDocument();
  });

  test.each([undefined, null, 0])(
    "hides deployments when they're %s",
    (value) => {
      render(<CharmCard data={card(value)} />);

      expect(screen.queryByTestId("charm-deployments")).not.toBeInTheDocument();
      expect(screen.getByText("14/stable")).toBeInTheDocument();
    }
  );
});

describe("formatLastUpdated", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-27T12:00:00+00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test.each([
    ["2026-11-27T10:00:00+00:00", "today", "today"],
    ["2026-11-15T12:00:00+00:00", "12d ago", "12 days ago"],
    ["2026-03-27T12:00:00+00:00", "8mo ago", "8 months ago"],
    ["2024-11-27T12:00:00+00:00", "2y ago", "2 years ago"],
  ])("formats %s as %s", (date, short, full) => {
    expect(formatLastUpdated(date)).toEqual({ short, full });
  });
});
