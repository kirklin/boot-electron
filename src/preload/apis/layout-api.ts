import type { Rectangle } from "electron";
import { ipcRenderer } from "electron";
import { IpcChannels } from "~/shared/constants/ipc-channels";

export const layoutApi = {
  moveWindow: (dx: number, dy: number) =>
    ipcRenderer.invoke(IpcChannels.Layout.MoveWindow, dx, dy),
  setWindowPosition: (x: number, y: number) =>
    ipcRenderer.invoke(IpcChannels.Layout.SetWindowPosition, x, y),
  setWindowBounds: (bounds: Partial<Rectangle>) =>
    ipcRenderer.invoke(IpcChannels.Layout.SetWindowBounds, bounds),
};
