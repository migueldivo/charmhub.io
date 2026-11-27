import React from "react";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "react-query";
import "@testing-library/jest-dom";
import { Mock } from "vitest";

import { InterfaceRow } from "../InterfaceRow";
import type { ICharm } from "../../../../../shared/types";

const charm: ICharm = {
  package: {
    description: "Loki coordinator",
    display_name: "Loki",
    name: "loki-k8s",
    platforms: ["kubernetes"],
    channel: { name: "3.7/stable", risk: "stable", track: "3.7" },
  },
  publisher: { display_name: "Canonical Observability", name: "observability" },
};

const renderRow = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InterfaceRow
        charm={charm}
        charmName="grafana-k8s"
        endpoint="logging"
        interfaceName="loki_push_api"
      />
    </QueryClientProvider>
  );

describe("InterfaceRow", () => {
  test("explains why a pairing's QA status is unavailable", async () => {
    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            charm: {},
            results: {
              "logging|loki_push_api|loki-k8s": {
                status: "unavailable",
                label: "QA status unavailable",
                charm_b_version: { channel: null, revision: null, label: null },
              },
            },
          }),
      })
    ) as Mock;

    renderRow();

    expect(
      await screen.findByText(/QA status unavailable/, { selector: "p" })
    ).toBeInTheDocument();
    expect(screen.getByText("3.7/stable")).toBeInTheDocument();
    expect(screen.getByText("Why is the QA status unavailable?")).toHaveClass(
      "p-icon--information"
    );
  });
});
