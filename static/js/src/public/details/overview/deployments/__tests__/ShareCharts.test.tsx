import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import DonutChart from "../components/DonutChart";
import HorizontalBarChart from "../components/HorizontalBarChart";

const items = [
  { name: "14/stable", active_models: 200, share: 0.5 },
  { name: "16/stable", active_models: 100, share: 0.25 },
  { name: "Other channels", active_models: 100, share: 0.25 },
];

describe("HorizontalBarChart", () => {
  test("sizes bars relative to the most used item", () => {
    const { container } = render(
      <HorizontalBarChart
        items={items}
        colour="#E95420"
        comparedWith="the most used channel"
      />
    );

    const bars = container.querySelectorAll<HTMLElement>(".p-hbar-chart__bar");
    expect(bars[0].style.width).toBe("100%");
    expect(bars[1].style.width).toBe("50%");
    expect(
      screen.getByText("Relative usage, compared with the most used channel")
    ).toBeInTheDocument();
  });

  test("gives screen readers each share of all active models", () => {
    render(
      <HorizontalBarChart
        items={items}
        colour="#E95420"
        comparedWith="the most used channel"
      />
    );

    expect(screen.getByText("14/stable").closest("li")).toHaveTextContent(
      "14/stable: 50% of active models"
    );
  });
});

describe("DonutChart", () => {
  test("shows the total and a legend with each share", () => {
    render(<DonutChart items={items} total={400} totalLabel="active models" />);

    expect(screen.getByText("400")).toBeInTheDocument();
    const legend = screen.getAllByRole("listitem");
    expect(legend.map((item) => item.textContent)).toEqual([
      "14/stable50%",
      "16/stable25%",
      "Other channels25%",
    ]);
  });
});
