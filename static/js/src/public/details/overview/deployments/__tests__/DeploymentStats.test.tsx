import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { QueryClient, QueryClientProvider } from "react-query";
import type { ReactNode } from "react";

import DeploymentStats from "../components/DeploymentStats";
import DeploymentSummary from "../components/DeploymentSummary";
import type { IDeploymentStats } from "../types";
import { newStats, okStats } from "./fixtures";

// The stats request retries once before showing an error.
const RETRY_WAIT = { timeout: 5000 };

const mockFetch = (response: IDeploymentStats | null, ok = true) => {
  globalThis.fetch = vi.fn(() =>
    Promise.resolve({
      ok,
      status: ok ? 200 : 503,
      json: () => Promise.resolve(response ?? { status: "unavailable" }),
    } as Response)
  );
};

const renderWithClient = (node: ReactNode) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{node}</QueryClientProvider>
  );
};

describe("DeploymentStats", () => {
  test("requests the stats for the charm", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    await screen.findByRole("heading", { name: /Deployments per day/ });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "/postgresql/deployments.json"
    );
  });

  test("shows the totals and how they changed", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    expect(await screen.findByText("537,036")).toBeInTheDocument();
    expect(screen.getByText("Up 12%")).toBeInTheDocument();
    expect(screen.getByText("Down 3%")).toBeInTheDocument();
  });

  test("describes the chart for screen readers", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    const chart = await screen.findByRole("img", {
      name: /Deployments per day/,
    });
    expect(chart).toHaveAccessibleName(
      expect.stringContaining("Highest: 3,200 deployments (26 Nov 2026)")
    );
  });

  test("shows the last 30 days by default", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    expect(
      await screen.findByRole("button", { name: "30 days" })
    ).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(screen.getByRole("button", { name: "12 weeks" }));
    expect(
      screen.getByRole("heading", { name: "Deployments per week" })
    ).toBeInTheDocument();
  });

  test("shows active models by channel", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Active models" })
    );
    expect(
      screen.getByRole("heading", {
        name: "Active models per day, by channel",
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /track/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Active models by channel" })
    ).toBeInTheDocument();
    const section = screen
      .getByRole("heading", { name: "Active models by channel" })
      .closest("section") as HTMLElement;
    expect(
      within(section).getByText(": 48% of active models")
    ).toBeInTheDocument();
    expect(within(section).getAllByText("14/stable")).toHaveLength(2);
  });

  test("marks incomplete periods only for deployments", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "12 months" })
    );
    const bars = screen.getAllByTestId("chart-bar");
    expect(bars[bars.length - 1]).toHaveClass("is-partial");

    await userEvent.click(
      screen.getByRole("button", { name: "Active models" })
    );
    const averaged = screen.getAllByTestId("chart-bar");
    expect(averaged[averaged.length - 1]).not.toHaveClass("is-partial");
  });

  test("offers the chart data as a table", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    const table = await screen.findByRole("table", {
      name: "Deployments per day",
    });
    expect(within(table).getByText("26 Nov 2026")).toBeInTheDocument();
    expect(within(table).getByText("3,200")).toBeInTheDocument();
  });

  test("shows which Juju versions users run the charm on", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    expect(
      await screen.findByText(/Most users run this charm on/)
    ).toHaveTextContent("Juju 3.6, with 69% of active models");
    const section = screen
      .getByRole("heading", { name: "Juju versions in use" })
      .closest("section") as HTMLElement;
    // The summary, the bar label and the donut legend.
    expect(within(section).getAllByText("Juju 3.6")).toHaveLength(3);
    expect(within(section).getByText("69%")).toBeInTheDocument();
    expect(screen.queryByText(/supported/i)).not.toBeInTheDocument();
  });

  test("explains a new charm has no trends yet", async () => {
    mockFetch(newStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    expect(
      await screen.findByText("Not enough history yet")
    ).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByText(/^Up|^Down/)).not.toBeInTheDocument();
  });

  test("never shows 0 when the stats can't be loaded", async () => {
    mockFetch(null, false);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    expect(
      await screen.findByText(/temporarily unavailable/, undefined, RETRY_WAIT)
    ).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });
});

describe("DeploymentSummary", () => {
  test("shows the numbers at a glance", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentSummary charm="postgresql" />);

    expect(await screen.findByText("537k")).toBeInTheDocument();
    expect(
      screen.getByText("14k in the last 30 days (up 12%)")
    ).toBeInTheDocument();
    expect(screen.getByText("Most used on Juju 3.6")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See deployment stats" })
    ).toHaveAttribute("href", "#deployment-stats");
  });

  test("says when the stats are unavailable", async () => {
    mockFetch(null, false);
    renderWithClient(<DeploymentSummary charm="postgresql" />);

    expect(
      await screen.findByText("Temporarily unavailable", undefined, RETRY_WAIT)
    ).toBeInTheDocument();
  });
});
