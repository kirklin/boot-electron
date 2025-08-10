import type { BrowserWindow } from "electron";
import type { UnloadReason } from "../lifecycle/lifecycle-main-service";
import type { IBaseWindow } from "./window";
import type { Event } from "~/shared/event";
import { Emitter } from "~/shared/event";
import { Disposable } from "~/shared/lifecycle";

export abstract class BaseWindow extends Disposable implements IBaseWindow {
  // #region Events
  private readonly _onDidClose = this._register(new Emitter<void>());
  readonly onDidClose: Event<void> = this._onDidClose.event;

  private readonly _onDidMaximize = this._register(new Emitter<void>());
  readonly onDidMaximize: Event<void> = this._onDidMaximize.event;

  private readonly _onDidUnmaximize = this._register(new Emitter<void>());
  readonly onDidUnmaximize: Event<void> = this._onDidUnmaximize.event;

  private readonly _onDidEnterFullScreen = this._register(new Emitter<void>());
  readonly onDidEnterFullScreen: Event<void> = this._onDidEnterFullScreen.event;

  private readonly _onDidLeaveFullScreen = this._register(new Emitter<void>());
  readonly onDidLeaveFullScreen: Event<void> = this._onDidLeaveFullScreen.event;

  private readonly _onDidChangeAlwaysOnTop = this._register(new Emitter<boolean>());
  readonly onDidChangeAlwaysOnTop: Event<boolean> = this._onDidChangeAlwaysOnTop.event;

  private readonly _onDidTriggerSystemContextMenu = this._register(new Emitter<{ x: number; y: number }>());
  readonly onDidTriggerSystemContextMenu: Event<{ x: number; y: number }> = this._onDidTriggerSystemContextMenu.event;
  // #endregion

  // #region Properties
  protected _win: BrowserWindow | undefined;
  get win(): BrowserWindow | undefined {
    return this._win;
  }

  get id(): number {
    return this._win!.id;
  }

  protected _lastFocusTime = -1;
  get lastFocusTime(): number {
    return this._lastFocusTime;
  }

  get isFullScreen(): boolean {
    return this._win?.isFullScreen() ?? false;
  }
  // #endregion

  constructor() {
    super();
  }

  protected registerListeners(): void {
    if (!this._win) {
      return;
    }

    this._win.on("focus", () => {
      this._lastFocusTime = Date.now();
    });

    this._win.on("maximize", () => this._onDidMaximize.fire());
    this._win.on("unmaximize", () => this._onDidUnmaximize.fire());
    this._win.on("enter-full-screen", () => this._onDidEnterFullScreen.fire());
    this._win.on("leave-full-screen", () => this._onDidLeaveFullScreen.fire());
    this._win.on("always-on-top-changed", (_event, isAlwaysOnTop) => this._onDidChangeAlwaysOnTop.fire(isAlwaysOnTop));
    this._win.on("system-context-menu", (_event, { x, y }) => this._onDidTriggerSystemContextMenu.fire({ x, y }));
    this._win.on("closed", () => {
      this._onDidClose.fire();
      this.dispose();
    });
  }

  focus() {
    this._win?.focus();
  }

  reload(): void {
    this.win?.webContents.reload();
  }

  toggleFullScreen(): void {
    if (this.win) {
      this.win.setFullScreen(!this.win.isFullScreen());
    }
  }

  getBounds(): Electron.Rectangle {
    return this._win!.getBounds();
  }

  openDevTools() {
    this._win?.webContents.openDevTools();
  }

  abstract load(route?: string): void;

  async onBeforeUnload(_reason: UnloadReason): Promise<boolean> {
    // TODO: ipc call to renderer to check for veto
    return false; // No veto
  }
}
