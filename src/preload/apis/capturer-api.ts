import type { SerializableDesktopCapturerSource } from "~/main/features/capturer/capturer-main-service";
import { ipcRenderer } from "electron";
import { IpcChannels } from "~/shared/constants/ipc-channels";

export interface ICapturerApi {
  getSources: () => Promise<SerializableDesktopCapturerSource[]>;
  selectSource: (id: string, shareAudio: boolean) => void;
}

export const capturerApi: ICapturerApi = {
  getSources: () => {
    return ipcRenderer.invoke(IpcChannels.CAPTURER_GET_SOURCES);
  },
  selectSource: (id: string, shareAudio: boolean) => {
    ipcRenderer.send(IpcChannels.CAPTURER_SELECT_SOURCE, { id, shareAudio });
  },
};
