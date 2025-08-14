import { ipcRenderer } from "electron";
import { IpcChannels } from "~/shared/constants/ipc-channels";

export interface IFileApi {
  /**
   * @en Save binary file using file service
   * @zh 使用文件服务保存二进制文件
   */
  saveBinaryFile: (data: ArrayBuffer, filename: string, subdir?: string) => Promise<string | undefined>;

  /**
   * @en Save audio file using file service
   * @zh 使用文件服务保存音频文件
   */
  saveAudioFile: (audioData: ArrayBuffer, format?: string, filename?: string) => Promise<string | undefined>;

  /**
   * @en Open file in system file manager using file service
   * @zh 使用文件服务在系统文件管理器中打开文件
   */
  openFileInFolder: (filePath: string) => Promise<boolean>;
}

export const fileApi: IFileApi = {
  saveBinaryFile: (data: ArrayBuffer, filename: string, subdir?: string) => {
    return ipcRenderer.invoke(IpcChannels.FILE_SAVE_BINARY, data, filename, subdir);
  },

  saveAudioFile: (audioData: ArrayBuffer, format = "wav", filename?: string) => {
    return ipcRenderer.invoke(IpcChannels.AUDIO_SAVE_FILE, audioData, format, filename);
  },

  openFileInFolder: (filePath: string) => {
    return ipcRenderer.invoke(IpcChannels.AUDIO_OPEN_FILE_IN_FOLDER, filePath);
  },
};
