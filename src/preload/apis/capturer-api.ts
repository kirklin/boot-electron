import type { SerializableDesktopCapturerSource } from "~/main/features/capturer/capturer-main-service";
import { ipcRenderer } from "electron";
import { IpcChannels } from "~/shared/constants/ipc-channels";

export interface ICapturerApi {
  getSources: () => Promise<Omit<SerializableDesktopCapturerSource, "thumbnail">[]>;
  selectSource: (id: string, shareAudio: boolean) => void;
  getSourceThumbnail: (id: string) => Promise<string | undefined>;
}

export const capturerApi: ICapturerApi = {
  getSources: () => {
    return ipcRenderer.invoke(IpcChannels.CAPTURER_GET_SOURCES);
  },
  selectSource: (id: string, shareAudio: boolean) => {
    ipcRenderer.send(IpcChannels.CAPTURER_SELECT_SOURCE, { id, shareAudio });
  },
  getSourceThumbnail: (id: string) => {
    return ipcRenderer.invoke(IpcChannels.CAPTURER_GET_SOURCE_THUMBNAIL, id);
  },
};
