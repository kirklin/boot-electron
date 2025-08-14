import type { IConfigurationService } from "./configuration-service";
import type { IDisposable } from "~/shared/lifecycle";
import type { AppConfiguration } from "~/shared/types/configuration";
import { ipcMain, webContents } from "electron";
import { container } from "tsyringe";
import { IpcChannels } from "~/shared/constants/ipc-channels";
import { toDisposable } from "~/shared/lifecycle";
import { ServiceIdentifiers } from "../../service-identifiers";

export function registerConfigurationIpc(): IDisposable {
  const configurationService = container.resolve<IConfigurationService>(
    ServiceIdentifiers.IConfigurationService,
  );

  const onDidChangeConfiguration = async () => {
    // Get the current configuration and send it to all web contents
    const configuration = await configurationService.getConfiguration();
    for (const wc of webContents.getAllWebContents()) {
      wc.send(IpcChannels.ON_DID_CHANGE_CONFIGURATION, configuration);
    }
  };

  configurationService.onDidChangeConfiguration(onDidChangeConfiguration);

  ipcMain.handle(IpcChannels.GET_CONFIGURATION, () => {
    return configurationService.getConfiguration();
  });

  ipcMain.handle(IpcChannels.SAVE_CONFIGURATION, (_, configuration: AppConfiguration) => {
    return configurationService.saveConfiguration(configuration);
  });

  return toDisposable(() => {
    ipcMain.removeHandler(IpcChannels.GET_CONFIGURATION);
    ipcMain.removeHandler(IpcChannels.SAVE_CONFIGURATION);
    // Note: we can't properly unregister event listeners without keeping a reference
  });
}
