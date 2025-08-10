import type { WebContents } from "electron";
import type { ILifecycleMainService } from "../lifecycle/lifecycle-main-service";
import type { IApplicationWindow } from "../window/window";
import type { Event } from "~/shared/event";
import { BrowserWindow } from "electron";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Emitter } from "~/shared/event";
import { Disposable, DisposableMap } from "~/shared/lifecycle";
import { ApplicationWindow } from "../window/application-window";

export interface IOpenWindowOptions {
  route?: string;
  openDevTools?: boolean;
}

export interface IWindowsCountChangedEvent {
  readonly oldCount: number;
  readonly newCount: number;
}

export interface IWindowsMainService {
  readonly _serviceBrand: undefined;

  readonly onDidChangeWindowsCount: Event<IWindowsCountChangedEvent>;
  readonly onDidOpenWindow: Event<IApplicationWindow>;
  readonly onDidDestroyWindow: Event<IApplicationWindow>;
  readonly onDidMaximizeWindow: Event<IApplicationWindow>;
  readonly onDidUnmaximizeWindow: Event<IApplicationWindow>;
  readonly onDidChangeFullScreen: Event<{ window: IApplicationWindow; fullscreen: boolean }>;

  open: (options?: IOpenWindowOptions) => Promise<IApplicationWindow>;

  sendToFocused: (channel: string, ...args: any[]) => void;
  sendToAll: (channel: string, payload?: any, windowIdsToIgnore?: number[]) => void;

  getWindows: () => readonly IApplicationWindow[];
  getWindowCount: () => number;

  getFocusedWindow: () => IApplicationWindow | undefined;
  getLastActiveWindow: () => IApplicationWindow | undefined;

  getWindow: (windowId: number) => IApplicationWindow | undefined;
  getWindowByWebContents: (webContents: WebContents) => IApplicationWindow | undefined;
}

@singleton()
export class WindowsMainService extends Disposable implements IWindowsMainService {
  declare readonly _serviceBrand: undefined;

  private readonly _onDidOpenWindow = this._register(new Emitter<IApplicationWindow>());
  readonly onDidOpenWindow = this._onDidOpenWindow.event;

  private readonly _onDidDestroyWindow = this._register(new Emitter<IApplicationWindow>());
  readonly onDidDestroyWindow = this._onDidDestroyWindow.event;

  private readonly _onDidChangeWindowsCount = this._register(new Emitter<IWindowsCountChangedEvent>());
  readonly onDidChangeWindowsCount = this._onDidChangeWindowsCount.event;

  private readonly _onDidMaximizeWindow = this._register(new Emitter<IApplicationWindow>());
  readonly onDidMaximizeWindow = this._onDidMaximizeWindow.event;

  private readonly _onDidUnmaximizeWindow = this._register(new Emitter<IApplicationWindow>());
  readonly onDidUnmaximizeWindow = this._onDidUnmaximizeWindow.event;

  private readonly _onDidChangeFullScreen = this._register(new Emitter<{ window: IApplicationWindow; fullscreen: boolean }>());
  readonly onDidChangeFullScreen = this._onDidChangeFullScreen.event;

  private readonly windows = this._register(new DisposableMap<number, IApplicationWindow>());

  constructor(@inject(ServiceIdentifiers.ILifecycleMainService) private readonly lifecycleMainService: ILifecycleMainService) {
    super();
  }

  async open(options?: IOpenWindowOptions): Promise<IApplicationWindow> {
    const newWindow = new ApplicationWindow();
    this.windows.set(newWindow.id, newWindow);

    this._onDidOpenWindow.fire(newWindow);
    this._onDidChangeWindowsCount.fire({ oldCount: this.getWindowCount() - 1, newCount: this.getWindowCount() });

    this.registerWindowListeners(newWindow);

    newWindow.load(options?.route);
    newWindow.focus();
    if (options?.openDevTools) {
      newWindow.openDevTools();
    }

    return newWindow;
  }

  sendToFocused(channel: string, ...args: any[]): void {
    const focusedWindow = this.getFocusedWindow() || this.getLastActiveWindow();
    if (focusedWindow?.win) {
      focusedWindow.win.webContents.send(channel, ...args);
    }
  }

  sendToAll(channel: string, payload?: any, windowIdsToIgnore?: number[]): void {
    const windowsToIgnore = new Set(windowIdsToIgnore);
    for (const window of this.windows.values()) {
      if (windowsToIgnore.has(window.id)) {
        continue;
      }
      if (window?.win) {
        window.win.webContents.send(channel, payload);
      }
    }
  }

  getWindows(): readonly IApplicationWindow[] {
    return Array.from(this.windows.values());
  }

  getWindowCount(): number {
    return this.windows.size;
  }

  getFocusedWindow(): IApplicationWindow | undefined {
    const window = BrowserWindow.getFocusedWindow();
    if (window) {
      return this.getWindow(window.id);
    }
    return undefined;
  }

  getLastActiveWindow(): IApplicationWindow | undefined {
    let lastFocusedWindow: IApplicationWindow | undefined;
    let maxLastFocusTime = Number.MIN_VALUE;

    for (const window of this.windows.values()) {
      if (window.lastFocusTime > maxLastFocusTime) {
        maxLastFocusTime = window.lastFocusTime;
        lastFocusedWindow = window;
      }
    }

    return lastFocusedWindow;
  }

  getWindow(windowId: number): IApplicationWindow | undefined {
    return this.windows.get(windowId);
  }

  getWindowByWebContents(webContents: WebContents): IApplicationWindow | undefined {
    const browserWindow = BrowserWindow.fromWebContents(webContents);
    if (!browserWindow) {
      return undefined;
    }
    return this.getWindow(browserWindow.id);
  }

  private registerWindowListeners(window: IApplicationWindow): void {
    window.onDidMaximize(() => this._onDidMaximizeWindow.fire(window));
    window.onDidUnmaximize(() => this._onDidUnmaximizeWindow.fire(window));
    window.onDidEnterFullScreen(() => this._onDidChangeFullScreen.fire({ window, fullscreen: true }));
    window.onDidLeaveFullScreen(() => this._onDidChangeFullScreen.fire({ window, fullscreen: false }));

    this.lifecycleMainService.registerWindow(window);

    window.onDidClose(() => {
      this._onDidDestroyWindow.fire(window);
      this.windows.deleteAndDispose(window.id);
      this._onDidChangeWindowsCount.fire({ oldCount: this.getWindowCount() + 1, newCount: this.getWindowCount() });
    });
  }
}
