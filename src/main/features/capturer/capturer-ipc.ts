import type { CapturerMainService } from "./capturer-main-service";
import type { IDisposable } from "~/shared/lifecycle";
import { ipcMain } from "electron";
import { container } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { IpcChannels } from "~/shared/constants/ipc-channels";
import { toDisposable } from "~/shared/lifecycle";

export function registerCapturerIpc(): IDisposable {
  const capturerService = container.resolve<CapturerMainService>(ServiceIdentifiers.ICapturerMainService);

  ipcMain.handle(IpcChannels.CAPTURER_GET_SOURCES, () => {
    return capturerService.getSources();
  });

  ipcMain.on(IpcChannels.CAPTURER_SELECT_SOURCE, (_, { id, shareAudio }: { id: string; shareAudio: boolean }) => {
    capturerService.selectSource(id, shareAudio);
  });

  return toDisposable(() => {
    ipcMain.removeHandler(IpcChannels.CAPTURER_GET_SOURCES);
    ipcMain.removeAllListeners(IpcChannels.CAPTURER_SELECT_SOURCE);
  });
}
