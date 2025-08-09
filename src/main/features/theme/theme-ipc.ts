import type { IThemeMainService } from "./theme-main-service";
import type { IDisposable } from "~/shared/lifecycle";
import type { Theme } from "~/shared/theme";
import { ipcMain } from "electron";
import { container } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { IpcChannels } from "~/shared/constants/ipc-channels";
import { toDisposable } from "~/shared/lifecycle";

export function registerThemeIpc(): IDisposable {
  const themeService = container.resolve<IThemeMainService>(ServiceIdentifiers.IThemeService);

  ipcMain.handle(IpcChannels.Theme.SetTheme, (_, theme: Theme) => {
    return themeService.setTheme(theme);
  });

  ipcMain.handle(IpcChannels.Theme.GetTheme, () => {
    return themeService.getTheme();
  });

  return toDisposable(() => {
    ipcMain.removeHandler(IpcChannels.Theme.SetTheme);
    ipcMain.removeHandler(IpcChannels.Theme.GetTheme);
  });
}
