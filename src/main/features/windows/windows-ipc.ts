import type { WindowsMainService } from "./windows-main-service";
import { BrowserWindow, ipcMain } from "electron";
import { container } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { IpcChannels } from "~/shared/constants/ipc-channels";

export function registerWindowsIpc() {
  const windowsMainService = container.resolve<WindowsMainService>(ServiceIdentifiers.IWindowsMainService);

  const openMainWindowHandler = () => {
    windowsMainService.open();
  };

  const minimizeHandler = (event: Electron.IpcMainEvent) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    window?.minimize();
  };

  const maximizeHandler = (event: Electron.IpcMainEvent) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (window?.isMaximized()) {
      window.unmaximize();
    } else {
      window?.maximize();
    }
  };

  const closeHandler = (event: Electron.IpcMainEvent) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    window?.close();
  };

  ipcMain.on(IpcChannels.WINDOWS_OPEN_MAIN_WINDOW, openMainWindowHandler);
  ipcMain.on(IpcChannels.WINDOWS_MINIMIZE, minimizeHandler);
  ipcMain.on(IpcChannels.WINDOWS_MAXIMIZE, maximizeHandler);
  ipcMain.on(IpcChannels.WINDOWS_CLOSE, closeHandler);

  return {
    dispose: () => {
      ipcMain.removeListener(IpcChannels.WINDOWS_OPEN_MAIN_WINDOW, openMainWindowHandler);
      ipcMain.removeListener(IpcChannels.WINDOWS_MINIMIZE, minimizeHandler);
      ipcMain.removeListener(IpcChannels.WINDOWS_MAXIMIZE, maximizeHandler);
      ipcMain.removeListener(IpcChannels.WINDOWS_CLOSE, closeHandler);
    },
  };
}
