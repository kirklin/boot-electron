export interface AppLayoutConfig {
  titleBar?: {
    enabled?: boolean;
    draggable?: boolean;
    height?: number;
    transparent?: boolean;
  };
  sidebar?: {
    enabled?: boolean;
    defaultWidth?: number;
    minWidth?: number;
    maxWidth?: number;
    resizable?: boolean;
    position?: "left" | "right";
  };
  header?: {
    enabled?: boolean;
    height?: number;
    sticky?: boolean;
  };
}

export interface AppLayoutState {
  currentPage: string;
}

export interface AppLayoutContextType {
  config: AppLayoutConfig;
  state: AppLayoutState;
  updateConfig: (config: Partial<AppLayoutConfig>) => void;
  updateState: (state: Partial<AppLayoutState>) => void;
  setCurrentPage: (page: string) => void;
}

export type LayoutMode = "standard" | "compact" | "fullscreen" | "presentation";

export interface LayoutModeConfig {
  titleBar: boolean;
  sidebar: boolean;
  header: boolean;
}
