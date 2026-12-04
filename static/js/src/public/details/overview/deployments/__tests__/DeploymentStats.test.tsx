import { fireEvent, render, screen, within } from "@testing-library/react";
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

  test("links to how the data is sourced", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    expect(
      await screen.findByRole("link", { name: "Learn how we source this data" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Updated daily. Data up to 26 Nov 2026./)
    ).toBeInTheDocument();
    expect(screen.queryByText(/From Charmhub/)).not.toBeInTheDocument();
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
      within(section).getByText("14/stable").closest("li")
    ).toHaveTextContent("14/stable48%");
    // The note sits under the bars rather than above them.
    const notes = within(section).getAllByText(/Share of all active models/);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toHaveTextContent(
      "Share of all active models. Daily average over the last 30 days."
    );
    expect(
      section.querySelector(".p-hbar-chart")?.compareDocumentPosition(notes[0])
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("highlights the hovered day and dims the others", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    await screen.findByRole("heading", { name: /Deployments per day/ });
    const segments = document.querySelectorAll(".p-stacked-bar-chart__segment");
    fireEvent.mouseEnter(segments[1]);

    expect(segments[0]).toHaveClass("is-dimmed");
    expect(segments[1]).not.toHaveClass("is-dimmed");
  });

  test("highlights a channel across the chart from the legend", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Active models" })
    );
    const legendItem = document.querySelector(
      ".p-stacked-bar-chart__legend-item"
    ) as HTMLElement;
    fireEvent.mouseEnter(legendItem);

    const segments = [
      ...document.querySelectorAll(".p-stacked-bar-chart__segment"),
    ];
    const kept = segments.filter((s) => !s.classList.contains("is-dimmed"));
    // 14/stable stays highlighted in each of the 3 days.
    expect(kept).toHaveLength(3);
    expect(kept.every((s) => s.getAttribute("fill") === "#E95420")).toBe(true);
  });

  test("shows a channel's numbers above the bars while it's hovered", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Active models" })
    );
    const totals = () =>
      [...document.querySelectorAll(".p-stacked-bar-chart__total")].map(
        (total) => total.textContent
      );
    expect(totals()).toEqual(["300", "300", "300"]);

    // A 16/stable segment.
    fireEvent.mouseEnter(
      document.querySelectorAll(".p-stacked-bar-chart__segment")[1]
    );
    expect(totals()).toEqual(["95", "95", "95"]);
  });

  test("shows only the channel clicked in the legend", async () => {
    mockFetch(okStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Active models" })
    );
    const legend = screen.getByRole("group", { name: "Show only one series" });
    await userEvent.click(
      within(legend).getByRole("button", { name: /16\/stable/ })
    );

    expect(
      screen.getByRole("heading", { name: "Active models per day, 16/stable" })
    ).toBeInTheDocument();
    const segments = document.querySelectorAll(".p-stacked-bar-chart__segment");
    expect(segments).toHaveLength(3);
    expect(
      within(legend).getByRole("button", { name: /16\/stable/ })
    ).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(
      screen.getByRole("button", { name: "Show all channels" })
    );
    expect(
      screen.getByRole("heading", {
        name: "Active models per day, by channel",
      })
    ).toBeInTheDocument();
    expect(
      document.querySelectorAll(".p-stacked-bar-chart__segment")
    ).toHaveLength(9);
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

    const section = (
      await screen.findByRole("heading", { name: "Juju versions in use" })
    ).closest("section") as HTMLElement;
    expect(
      within(section).getByText("Juju 3.6").closest("li")
    ).toHaveTextContent("Juju 3.669%");
    // The donut's total is the 30-day averages added up: 293 + 11.
    expect(within(section).getByText("304")).toBeInTheDocument();
    expect(
      within(section).getByText("Daily average over the last 30 days.")
    ).toBeInTheDocument();
    expect(screen.queryByText(/Most users run/)).not.toBeInTheDocument();
    expect(screen.queryByText(/supported/i)).not.toBeInTheDocument();
  });

  test("explains a new charm has no trends yet", async () => {
    mockFetch(newStats);
    renderWithClient(<DeploymentStats charm="postgresql" />);

    expect(
      await screen.findByText("Not enough history yet")
    ).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByText(/^(Up|Down) \d+%/)).not.toBeInTheDocument();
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
