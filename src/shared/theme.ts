/**
 * Color scheme used by the OS and by color themes.
 */
export enum ColorScheme {
  DARK = "dark",
  LIGHT = "light",
  SYSTEM = "system",
}

export type Theme = ColorScheme.DARK | ColorScheme.LIGHT | ColorScheme.SYSTEM;

export interface IThemeService {
  setTheme: (theme: Theme) => Promise<void>;
  getTheme: () => Promise<Theme>;
}
