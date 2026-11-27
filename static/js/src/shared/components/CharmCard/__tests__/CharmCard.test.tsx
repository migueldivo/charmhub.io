import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import CharmCard, { type CharmCardData } from "../CharmCard";

const card = (deployments?: number | null): CharmCardData => ({
  package: {
    name: "postgresql",
    display_name: "PostgreSQL",
    description: "",
    summary: "Charmed PostgreSQL",
    platforms: ["vm"],
    channel: { name: "14/stable", risk: "stable", track: "14" },
    last_updated: "2026-11-20T00:00:00+00:00",
    deployments,
  },
  publisher: { display_name: "Canonical", name: "canonical" },
  categories: [],
});

describe("CharmCard", () => {
  test("shows all-time deployments in the footer", () => {
    render(<CharmCard data={card(537036)} />);

    const deployments = screen.getByTestId("charm-deployments");
    expect(deployments).toHaveTextContent("537k");
    expect(deployments).toHaveTextContent("537,036 deployments");
    expect(screen.queryByText("14/stable")).not.toBeInTheDocument();
  });

  test.each([undefined, null, 0])(
    "hides deployments and shows the channel when it's %s",
    (value) => {
      render(<CharmCard data={card(value)} />);

      expect(screen.queryByTestId("charm-deployments")).not.toBeInTheDocument();
      expect(screen.getByText("14/stable")).toBeInTheDocument();
    }
  );
});
