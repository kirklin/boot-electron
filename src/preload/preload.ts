import { contextBridge } from "electron";
import { windowsApi } from "~/preload/apis/windows-api";
import { capturerApi } from "./apis/capturer-api";
import { commandsApi } from "./apis/commands-api";
import { configurationApi } from "./apis/configuration-api";
import { environmentApi } from "./apis/environment-api";
import { fileApi } from "./apis/file-api";
import { layoutApi } from "./apis/layout-api";
import { shortcutsApi } from "./apis/shortcuts-api";
import { themeApi } from "./apis/theme-api";

const api = {
  commands: commandsApi,
  environment: environmentApi,
  configuration: configurationApi,
  shortcuts: shortcutsApi,
  theme: themeApi,
  layout: layoutApi,
  capturer: capturerApi,
  file: fileApi,
  windows: windowsApi,
};

export type Api = typeof api;

contextBridge.exposeInMainWorld("api", api);
