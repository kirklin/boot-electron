import { contextBridge } from "electron";
import { commandsApi } from "./apis/commands-api";
import { configurationApi } from "./apis/configuration-api";
import { environmentApi } from "./apis/environment-api";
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
};

export type Api = typeof api;

contextBridge.exposeInMainWorld("api", api);
