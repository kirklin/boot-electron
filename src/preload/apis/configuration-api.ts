import type { IDisposable } from "~/shared/lifecycle";
import type { AppConfiguration } from "~/shared/types/configuration";
import { ipcRenderer } from "electron";
import { IpcChannels } from "~/shared/constants/ipc-channels";

export const configurationApi = {
  get: (): Promise<AppConfiguration> => ipcRenderer.invoke(IpcChannels.GET_CONFIGURATION),
  save: (configuration: AppConfiguration): Promise<void> => ipcRenderer.invoke(IpcChannels.SAVE_CONFIGURATION, configuration),
  onDidUpdate: (callback: (configuration: AppConfiguration) => void): IDisposable => {
    const channel = IpcChannels.ON_DID_CHANGE_CONFIGURATION;
    const listener = (_: any, configuration: AppConfiguration) => callback(configuration);
    ipcRenderer.on(channel, listener);
    return {
      dispose: () => ipcRenderer.removeListener(channel, listener),
    };
  },
};
