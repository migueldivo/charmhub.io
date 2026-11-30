import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { App, getIntegrations } from "../App";
import { QueryClient, QueryClientProvider } from "react-query";
import { Mock } from "vitest";
import JotaiTestProvider from "../../../../../../test-utils/JotaiTestProvider";

const mockData = {
  grouped_relations: {
    provides: [
      {
        key: "interface-1",
        interface: "http",
        type: "provides",
        required: true,
      },
      {
        key: "interface-3",
        interface: "messaging",
        type: "provides",
        required: false,
      },
    ],
    requires: [
      {
        key: "interface-2",
        interface: "database",
        type: "requires",
        required: false,
      },
    ],
  },
};

beforeAll(() => {
  global.fetch = vi.fn(() =>
    Promise.resolve({
      json: () => Promise.resolve(mockData),
    })
  ) as Mock;
});

const queryClient = new QueryClient();

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <JotaiTestProvider>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </JotaiTestProvider>
  );
};

describe("App component", () => {
  beforeEach(() => {
    (global.fetch as Mock).mockClear();
  });

  test("should render loading spinner initially", async () => {
    renderWithProviders(<App />);

    await waitFor(() => {
      const spinners = screen.queryAllByText("Loading...");
      expect(spinners.length).toBeGreaterThan(0);
    });
  });

  test("should fetch and display integrations", async () => {
    renderWithProviders(<App />);

    await waitFor(async () => {
      const integrations = await screen.findByText("3 integrations");
      expect(integrations).toBeInTheDocument();
    });

    const providesHeading = screen.getByText("PROVIDES");
    const requiresHeading = screen.getByText("REQUIRES");

    const allInterface1 = screen.getAllByText("interface-1");

    const interface1Sidebar = allInterface1[0];
    expect(interface1Sidebar).toBeInTheDocument();

    const interface1Content = allInterface1[1];
    expect(interface1Content).toBeInTheDocument();

    const interface2 = screen.getAllByText("interface-2");
    const interface3 = screen.getAllByText("interface-3");

    expect(providesHeading).toBeInTheDocument();
    expect(requiresHeading).toBeInTheDocument();
    expect(interface2[0]).toBeInTheDocument();
    expect(interface3[0]).toBeInTheDocument();
  });

  test("should show 'Required' chip for required integrations", async () => {
    renderWithProviders(<App />);

    await waitFor(() => {
      const interfaceElements = screen.getAllByText("interface-1");

      interfaceElements.forEach((element) => {
        const parentElement = element.closest(".p-heading--4");
        if (parentElement) {
          expect(parentElement).toHaveTextContent("Required");
        }
      });
    });
  });

  test("should filter integrations based on selected chips", async () => {
    renderWithProviders(<App />);

    const searchInput = screen.getByRole("searchbox") as HTMLInputElement;

    fireEvent.change(searchInput, { target: { value: "interface-1" } });

    await waitFor(() => {
      const filteredInterfaces = screen.queryAllByText("interface-1");
      expect(filteredInterfaces).toHaveLength(3);
    });
  });

  describe("side navigation highlighting", () => {
    // Where each section heading sits on the page, as jsdom has no layout.
    const sectionTops: Record<string, number> = {
      "interface-1": 400,
      "interface-3": 900,
      "interface-2": 1400,
    };

    beforeEach(() => {
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        function (this: Element) {
          const top = (sectionTops[this.id] ?? 0) - window.scrollY;
          return { top, bottom: top, left: 0, right: 0 } as DOMRect;
        }
      );
      Object.defineProperty(document.documentElement, "scrollHeight", {
        configurable: true,
        value: 5000,
      });
      window.scrollY = 0;
    });

    afterEach(() => {
      vi.restoreAllMocks();
      window.scrollY = 0;
    });

    const link = (name: string) =>
      screen.getByRole("link", { name: new RegExp(`^${name}$`) });

    test("highlights the first section at the top of the page", async () => {
      renderWithProviders(<App />);
      await screen.findByRole("link", { name: /^interface-1$/ });
      await waitFor(() => expect(link("interface-1")).toHaveClass("is-active"));
      expect(link("interface-3")).not.toHaveClass("is-active");
    });

    test("highlights the section scrolled to", async () => {
      renderWithProviders(<App />);
      await screen.findByRole("link", { name: /^interface-1$/ });

      window.scrollY = 850;
      fireEvent.scroll(window);

      await waitFor(() => expect(link("interface-3")).toHaveClass("is-active"));
      expect(link("interface-1")).not.toHaveClass("is-active");
      expect(link("interface-3")).toHaveAttribute("aria-current", "location");
    });

    test("highlights a section when its link is clicked", async () => {
      Element.prototype.scrollIntoView = vi.fn();
      renderWithProviders(<App />);
      await screen.findByRole("link", { name: /^interface-1$/ });

      fireEvent.click(link("interface-2"));

      await waitFor(() => expect(link("interface-2")).toHaveClass("is-active"));
      expect(window.location.hash).toBe("#interface-2");
    });
  });
});

describe("getIntegrations function", () => {
  test("should fetch integrations with a valid charm and channel", async () => {
    const integrations = await getIntegrations("charm");
    expect(integrations).toEqual([
      {
        key: "interface-1",
        interface: "http",
        type: "provides",
        required: true,
      },
      {
        key: "interface-3",
        interface: "messaging",
        type: "provides",
        required: false,
      },
      {
        key: "interface-2",
        interface: "database",
        type: "requires",
        required: false,
      },
    ]);
  });

  test("should return an empty array if grouped_relations is not present", async () => {
    (global.fetch as Mock).mockImplementationOnce(() =>
      Promise.resolve({
        json: () => Promise.resolve({}),
      })
    );

    const integrations = await getIntegrations("charm");
    expect(integrations).toEqual([]);
  });
});

describe("Empty App component", () => {
  const queryClient = new QueryClient();

  beforeEach(() => {
    global.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({
        json: () => Promise.resolve({ grouped_relations: undefined }),
      })
    );
  });

  test("should display message when no integrations are found", async () => {
    render(
      <JotaiTestProvider>
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </JotaiTestProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/No Integrations have been added for this charm/i)
      ).toBeInTheDocument();
    });
  });
});

describe("Integrations title", () => {
  test("names the charm and the selected channel and revision", async () => {
    global.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({
        json: () =>
          Promise.resolve({
            ...mockData,
            charm: {
              name: "grafana-k8s",
              display_name: "Grafana",
              channel: "12.4/stable",
              revision: 200,
            },
          }),
      })
    );

    render(
      <JotaiTestProvider>
        <QueryClientProvider client={new QueryClient()}>
          <App />
        </QueryClientProvider>
      </JotaiTestProvider>
    );

    expect(
      await screen.findByRole("heading", {
        name: "Integrations for Grafana 12.4/stable 200",
      })
    ).toBeInTheDocument();
  });
});
