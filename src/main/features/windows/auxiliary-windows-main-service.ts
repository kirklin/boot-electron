import type { IAuxiliaryWindow } from "../window/window";
import { BrowserWindow } from "electron";
import { singleton } from "tsyringe";
import { Disposable, DisposableMap } from "~/shared/lifecycle";
import { AuxiliaryWindow } from "../window/auxiliary-window";

export interface IOpenAuxiliaryWindowOptions {
  key?: string;
  route?: string;
  focusIfOpened?: boolean;
  openDevTools?: boolean;
}

export interface IAuxiliaryWindowsMainService {
  readonly _serviceBrand: undefined;
  open: (options?: IOpenAuxiliaryWindowOptions) => Promise<IAuxiliaryWindow | undefined>;
  getWindow: (windowId: number) => IAuxiliaryWindow | undefined;
}

@singleton()
export class AuxiliaryWindowsMainService extends Disposable implements IAuxiliaryWindowsMainService {
  declare readonly _serviceBrand: undefined;

  private readonly windows = this._register(new DisposableMap<number, IAuxiliaryWindow>());

  constructor() {
    super();
  }

  async open(options?: IOpenAuxiliaryWindowOptions): Promise<IAuxiliaryWindow | undefined> {
    if (options?.focusIfOpened && options.key) {
      for (const window of this.windows.values()) {
        if (window.key === options.key) {
          window.focus();
          return window;
        }
      }
    }

    const parent = BrowserWindow.getFocusedWindow();
    if (!parent) {
      return undefined;
    }

    const newWindow = new AuxiliaryWindow(parent, options?.key);
    this.windows.set(newWindow.id, newWindow);

    newWindow.onDidClose(() => {
      this.windows.deleteAndDispose(newWindow.id);
    });

    newWindow.load(options?.route);
    newWindow.focus();
    if (options?.openDevTools) {
      newWindow.openDevTools();
    }

    return newWindow;
  }

  getWindow(windowId: number): IAuxiliaryWindow | undefined {
    return this.windows.get(windowId);
  }
}
