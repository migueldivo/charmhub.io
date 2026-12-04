import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import DonutChart from "../components/DonutChart";
import HorizontalBarChart from "../components/HorizontalBarChart";

const items = [
  { name: "14/stable", active_models: 200, share: 0.5 },
  { name: "16/stable", active_models: 100, share: 0.25 },
  { name: "Other channels", active_models: 100, share: 0.25 },
];

describe("HorizontalBarChart", () => {
  test("sizes each bar as its share of all active models", () => {
    const { container } = render(
      <HorizontalBarChart items={items} colour="#E95420" />
    );

    const bars = container.querySelectorAll<HTMLElement>(".p-hbar-chart__bar");
    expect(bars[0].style.width).toBe("50%");
    expect(bars[1].style.width).toBe("25%");
    expect(screen.getByText("14/stable").closest("li")).toHaveTextContent(
      "14/stable50%"
    );
  });

  test("dims the other rows while one is hovered", () => {
    render(<HorizontalBarChart items={items} colour="#E95420" />);
    const rows = screen.getAllByRole("listitem");

    fireEvent.mouseEnter(rows[1]);
    expect(rows[0]).toHaveClass("is-dimmed");
    expect(rows[1]).not.toHaveClass("is-dimmed");

    fireEvent.mouseLeave(rows[1].parentElement as HTMLElement);
    expect(rows[0]).not.toHaveClass("is-dimmed");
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

  test("highlights a segment from its legend item", () => {
    const { container } = render(
      <DonutChart items={items} total={400} totalLabel="active models" />
    );
    const legend = screen.getAllByRole("listitem");

    fireEvent.mouseEnter(legend[1]);

    const segments = container.querySelectorAll("circle");
    expect(segments[0]).toHaveClass("is-dimmed");
    expect(segments[1]).not.toHaveClass("is-dimmed");
    expect(legend[0]).toHaveClass("is-dimmed");
    expect(container.querySelector(".p-donut-chart__total")).toHaveTextContent(
      "25%16/stable"
    );
  });

  test("highlights a legend item from its segment", () => {
    const { container } = render(
      <DonutChart items={items} total={400} totalLabel="active models" />
    );

    fireEvent.mouseEnter(container.querySelectorAll("circle")[0]);

    const legend = screen.getAllByRole("listitem");
    expect(legend[0]).not.toHaveClass("is-dimmed");
    expect(legend[1]).toHaveClass("is-dimmed");
  });
});
