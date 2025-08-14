import type { IFileService } from "./file-service";
import type { IDisposable } from "~/shared/lifecycle";
import { ipcMain } from "electron";
import { container } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { IpcChannels } from "~/shared/constants/ipc-channels";
import { toDisposable } from "~/shared/lifecycle";

export function registerFileIpc(): IDisposable {
  const fileService = container.resolve<IFileService>(ServiceIdentifiers.IFileService);

  // @en Save binary file using file service
  // @zh 使用文件服务保存二进制文件
  ipcMain.handle(IpcChannels.FILE_SAVE_BINARY, (_, data: ArrayBuffer, filename: string, subdir?: string) => {
    return fileService.saveBinaryFile(data, filename, subdir);
  });

  // @en Save audio file using file service
  // @zh 使用文件服务保存音频文件
  ipcMain.handle(IpcChannels.AUDIO_SAVE_FILE, (_, audioData: ArrayBuffer, format: string, filename?: string) => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const finalFilename = filename || `audio-recording-${timestamp}.${format}`;
    return fileService.saveBinaryFile(audioData, finalFilename, "audio");
  });

  // @en Open file in folder using file service
  // @zh 使用文件服务在文件夹中打开文件
  ipcMain.handle(IpcChannels.AUDIO_OPEN_FILE_IN_FOLDER, (_, filePath: string) => {
    return fileService.openFileInFolder(filePath);
  });

  return toDisposable(() => {
    ipcMain.removeHandler(IpcChannels.FILE_SAVE_BINARY);
    ipcMain.removeHandler(IpcChannels.AUDIO_SAVE_FILE);
    ipcMain.removeHandler(IpcChannels.AUDIO_OPEN_FILE_IN_FOLDER);
  });
}
