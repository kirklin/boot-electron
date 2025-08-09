import type { Theme } from "~/shared/theme";
import { BrowserWindow, nativeTheme } from "electron";
import { IpcChannels } from "~/shared/constants/ipc-channels";
import { Disposable } from "~/shared/lifecycle";

export interface IThemeMainService {
  setTheme: (theme: Theme) => Promise<void>;
  getTheme: () => Promise<Theme>;
}

export class ThemeMainService extends Disposable implements IThemeMainService {
  constructor() {
    super();
    this.initialize();
  }

  private initialize() {
    nativeTheme.on("updated", async () => {
      this.notifyThemeChanged(await this.getTheme());
    });
  }

  private notifyThemeChanged(theme: Theme) {
    BrowserWindow.getAllWindows().forEach((window) => {
      window.webContents.send(IpcChannels.Theme.OnThemeChanged, theme);
    });
  }

  async setTheme(theme: Theme): Promise<void> {
    nativeTheme.themeSource = theme;
  }

  async getTheme(): Promise<Theme> {
    return nativeTheme.themeSource as Theme;
  }
}
