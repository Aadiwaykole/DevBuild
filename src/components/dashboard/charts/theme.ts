// Dark-mode chart palette (validated colorblind-safe order on a #191919 surface).
// Assign categorical colors in this fixed order; never cycle past 8.
export const SERIES = [
  "#338ced", // blue
  "#e76624", // orange
  "#00a888", // aqua
  "#d28e05", // yellow
  "#e24d8b", // magenta
  "#0aac23", // green
  "#9887ef", // violet
  "#eb6263", // red
];

export const OTHER = "#5c5c5c";

// Sequential blue ramp for magnitude (heatmap): empty -> high.
export const HEAT = ["#262626", "#0f4a96", "#1b64be", "#338ced", "#84b9f3"];

export const INK = {
  primary: "#efefef",
  secondary: "#9c9c9c",
  grid: "#303030",
  axis: "#474747",
  surface: "#191919",
};

export const axisTick = { fill: INK.secondary, fontSize: 12 };

/** Map languages (ranked by total usage) to fixed series colors. */
export function languageColorMap(ranked: { language: string }[]) {
  const map: Record<string, string> = {};
  ranked.slice(0, SERIES.length).forEach((l, i) => (map[l.language] = SERIES[i]));
  return map;
}
