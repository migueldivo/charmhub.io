// The categorical palette from the data viz design system (26.10, latest
// Figma palette, colours 1 to 12). Replace with tokens once they exist.
export const CHART_COLOURS = [
  "#E95420",
  "#830B6E",
  "#628BF8",
  "#11906D",
  "#119BBB",
  "#5226AE",
  "#A22F57",
  "#097AC9",
  "#E05D96",
  "#B63EA6",
  "#086785",
  "#6D4109",
];

// Neutral chart colour for "Other", at least 3:1 against white.
export const OTHER_COLOUR = "#8C8C8C";

// Which palette colours a chart with N series uses, in order, so
// neighbouring colours are as different as possible (data viz guidelines,
// "Series order"). Colour numbers start at 1.
const SEAT_ORDER: Record<number, number[]> = {
  1: [1],
  2: [1, 2],
  3: [1, 3, 2],
  4: [1, 2, 3, 4],
  5: [1, 3, 2, 5, 4],
  6: [1, 2, 3, 4, 5, 6],
  7: [1, 2, 3, 4, 6, 5, 7],
  8: [1, 2, 8, 3, 4, 6, 5, 7],
};

export { formatCompact, formatNumber } from "../../../../shared/formatNumber";

export const formatShare = (share: number): string => {
  if (share > 0 && share < 0.01) {
    return "<1%";
  }
  return `${Math.round(share * 100)}%`;
};

// "Up 12%", "Down 3%" or "No change". null when there's nothing to compare.
export const formatChange = (change: number | null): string | null => {
  if (change === null) {
    return null;
  }
  const percent = Math.round(Math.abs(change) * 100);
  if (percent === 0) {
    return "No change";
  }
  return `${change > 0 ? "Up" : "Down"} ${percent}%`;
};

export const isOtherSeries = (name: string): boolean =>
  name.startsWith("Other ");

// Colours for a chart's series, in legend order. "Other" series are neutral
// and don't take a seat.
export const seriesColours = (names: string[]): string[] => {
  const count = names.filter((name) => !isOtherSeries(name)).length;
  const seats =
    SEAT_ORDER[count] ?? Array.from({ length: count }, (_, i) => i + 1);
  let index = 0;
  return names.map((name) =>
    isOtherSeries(name)
      ? OTHER_COLOUR
      : CHART_COLOURS[(seats[index++] - 1) % CHART_COLOURS.length]
  );
};

// The largest items, then the rest added up into one "Other" item, so a
// chart stays readable. Items must be sorted from largest to smallest.
export const withOther = <T extends { active_models: number; share: number }>(
  items: T[],
  limit: number,
  otherName: string,
  toItem: (name: string, activeModels: number, share: number) => T
): T[] => {
  if (items.length <= limit) {
    return items;
  }
  const kept = items.slice(0, limit - 1);
  const rest = items.slice(limit - 1);
  return [
    ...kept,
    toItem(
      otherName,
      rest.reduce((sum, item) => sum + item.active_models, 0),
      rest.reduce((sum, item) => sum + item.share, 0)
    ),
  ];
};

// A round axis maximum and evenly spaced ticks from 0, for example 0, 1k,
// 2k, 3k, 4k for a maximum of 3,529.
export const niceTicks = (max: number, count = 4): number[] => {
  if (max <= 0) {
    return [0, 1];
  }
  const rough = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ??
    10 * magnitude;
  const ticks = [];
  for (let tick = 0; tick < max + step; tick += step) {
    ticks.push(Math.round(tick * 1000) / 1000);
  }
  return ticks;
};
