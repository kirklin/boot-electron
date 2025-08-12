import type { DesktopCapturerSource } from "electron";
import type { IAuxiliaryWindow } from "~/main/features/window/window";
import type {
  IAuxiliaryWindowsMainService,
} from "~/main/features/windows/auxiliary-windows-main-service";
import type { Event } from "~/shared/event";
import { desktopCapturer } from "electron";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Emitter } from "~/shared/event";
import { Disposable, DisposableStore } from "~/shared/lifecycle";

export interface SerializableDesktopCapturerSource {
  id: string;
  name: string;
  thumbnail?: string;
  appIcon?: string;
  appName?: string;
}
@singleton()
export class CapturerMainService extends Disposable {
  private readonly _onSourceSelected = new Emitter<{ id: string; shareAudio: boolean }>();
  private readonly onSourceSelected: Event<{ id: string; shareAudio: boolean }> = this._onSourceSelected.event;

  constructor(
    @inject(ServiceIdentifiers.IAuxiliaryWindowsMainService)
    private readonly auxiliaryWindowsMainService: IAuxiliaryWindowsMainService,
  ) {
    super();
    this._register(this._onSourceSelected);
  }

  async getSources(): Promise<Omit<SerializableDesktopCapturerSource, "thumbnail">[]> {
    const sources = await desktopCapturer.getSources({
      types: ["window", "screen"],
      thumbnailSize: { height: 0, width: 0 },
      fetchWindowIcons: true,
    });
    const appIcons = new Map<string, string>();

    return sources.map((source) => {
      const appIconDataUrl = source.appIcon?.toDataURL();
      let appName: string | undefined;

      if (source.id.startsWith("window") && appIconDataUrl) {
        if (appIcons.has(appIconDataUrl)) {
          appName = appIcons.get(appIconDataUrl);
        } else {
          // A simple heuristic to extract app name
          appName = source.name.split(" - ")[0];
          if (appName === source.name) {
            appName = source.name.split(" — ")[0];
          }
          appIcons.set(appIconDataUrl, appName);
        }
      }

      return {
        id: source.id,
        name: source.name,
        appIcon: appIconDataUrl,
        appName,
      };
    });
  }

  async getSourceThumbnail(id: string): Promise<string | undefined> {
    const sources = await desktopCapturer.getSources({
      types: ["window", "screen"],
      thumbnailSize: { height: 720, width: 1280 },
    });

    const source = sources.find(s => s.id === id);
    if (!source) {
      return undefined;
    }

    return source.thumbnail.toDataURL();
  }

  async selectSource(id: string, shareAudio: boolean): Promise<void> {
    this._onSourceSelected.fire({ id, shareAudio });
  }

  openSelector(): Promise<{ source: DesktopCapturerSource; shareAudio: boolean } | undefined> {
    return new Promise<{ source: DesktopCapturerSource; shareAudio: boolean } | undefined>((resolve) => {
      const disposables = new DisposableStore();

      this.auxiliaryWindowsMainService
        .open({
          key: "desktop-capturer",
          route: "/desktop-capturer",
        })
        .then((window: IAuxiliaryWindow | undefined) => {
          if (!window) {
            resolve(undefined);
            return;
          }

          const onSourceSelected = (data: { id: string; shareAudio: boolean }) => {
            desktopCapturer.getSources({ types: ["window", "screen"], thumbnailSize: { height: 1080, width: 1920 } }).then((sources) => {
              const source = sources.find(s => s.id === data.id);
              if (source) {
                resolve({ source, shareAudio: data.shareAudio });
              } else {
                resolve(undefined);
              }
              disposables.dispose();
              window.win?.close();
            });
          };

          const onWindowClose = () => {
            resolve(undefined);
            disposables.dispose();
          };

          disposables.add(this.onSourceSelected(onSourceSelected));
          disposables.add(window.onDidClose(onWindowClose));
        });
    });
  }
}
