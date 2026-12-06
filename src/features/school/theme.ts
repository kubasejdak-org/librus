import type { Settings } from "./types";

export const DEFAULT_THEME_COLOR = "#91d58b";

export function getThemeColors(settings: Pick<Settings, "themeColor" | "themeLightColor">) {
  const primary = isThemeColor(settings.themeColor) ? settings.themeColor.toLowerCase() : DEFAULT_THEME_COLOR;
  const light = isThemeColor(settings.themeLightColor)
    ? settings.themeLightColor.toLowerCase()
    : tintWithWhite(primary, 0.84);
  return { primary, light };
}

function tintWithWhite(color: string, whiteAmount: number): string {
  const channels = [1, 3, 5].map((offset) => {
    const channel = parseInt(color.slice(offset, offset + 2), 16);
    return Math.round(channel + (255 - channel) * whiteAmount)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

export function isThemeColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

export function themeForeground(color: string): "#000000" | "#ffffff" {
  const [red, green, blue] = [1, 3, 5].map((offset) => {
    const channel = parseInt(color.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  // Choose whichever of black and white has higher WCAG contrast against the fill.
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? "#000000" : "#ffffff";
}
