export const IpcChannels = {
  // Configuration
  GET_CONFIGURATION: "configuration:get",
  SAVE_CONFIGURATION: "configuration:save",
  ON_DID_CHANGE_CONFIGURATION: "configuration:on-did-change",

  // Environment
  GET_ENVIRONMENT: "environment:get",

  // Shortcuts
  GET_KEYBINDINGS: "shortcuts:get-keybindings",

  // Commands
  COMMANDS_EXECUTE: "commands:execute",

  // Theme
  Theme: {
    SetTheme: "theme:set-theme",
    GetTheme: "theme:get-theme",
    OnThemeChanged: "theme:on-theme-changed",
  },

  // Layout
  Layout: {
    MoveWindow: "layout:move-window",
    SetWindowPosition: "layout:set-window-position",
    SetWindowBounds: "layout:set-window-bounds",
  },
};
