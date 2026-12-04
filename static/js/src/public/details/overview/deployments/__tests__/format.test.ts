import {
  CHART_COLOURS,
  OTHER_COLOUR,
  formatChange,
  formatCompact,
  formatShare,
  niceTicks,
  seriesColours,
  withOther,
} from "../format";

describe("formatCompact", () => {
  test("uses the store card format", () => {
    expect(formatCompact(950)).toBe("950");
    expect(formatCompact(1234)).toBe("1.2k");
    expect(formatCompact(50000)).toBe("50k");
    expect(formatCompact(1419366)).toBe("1.4M");
  });
});

describe("formatShare", () => {
  test("rounds to whole percentages", () => {
    expect(formatShare(0.4812)).toBe("48%");
  });

  test("shows tiny shares as less than 1%", () => {
    expect(formatShare(0.004)).toBe("<1%");
    expect(formatShare(0)).toBe("0%");
  });
});

describe("formatChange", () => {
  test("describes the direction", () => {
    expect(formatChange(0.123)).toBe("Up 12%");
    expect(formatChange(-0.03)).toBe("Down 3%");
    expect(formatChange(0.001)).toBe("No change");
  });

  test("returns null when there's nothing to compare", () => {
    expect(formatChange(null)).toBeNull();
  });
});

describe("niceTicks", () => {
  test("rounds the axis up to an even step", () => {
    expect(niceTicks(3529)).toEqual([0, 1000, 2000, 3000, 4000]);
    expect(niceTicks(472)).toEqual([0, 200, 400, 600]);
  });

  test("has an axis when everything is 0", () => {
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});

describe("withOther", () => {
  const item = (name: string, active_models: number, share: number) => ({
    name,
    active_models,
    share,
  });

  test("groups the smallest items into Other", () => {
    const items = [
      item("a", 50, 0.5),
      item("b", 30, 0.3),
      item("c", 15, 0.15),
      item("d", 5, 0.05),
    ];

    expect(withOther(items, 3, "Other", item)).toEqual([
      item("a", 50, 0.5),
      item("b", 30, 0.3),
      item("Other", 20, 0.2),
    ]);
  });

  test("keeps every item when they fit", () => {
    const items = [item("a", 1, 1)];
    expect(withOther(items, 3, "Other", item)).toBe(items);
  });
});

describe("seriesColours", () => {
  test("uses the seat order for the number of series", () => {
    expect(seriesColours(["a", "b", "c"])).toEqual([
      CHART_COLOURS[0],
      CHART_COLOURS[2],
      CHART_COLOURS[1],
    ]);
  });

  test("gives grouped series a neutral colour", () => {
    const colours = seriesColours(["14/stable", "16/stable", "Other channels"]);
    expect(colours[0]).not.toBe(colours[1]);
    expect(colours[2]).toBe(OTHER_COLOUR);
  });
});
