export interface AppLayoutConfig {
  titleBar?: {
    enabled?: boolean;
    draggable?: boolean;
    height?: number;
    transparent?: boolean;
  };
  sidebar?: {
    enabled?: boolean;
    width?: number;
    collapsible?: boolean;
    collapsed?: boolean;
    position?: "left" | "right";
  };
  header?: {
    enabled?: boolean;
    height?: number;
    sticky?: boolean;
  };
}

export interface AppLayoutState {
  sidebarCollapsed: boolean;
  currentPage: string;
}

export interface AppLayoutContextType {
  config: AppLayoutConfig;
  state: AppLayoutState;
  updateConfig: (config: Partial<AppLayoutConfig>) => void;
  updateState: (state: Partial<AppLayoutState>) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCurrentPage: (page: string) => void;
}

export type LayoutMode = "standard" | "compact" | "fullscreen" | "presentation";

export interface LayoutModeConfig {
  titleBar: boolean;
  sidebar: boolean;
  header: boolean;
  sidebarCollapsed?: boolean;
}
