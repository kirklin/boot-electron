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

  // Capturer
  CAPTURER_GET_SOURCES: "capturer:get-sources",
  CAPTURER_SELECT_SOURCE: "capturer:select-source",
  CAPTURER_GET_SOURCE_THUMBNAIL: "capturer:get-source-thumbnail",

  // File operations
  FILE_SAVE_BINARY: "file:save-binary",
  AUDIO_SAVE_FILE: "audio:save-file",
  AUDIO_OPEN_FILE_IN_FOLDER: "audio:open-file-in-folder",

  // Windows
  WINDOWS_OPEN_MAIN_WINDOW: "windows:open-main-window",
  WINDOWS_MINIMIZE: "windows:minimize",
  WINDOWS_MAXIMIZE: "windows:maximize",
  WINDOWS_CLOSE: "windows:close",
};
