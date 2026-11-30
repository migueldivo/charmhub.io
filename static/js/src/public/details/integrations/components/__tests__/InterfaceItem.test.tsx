import React from "react";
import { render, screen, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "react-query";
import "@testing-library/jest-dom";
import { InterfaceItem } from "../InterfaceItem";
import { IInterfaceData } from "../../types";
import { ICharm } from "../../../../../shared/types";
import { Mock } from "vitest";
import JotaiTestProvider from "../../../../../test-utils/JotaiTestProvider";
import { filterState } from "../../state";
import type { IIntegrationTestResult } from "../../types";

const queryClient = new QueryClient();

const mockData: IInterfaceData = {
  key: "test-key",
  interface: "test_interface",
  description: "This is a test description.",
  required: true,
};

const mockCharmName: string = "test-charm";

// Mock charm data
const mockCharms: ICharm[] = [
  {
    package: {
      description: "This is a test description.",
      display_name: "Charm 1",
      name: "test-charm-1",
      platforms: ["vm"],
      channel: {
        name: "test-channel-1",
        risk: "stable",
        track: "latest",
      },
    },
    publisher: {
      display_name: "Publisher 1",
      name: "test-publisher-1",
      validation: "test-validation-1",
    },
  },
  {
    package: {
      description: "This is a test description.",
      display_name: "Charm 2",
      name: "test-charm-2",
      platforms: ["k8s"],
      channel: {
        name: "test-channel-2",
        risk: "stable",
        track: "latest",
      },
    },
    publisher: {
      display_name: "Publisher 2",
      name: "test-publisher-2",
      validation: "test-validation-2",
    },
  },
];

beforeEach(() => {
  vi.resetAllMocks();
});

describe("InterfaceItem Component", () => {
  test("renders with the 'Required' chip when required is set to true", async () => {
    await act(async () => {
      render(
        <JotaiTestProvider>
          <QueryClientProvider client={queryClient}>
            <InterfaceItem
              interfaceType="provides"
              interfaceData={mockData}
              charmName={mockCharmName}
            />
          </QueryClientProvider>
        </JotaiTestProvider>
      );
    });

    expect(
      screen.getByRole("heading", { name: /test-key/ })
    ).toBeInTheDocument();
    expect(screen.getByText("Required")).toBeInTheDocument();
  });

  test("renders without the 'Required' chip when required is set to false", async () => {
    const dataWithoutRequired = { ...mockData, required: false };

    await act(async () => {
      render(
        <JotaiTestProvider>
          <QueryClientProvider client={queryClient}>
            <InterfaceItem
              interfaceType="provides"
              interfaceData={dataWithoutRequired}
              charmName={mockCharmName}
            />
          </QueryClientProvider>
        </JotaiTestProvider>
      );
    });

    expect(
      screen.getByRole("heading", { name: /test-key/ })
    ).toBeInTheDocument();
    expect(screen.queryByText("Required")).not.toBeInTheDocument();
  });

  test("shows loading spinner while data is being fetched", async () => {
    global.fetch = vi.fn(() => new Promise(() => {})) as Mock;

    await act(async () => {
      render(
        <JotaiTestProvider>
          <QueryClientProvider client={queryClient}>
            <InterfaceItem
              interfaceType="provides"
              interfaceData={mockData}
              charmName={mockCharmName}
            />
          </QueryClientProvider>
        </JotaiTestProvider>
      );
    });

    expect(
      screen.getByText(`Loading charms for ${mockData.interface}`)
    ).toBeInTheDocument();
  });

  test("renders 'No charms found' message when no charms are returned and no filters are applied", async () => {
    const dataWithoutInterface = {
      ...mockData,
      interface: "nonexistent_interface",
    };
    global.fetch = vi.fn(() =>
      Promise.resolve({
        json: () => Promise.resolve({ packages: [] }),
      })
    ) as Mock;

    await act(async () => {
      render(
        <JotaiTestProvider>
          <QueryClientProvider client={queryClient}>
            <InterfaceItem
              interfaceType="provides"
              interfaceData={dataWithoutInterface}
              charmName={mockCharmName}
            />
          </QueryClientProvider>
        </JotaiTestProvider>
      );
    });

    const noCharmsMessage = screen.getByText(/No publicly listed charms/i);
    expect(noCharmsMessage).toBeInTheDocument();
  });

  test("renders charms correctly with mock charms data", async () => {
    global.fetch = vi.fn(() =>
      Promise.resolve({
        json: () => Promise.resolve({ packages: mockCharms }),
      })
    ) as Mock;

    await act(async () => {
      render(
        <JotaiTestProvider>
          <QueryClientProvider client={queryClient}>
            <InterfaceItem
              interfaceType="provides"
              interfaceData={mockData}
              charmName={mockCharmName}
            />
          </QueryClientProvider>
        </JotaiTestProvider>
      );
    });

    await waitFor(() => {
      const charms = screen.queryAllByText(/Charm \d/);
      expect(charms).toHaveLength(2);
      expect(charms.map((el) => el.textContent)).toEqual([
        "Charm 1",
        "Charm 2",
      ]);
    });
  });

  describe("integration test results", () => {
    const testResult = (label: string): Partial<IIntegrationTestResult> => ({
      status: "tested",
      lead: null,
      label,
      appearance: "",
      description: "",
      charm_b_version: { channel: null, revision: null, label: null },
      versions: [],
      environment: null,
      date: null,
      newer_run: null,
      issue: null,
      test_observer_url: null,
    });

    beforeAll(() => {
      global.ResizeObserver ??= class {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as unknown as typeof ResizeObserver;
    });

    beforeEach(() => {
      global.fetch = vi.fn((url: string) =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve(
              url.includes("tests.json")
                ? {
                    charm: {},
                    results: {
                      "test-key|test_interface|test-charm-1":
                        testResult("Passed"),
                      "test-key|test_interface|test-charm-2":
                        testResult("Not tested"),
                    },
                  }
                : { packages: mockCharms }
            ),
        })
      ) as Mock;
    });

    const renderWithFilters = (values: string[]) =>
      render(
        <JotaiTestProvider
          initialValues={[
            [
              filterState,
              values.map((value) => ({
                lead: "Integration test result",
                value,
              })),
            ],
          ]}
        >
          <QueryClientProvider client={new QueryClient()}>
            <InterfaceItem
              interfaceType="provides"
              interfaceData={mockData}
              charmName={mockCharmName}
            />
          </QueryClientProvider>
        </JotaiTestProvider>
      );

    test("shows the column headings", async () => {
      renderWithFilters([]);
      expect(await screen.findByText("Version")).toBeInTheDocument();
      expect(
        screen.getByLabelText("About integration test results")
      ).toBeInTheDocument();
    });

    test("filters charms by their test result", async () => {
      renderWithFilters(["Passed"]);
      await waitFor(() => {
        expect(
          screen.queryAllByText(/^Charm \d$/).map((el) => el.textContent)
        ).toEqual(["Charm 1"]);
      });
    });

    test("hides the section when no charms match the filters", async () => {
      renderWithFilters(["Failed. Known issue"]);
      await waitFor(() => {
        expect(
          screen.queryByRole("heading", { name: /test-key/ })
        ).not.toBeInTheDocument();
      });
      expect(screen.queryByText(/^Charm \d$/)).not.toBeInTheDocument();
    });

    test("shows charms matching any of the selected results", async () => {
      renderWithFilters(["Passed", "Not tested"]);
      await waitFor(() => {
        expect(
          screen.queryAllByText(/^Charm \d$/).map((el) => el.textContent)
        ).toEqual(["Charm 1", "Charm 2"]);
      });
    });
  });
});
