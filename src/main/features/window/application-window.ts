import type { IApplicationWindow } from "./window";
import path from "node:path";
import { BrowserWindow } from "electron";
import { Barrier } from "~/shared/async";
import { toDisposable } from "~/shared/lifecycle";
import { FileAccess } from "~/shared/network";
import { BaseWindow } from "./base-window";

export class ApplicationWindow extends BaseWindow implements IApplicationWindow {
  private _isReady = false;
  get isReady(): boolean {
    return this._isReady;
  }

  private readonly whenReady = new Barrier();

  constructor() {
    super();

    this._win = new BrowserWindow({
      width: 1280,
      height: 800,
      titleBarStyle: "hidden",
      trafficLightPosition: { x: 10, y: 10 },
      webPreferences: {
        preload: path.join(__dirname, "/preload.js"),
      },
    });
    this._lastFocusTime = Date.now();

    this.registerListeners();
    this._register(toDisposable(() => this._win?.destroy()));
  }

  ready(): Promise<IApplicationWindow> {
    return this.whenReady.wait().then(() => this);
  }

  setReady(): void {
    this._isReady = true;
    this.whenReady.open();
  }

  load(route?: string) {
    const url = MAIN_WINDOW_VITE_DEV_SERVER_URL;
    const hash = route ? `#${route}` : "";

    if (url) {
      this._win?.loadURL(`${url}${hash}`);
    } else {
      const filePath = FileAccess.getRendererPath(MAIN_WINDOW_VITE_NAME);
      this._win?.loadFile(filePath, { hash });
    }
  }

  send(channel: string, ...args: any[]): void {
    this._win?.webContents.send(channel, ...args);
  }
}
