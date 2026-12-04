import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { IntegrationTestDisplay } from "../IntegrationTestDisplay";
import type { IIntegrationTestResult } from "../../types";

const result: IIntegrationTestResult = {
  status: "known_charm_issue",
  lead: null,
  label: "Failed. Known issue",
  appearance: "negative",
  description: "The latest QA run found an issue in LEGO.",
  test_plan:
    "integration/lego:certificates/tls-certificates/grafana-k8s:certificates",
  charm_b_version: {
    channel: "4/stable",
    revision: 535,
    label: "4/stable 535",
  },
  versions: [
    { charm: "Grafana", version: "12.4/stable 200" },
    { charm: "LEGO", version: "4/stable 535" },
  ],
  environment: "Juju 3/stable · Ubuntu 24.04 · Kubernetes · same model",
  date: { label: "Last run", value: "23 Nov 2026" },
  newer_run: null,
  issue: {
    title: "Relation data not updated after leader change",
    url: "https://github.com/canonical/lego-operator/issues/191",
  },
  test_observer_url: "https://test-observer.canonical.com/#/charms/1",
};

const renderDisplay = (overrides: Partial<IIntegrationTestResult> = {}) =>
  render(
    <IntegrationTestDisplay
      result={{ ...result, ...overrides }}
      partnerName="LEGO"
    />
  );

const isOpen = () =>
  screen.getByRole("dialog", { hidden: true }).getAttribute("aria-hidden") ===
  "false";

describe("IntegrationTestDisplay", () => {
  beforeAll(() => {
    // jsdom has no ResizeObserver; the Popover uses it to position itself.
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

  test("shows failures as a red chip with the review status", () => {
    const { container } = renderDisplay();
    const chip = container.querySelector(".p-chip--negative")!;
    expect(chip).toHaveTextContent(/^Failed\. Known issue$/);
    expect(container.querySelector(".p-chip__lead")).not.toBeInTheDocument();
  });

  test("shows passes without a lead", () => {
    const { container } = renderDisplay({
      status: "tested",
      lead: null,
      label: "Passed",
      appearance: "positive",
    });
    const chip = container.querySelector(".p-chip--positive")!;
    expect(chip).toHaveTextContent("Passed");
    expect(container.querySelector(".p-chip__lead")).not.toBeInTheDocument();
  });

  test("lists the details, issue and Test Observer link in the popover", () => {
    renderDisplay();
    expect(screen.getByText("Grafana")).toBeInTheDocument();
    expect(screen.getByText("12.4/stable 200")).toBeInTheDocument();
    expect(screen.getByText("LEGO")).toBeInTheDocument();
    expect(screen.getByText("4/stable 535")).toBeInTheDocument();
    expect(
      screen.getByText("Juju 3/stable · Ubuntu 24.04 · Kubernetes · same model")
    ).toBeInTheDocument();
    expect(screen.getByText("23 Nov 2026")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Relation data not updated after leader change",
        hidden: true,
      })
    ).toHaveAttribute("href", result.issue!.url);
    expect(
      screen.getByRole("link", {
        name: /View results in Test Observer/,
        hidden: true,
      })
    ).toHaveAttribute("href", result.test_observer_url);
  });

  test("shows the note about a newer run when there is one", () => {
    renderDisplay({
      newer_run: {
        version: { channel: "4/stable", revision: 540, label: "4/stable 540" },
        label: "Awaiting QA review",
        date: "25 Nov 2026",
        text: "A newer version (4/stable 540) was tested on 25 Nov 2026 and is awaiting QA review.",
      },
    });
    expect(
      screen.getByText(/A newer version \(4\/stable 540\)/)
    ).toBeInTheDocument();
  });

  test("omits the Test Observer link when there is no test run", () => {
    renderDisplay({ test_observer_url: null, issue: null, date: null });
    expect(
      screen.queryByRole("link", { name: /Test Observer/, hidden: true })
    ).not.toBeInTheDocument();
  });

  test("leaves out the environment when the pairing hasn't been tested", () => {
    renderDisplay({
      status: "not_tested",
      lead: null,
      label: "Not tested",
      environment: null,
    });
    expect(screen.queryByText("Environment")).not.toBeInTheDocument();
  });

  test("shows only the description and link for a scheduled test", () => {
    const { container } = renderDisplay({
      status: "pending",
      label: "Pending",
      appearance: "information",
      description: "A test with LEGO is scheduled.",
      versions: [],
      environment: null,
      date: null,
      issue: null,
    });
    expect(
      screen.getByText("A test with LEGO is scheduled.")
    ).toBeInTheDocument();
    expect(
      container.querySelector(".p-integration-test__details")
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: /View results in Test Observer/,
        hidden: true,
      })
    ).toBeInTheDocument();
  });

  test("opens on hover and closes when the pointer leaves", () => {
    const { container } = renderDisplay();
    const wrapper = container.querySelector(".p-integration-test")!;

    expect(isOpen()).toBe(false);
    fireEvent.mouseEnter(wrapper);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(isOpen()).toBe(true);

    fireEvent.mouseLeave(wrapper);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(isOpen()).toBe(false);
  });

  test("stays open after a click until Escape", () => {
    const { container } = renderDisplay();
    const wrapper = container.querySelector(".p-integration-test")!;

    fireEvent.click(container.querySelector(".p-chip--negative")!);
    expect(isOpen()).toBe(true);

    fireEvent.mouseLeave(wrapper);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(isOpen()).toBe(true);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(isOpen()).toBe(false);
  });
});
