import type { Theme } from "~/shared/theme";
import { ipcRenderer } from "electron";
import { IpcChannels } from "~/shared/constants/ipc-channels";

export const themeApi = {
  setTheme: (theme: Theme) => ipcRenderer.invoke(IpcChannels.Theme.SetTheme, theme),
  getTheme: () => ipcRenderer.invoke(IpcChannels.Theme.GetTheme),
  onThemeChanged: (callback: (theme: Theme) => void) => {
    const subscription = (_: unknown, theme: Theme) => callback(theme);
    ipcRenderer.on(IpcChannels.Theme.OnThemeChanged, subscription);
    return () => ipcRenderer.off(IpcChannels.Theme.OnThemeChanged, subscription);
  },
};
