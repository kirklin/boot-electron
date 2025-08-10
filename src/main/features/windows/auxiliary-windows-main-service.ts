import type { BrowserWindowConstructorOptions, WebContents } from "electron";
import type { ILifecycleMainService } from "../lifecycle/lifecycle-main-service";
import type { IAuxiliaryWindow } from "../window/window";
import type { Event } from "~/shared/event";
import { BrowserWindow } from "electron";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Emitter } from "~/shared/event";
import { Disposable, DisposableMap } from "~/shared/lifecycle";
import { AuxiliaryWindow } from "../window/auxiliary-window";

export interface IOpenAuxiliaryWindowOptions {
  key?: string;
  route?: string;
  focusIfOpened?: boolean;
  openDevTools?: boolean;
  windowOptions?: Pick<BrowserWindowConstructorOptions, "width" | "height" | "x" | "y" | "minWidth" | "minHeight" | "maxWidth" | "maxHeight" | "movable" | "resizable" | "maximizable" | "minimizable" | "fullscreenable">;
}

export interface IAuxiliaryWindowsMainService {
  readonly _serviceBrand: undefined;

  readonly onDidMaximizeWindow: Event<IAuxiliaryWindow>;
  readonly onDidUnmaximizeWindow: Event<IAuxiliaryWindow>;
  readonly onDidChangeFullScreen: Event<{ window: IAuxiliaryWindow; fullscreen: boolean }>;
  readonly onDidChangeAlwaysOnTop: Event<{ window: IAuxiliaryWindow; alwaysOnTop: boolean }>;
  readonly onDidTriggerSystemContextMenu: Event<{ readonly window: IAuxiliaryWindow; readonly x: number; readonly y: number }>;

  open: (options?: IOpenAuxiliaryWindowOptions) => Promise<IAuxiliaryWindow | undefined>;
  getWindow: (windowId: number) => IAuxiliaryWindow | undefined;
  getWindowByWebContents: (webContents: WebContents) => IAuxiliaryWindow | undefined;

  getFocusedWindow: () => IAuxiliaryWindow | undefined;
  getLastActiveWindow: () => IAuxiliaryWindow | undefined;

  getWindows: () => readonly IAuxiliaryWindow[];
}

@singleton()
export class AuxiliaryWindowsMainService extends Disposable implements IAuxiliaryWindowsMainService {
  declare readonly _serviceBrand: undefined;

  private readonly _onDidMaximizeWindow = this._register(new Emitter<IAuxiliaryWindow>());
  readonly onDidMaximizeWindow = this._onDidMaximizeWindow.event;

  private readonly _onDidUnmaximizeWindow = this._register(new Emitter<IAuxiliaryWindow>());
  readonly onDidUnmaximizeWindow = this._onDidUnmaximizeWindow.event;

  private readonly _onDidChangeFullScreen = this._register(new Emitter<{ window: IAuxiliaryWindow; fullscreen: boolean }>());
  readonly onDidChangeFullScreen = this._onDidChangeFullScreen.event;

  private readonly _onDidChangeAlwaysOnTop = this._register(new Emitter<{ window: IAuxiliaryWindow; alwaysOnTop: boolean }>());
  readonly onDidChangeAlwaysOnTop = this._onDidChangeAlwaysOnTop.event;

  private readonly _onDidTriggerSystemContextMenu = this._register(new Emitter<{ window: IAuxiliaryWindow; x: number; y: number }>());
  readonly onDidTriggerSystemContextMenu = this._onDidTriggerSystemContextMenu.event;

  private readonly windows = this._register(new DisposableMap<number, IAuxiliaryWindow>());

  constructor(@inject(ServiceIdentifiers.ILifecycleMainService) private readonly lifecycleMainService: ILifecycleMainService) {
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

    const windowOptions = this.computeWindowOptions(parent, options?.windowOptions);
    const newWindow = new AuxiliaryWindow(parent, windowOptions, options?.key);
    this.windows.set(newWindow.id, newWindow);

    this.registerWindowListeners(newWindow);

    this.lifecycleMainService.registerAuxiliaryWindow(newWindow);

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

  getWindowByWebContents(webContents: WebContents): IAuxiliaryWindow | undefined {
    for (const window of this.windows.values()) {
      if (window.win?.webContents.id === webContents.id) {
        return window;
      }
    }
    return undefined;
  }

  getFocusedWindow(): IAuxiliaryWindow | undefined {
    const window = BrowserWindow.getFocusedWindow();
    if (window) {
      return this.getWindowByWebContents(window.webContents);
    }

    return undefined;
  }

  getLastActiveWindow(): IAuxiliaryWindow | undefined {
    let lastFocusedWindow: IAuxiliaryWindow | undefined;
    let maxLastFocusTime = Number.MIN_VALUE;

    for (const window of this.windows.values()) {
      if (window.lastFocusTime > maxLastFocusTime) {
        maxLastFocusTime = window.lastFocusTime;
        lastFocusedWindow = window;
      }
    }

    return lastFocusedWindow;
  }

  getWindows(): readonly IAuxiliaryWindow[] {
    return Array.from(this.windows.values());
  }

  private computeWindowOptions(parent: BrowserWindow, options?: IOpenAuxiliaryWindowOptions["windowOptions"]): BrowserWindowConstructorOptions {
    const parentBounds = parent.getBounds();

    const defaultOptions: BrowserWindowConstructorOptions = {
      width: 580,
      height: 640,
      x: parentBounds.x + Math.round((parentBounds.width - 580) / 2),
      y: parentBounds.y + Math.round((parentBounds.height - 640) / 2),
      frame: false,
      modal: false,
      skipTaskbar: true,
      titleBarStyle: "hidden",
    };

    return {
      ...defaultOptions,
      ...options,
    };
  }

  private registerWindowListeners(window: IAuxiliaryWindow): void {
    window.onDidMaximize(() => this._onDidMaximizeWindow.fire(window));
    window.onDidUnmaximize(() => this._onDidUnmaximizeWindow.fire(window));
    window.onDidEnterFullScreen(() => this._onDidChangeFullScreen.fire({ window, fullscreen: true }));
    window.onDidLeaveFullScreen(() => this._onDidChangeFullScreen.fire({ window, fullscreen: false }));
    window.onDidChangeAlwaysOnTop(alwaysOnTop => this._onDidChangeAlwaysOnTop.fire({ window, alwaysOnTop }));
    window.onDidTriggerSystemContextMenu(({ x, y }) => this._onDidTriggerSystemContextMenu.fire({ window, x, y }));

    window.onDidClose(() => {
      this.windows.deleteAndDispose(window.id);
    });
  }
}
