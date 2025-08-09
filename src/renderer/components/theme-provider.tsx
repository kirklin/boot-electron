import type { Theme } from "~/shared/theme";
import { createContext, use, useEffect, useState } from "react";
import { ColorScheme } from "~/shared/theme";

interface ThemeProviderProps {
  children: React.ReactNode;
}

interface ThemeProviderState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const initialState: ThemeProviderState = {
  theme: ColorScheme.SYSTEM,
  setTheme: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(ColorScheme.SYSTEM);

  useEffect(() => {
    const handleThemeChange = (newTheme: Theme) => {
      const root = window.document.documentElement;
      root.classList.remove("light", "dark");

      let effectiveTheme = newTheme;
      if (effectiveTheme === ColorScheme.SYSTEM) {
        effectiveTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
          ? ColorScheme.DARK
          : ColorScheme.LIGHT;
      }

      root.classList.add(effectiveTheme);
    };

    window.api.theme.getTheme().then((theme) => {
      setTheme(theme);
      handleThemeChange(theme);
    });

    const unsubscribe = window.api.theme.onThemeChanged((newTheme) => {
      setTheme(newTheme);
      handleThemeChange(newTheme);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const value = {
    theme,
    setTheme: (newTheme: Theme) => {
      window.api.theme.setTheme(newTheme);
    },
  };

  return (
    <ThemeProviderContext {...props} value={value}>
      {children}
    </ThemeProviderContext>
  );
}

export function useTheme() {
  const context = use(ThemeProviderContext);

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
}
