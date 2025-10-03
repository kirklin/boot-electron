import { ipcRenderer } from "electron";
import { IpcChannels } from "~/shared/constants/ipc-channels";

export const windowsApi = {
  openMainWindow: () => {
    ipcRenderer.send(IpcChannels.WINDOWS_OPEN_MAIN_WINDOW);
  },
  minimize: () => {
    ipcRenderer.send(IpcChannels.WINDOWS_MINIMIZE);
  },
  maximize: () => {
    ipcRenderer.send(IpcChannels.WINDOWS_MAXIMIZE);
  },
  close: () => {
    ipcRenderer.send(IpcChannels.WINDOWS_CLOSE);
  },
};
