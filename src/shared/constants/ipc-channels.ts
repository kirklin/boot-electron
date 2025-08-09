export const IpcChannels = {
  // Settings
  GET_SETTINGS: "settings:get",
  SAVE_SETTINGS: "settings:save",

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
};
