// Series colours from the data viz design system's chart legend.
export const CHART_COLOURS = [
  "#419ac1",
  "#bb461e",
  "#a75cc3",
  "#2c4a4e",
  "#aa6139",
  "#c559b1",
  "#43a9b2",
  "#583850",
  "#367e85",
  "#b85848",
];
export const OTHER_COLOUR = "#a3a3a3";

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

export const seriesColours = (names: string[]): string[] => {
  let index = 0;
  return names.map((name) =>
    isOtherSeries(name)
      ? OTHER_COLOUR
      : CHART_COLOURS[index++ % CHART_COLOURS.length]
  );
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
