import type { IpcMainInvokeEvent, Rectangle } from "electron";
import type { ILayoutMainService } from "./layout-main-service";
import type { IDisposable } from "~/shared/lifecycle";
import { BrowserWindow, ipcMain } from "electron";
import { container } from "tsyringe";
import { IpcChannels } from "~/shared/constants/ipc-channels";
import { toDisposable } from "~/shared/lifecycle";
import { ServiceIdentifiers } from "../../service-identifiers";

export function registerLayoutIpc(): IDisposable {
  const layoutService = container.resolve<ILayoutMainService>(ServiceIdentifiers.ILayoutMainService);

  const handleMoveWindow = (
    event: IpcMainInvokeEvent,
    dx: number,
    dy: number,
  ) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (window) {
      layoutService.moveWindow(window.id, dx, dy);
    }
  };

  const handleSetWindowPosition = (
    event: IpcMainInvokeEvent,
    x: number,
    y: number,
  ) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (window) {
      layoutService.setWindowPosition(window.id, x, y);
    }
  };

  const handleSetWindowBounds = (
    event: IpcMainInvokeEvent,
    bounds: Partial<Rectangle>,
  ) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (window) {
      layoutService.setWindowBounds(window.id, bounds);
    }
  };

  ipcMain.handle(IpcChannels.Layout.MoveWindow, handleMoveWindow);
  ipcMain.handle(IpcChannels.Layout.SetWindowPosition, handleSetWindowPosition);
  ipcMain.handle(IpcChannels.Layout.SetWindowBounds, handleSetWindowBounds);

  return toDisposable(() => {
    ipcMain.removeHandler(IpcChannels.Layout.MoveWindow);
    ipcMain.removeHandler(IpcChannels.Layout.SetWindowPosition);
    ipcMain.removeHandler(IpcChannels.Layout.SetWindowBounds);
  });
}
