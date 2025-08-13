import type { AppLayoutConfig, AppLayoutContextType, AppLayoutState, LayoutMode, LayoutModeConfig } from "./types";
import React, { createContext, use, useCallback, useMemo, useState } from "react";

const AppLayoutContext = createContext<AppLayoutContextType | undefined>(undefined);

const defaultConfig: AppLayoutConfig = {
  titleBar: {
    enabled: true,
    draggable: true,
    height: 32,
    transparent: false,
  },
  sidebar: {
    enabled: true,
    width: 240,
    collapsible: true,
    collapsed: false,
    position: "left",
  },
  header: {
    enabled: false,
    height: 64,
    sticky: true,
  },
};

const defaultState: AppLayoutState = {
  sidebarCollapsed: false,
  currentPage: "",
};

const layoutModeConfigs: Record<LayoutMode, LayoutModeConfig> = {
  standard: {
    titleBar: true,
    sidebar: true,
    header: false,
    sidebarCollapsed: false,
  },
  compact: {
    titleBar: true,
    sidebar: true,
    header: false,
    sidebarCollapsed: true,
  },
  fullscreen: {
    titleBar: false,
    sidebar: false,
    header: false,
  },
  presentation: {
    titleBar: false,
    sidebar: false,
    header: false,
  },
};

export interface AppLayoutProviderProps {
  children: React.ReactNode;
  initialConfig?: Partial<AppLayoutConfig>;
  initialState?: Partial<AppLayoutState>;
}

export function AppLayoutProvider({
  children,
  initialConfig = {},
  initialState = {},
}: AppLayoutProviderProps) {
  const [config, setConfig] = useState<AppLayoutConfig>({
    ...defaultConfig,
    ...initialConfig,
  });

  const [state, setState] = useState<AppLayoutState>({
    ...defaultState,
    ...initialState,
  });

  const updateConfig = useCallback((newConfig: Partial<AppLayoutConfig>) => {
    setConfig(prev => ({
      ...prev,
      ...newConfig,
      titleBar: { ...prev.titleBar, ...newConfig.titleBar },
      sidebar: { ...prev.sidebar, ...newConfig.sidebar },
      header: { ...prev.header, ...newConfig.header },
    }));
  }, []);

  const updateState = useCallback((newState: Partial<AppLayoutState>) => {
    setState(prev => ({ ...prev, ...newState }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setState(prev => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  }, []);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setState(prev => ({ ...prev, sidebarCollapsed: collapsed }));
  }, []);

  const setCurrentPage = useCallback((page: string) => {
    setState(prev => ({ ...prev, currentPage: page }));
  }, []);

  const contextValue: AppLayoutContextType = useMemo(() => ({
    config,
    state,
    updateConfig,
    updateState,
    toggleSidebar,
    setSidebarCollapsed,
    setCurrentPage,
  }), [config, state, updateConfig, updateState, toggleSidebar, setSidebarCollapsed, setCurrentPage]);

  return (
    <AppLayoutContext value={contextValue}>
      {children}
    </AppLayoutContext>
  );
}

export function useAppLayout() {
  const context = use(AppLayoutContext);
  if (context === undefined) {
    throw new Error("useAppLayout must be used within an AppLayoutProvider");
  }
  return context;
}

export function useLayoutMode(mode: LayoutMode) {
  const { updateConfig, updateState } = useAppLayout();

  const applyLayoutMode = useCallback(() => {
    const modeConfig = layoutModeConfigs[mode];

    updateConfig({
      titleBar: { enabled: modeConfig.titleBar },
      sidebar: { enabled: modeConfig.sidebar },
      header: { enabled: modeConfig.header },
    });

    if (modeConfig.sidebarCollapsed !== undefined) {
      updateState({ sidebarCollapsed: modeConfig.sidebarCollapsed });
    }
  }, [mode, updateConfig, updateState]);

  return { applyLayoutMode };
}
