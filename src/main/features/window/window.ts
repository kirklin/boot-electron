import type { BrowserWindow } from "electron";
import type { UnloadReason } from "../lifecycle/lifecycle-main-service";
import type { Event } from "~/shared/event";
import type { IDisposable } from "~/shared/lifecycle";

export interface IBaseWindow extends IDisposable {
  // Events
  readonly onDidClose: Event<void>;
  readonly onDidMaximize: Event<void>;
  readonly onDidUnmaximize: Event<void>;
  readonly onDidEnterFullScreen: Event<void>;
  readonly onDidLeaveFullScreen: Event<void>;
  readonly onDidChangeAlwaysOnTop: Event<boolean>;
  readonly onDidTriggerSystemContextMenu: Event<{ x: number; y: number }>;

  // Properties
  readonly id: number;
  readonly win: BrowserWindow | undefined;
  readonly lastFocusTime: number;
  readonly isFullScreen: boolean;

  // Methods
  focus: () => void;
  load: (route?: string) => void;
  reload: () => void;
  toggleFullScreen: () => void;
  getBounds: () => Electron.Rectangle;
  openDevTools: () => void;
}

export interface IApplicationWindow extends IBaseWindow {
  readonly isReady: boolean;
  ready: () => Promise<IApplicationWindow>;
  setReady: () => void;
  send: (channel: string, ...args: any[]) => void;
}

export interface IAuxiliaryWindow extends IBaseWindow {
  readonly parentId: number;
  readonly key?: string;
}
