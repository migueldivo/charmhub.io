import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { IntegrationTestLegend } from "../IntegrationTestLegend";
import { INTEGRATION_TEST_STATUSES } from "../../integrationTestStatuses";

const isOpen = () =>
  screen.getByRole("dialog", { hidden: true }).getAttribute("aria-hidden") ===
  "false";

describe("IntegrationTestLegend", () => {
  beforeAll(() => {
    global.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("shows the column heading", () => {
    const { container } = render(<IntegrationTestLegend />);
    const heading = container.querySelector(".p-integration-test-legend");
    expect(heading).toHaveClass("p-text--small-caps");
    expect(heading).toHaveTextContent(/^Integration test/);
    expect(
      screen.getByLabelText("About integration test results")
    ).toBeInTheDocument();
  });

  test("lists every status with its description", () => {
    render(<IntegrationTestLegend />);
    INTEGRATION_TEST_STATUSES.forEach(({ label, description }) => {
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByText(description)).toBeInTheDocument();
    });
  });

  test("links to how Charmhub gets the results", () => {
    render(<IntegrationTestLegend />);
    expect(
      screen.getByRole("link", {
        name: /Learn how Charmhub gets these results/,
        hidden: true,
      })
    ).toBeInTheDocument();
  });

  test("opens on hover", () => {
    const { container } = render(<IntegrationTestLegend />);
    expect(isOpen()).toBe(false);
    fireEvent.mouseEnter(
      container.querySelector(".p-integration-test-legend")!
    );
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(isOpen()).toBe(true);
  });
});
