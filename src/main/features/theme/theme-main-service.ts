import type { IConfigurationService } from "../settings/configuration-service";
import type { AppConfiguration } from "~/shared/types/configuration";
import { BrowserWindow, nativeTheme } from "electron";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { IpcChannels } from "~/shared/constants/ipc-channels";
import { Disposable } from "~/shared/lifecycle";

type Theme = AppConfiguration["theme"];

export interface IThemeMainService {
  setTheme: (theme: Theme) => Promise<void>;
  getTheme: () => Promise<Theme>;
}

@singleton()
export class ThemeMainService extends Disposable implements IThemeMainService {
  constructor(
    @inject(ServiceIdentifiers.IConfigurationService) private readonly configurationService: IConfigurationService,
  ) {
    super();
    this.initialize();
  }

  private async initialize() {
    // Listen for system theme changes
    nativeTheme.on("updated", async () => {
      const config = await this.configurationService.getConfiguration();
      // Only notify if the current theme is 'system'
      if (config.theme === "system") {
        this.notifyThemeChanged(await this.getTheme());
      }
    });

    // Listen for configuration changes
    this._register(this.configurationService.onDidChangeConfiguration(async (changeEvent) => {
      // Check if theme configuration changed
      if (changeEvent.affectsConfiguration("theme")) {
        const config = await this.configurationService.getConfiguration();
        this.applyTheme(config.theme);
        this.notifyThemeChanged(config.theme);
      }
    }));
  }

  private applyTheme(theme: Theme) {
    nativeTheme.themeSource = theme;
  }

  private notifyThemeChanged(theme: Theme) {
    BrowserWindow.getAllWindows().forEach((window) => {
      window.webContents.send(IpcChannels.Theme.OnThemeChanged, theme);
    });
  }

  async setTheme(theme: Theme): Promise<void> {
    await this.configurationService.saveConfiguration({ theme });
  }

  async getTheme(): Promise<Theme> {
    const config = await this.configurationService.getConfiguration();
    return config.theme;
  }
}
