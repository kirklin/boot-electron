import type { IApplicationWindow, IAuxiliaryWindow } from "../window/window";
import type { Event } from "~/shared/event";
import { app, BrowserWindow, ipcMain } from "electron";
import { singleton } from "tsyringe";
import { Barrier } from "~/shared/async";
import { Emitter } from "~/shared/event";
import { Disposable } from "~/shared/lifecycle";
import { isMacintosh } from "~/shared/platform";

/**
 * @zh 定义了应用程序生命周期的不同阶段。
 * @en Defines the different phases of the application lifecycle.
 */
export enum LifecycleMainPhase {
  /**
   * @zh 初始阶段，应用即将启动。
   * @en The initial phase, the application is about to start up.
   */
  Starting = 1,

  /**
   * @zh 服务已就绪，即将打开第一个窗口。
   * @en Services are ready, and the first window is about to open.
   */
  Ready = 2,

  /**
   * @zh 第一个窗口打开后，适合执行非启动关键任务。
   * @en After the first window has opened, suitable for non-critical startup tasks.
   */
  AfterWindowOpen = 3,

  /**
   * @zh 窗口打开一段时间后，用于执行低优先级任务。
   * @en Some time after the window has opened, for low-priority tasks.
   */
  Eventually = 4,
}

/**
 * @zh 窗口卸载的原因。
 * @en The reason for a window to unload.
 */
export enum UnloadReason {
  /**
   * @zh 窗口被关闭。
   * @en The window is being closed.
   */
  CLOSE = 1,
  /**
   * @zh 应用程序正在退出。
   * @en The application is quitting.
   */
  QUIT = 2,
  /**
   * @zh 窗口被重载。
   * @en The window is being reloaded.
   */
  RELOAD = 3,
  /**
   * @zh 窗口正在加载新的工作区。
   * @en The window is loading a new workspace.
   */
  LOAD = 4,
}

/**
 * @zh 应用程序关闭的原因。
 * @en The reason for the application to shut down.
 */
export enum ShutdownReason {
  /**
   * @zh 正常退出。
   * @en The application is quitting normally.
   */
  QUIT = 1,

  /**
   * @zh 异常退出或被强制终止。
   * @en The application is exiting abnormally or being killed.
   */
  KILL,
}

/**
 * @zh `onWillShutdown` 事件的参数对象。
 * @en The event argument for `onWillShutdown` event.
 */
export interface ShutdownEvent {
  /**
   * @zh 关闭原因。
   * @en The reason for shutting down.
   */
  reason: ShutdownReason;

  /**
   * @zh 允许其他服务加入关闭流程。
   * @en Allows other services to join the shutdown process.
   * @param promise 一个在关闭前必须完成的异步操作。
   */
  join: (promise: Promise<void>) => void;
}

/**
 * @zh 主进程生命周期服务的接口。
 * @en Interface for the main process lifecycle service.
 */
export interface ILifecycleMainService {
  readonly _serviceBrand: undefined;

  /**
   * @zh 当前的生命周期阶段。
   * @en The current lifecycle phase.
   */
  phase: LifecycleMainPhase;

  /**
   * @zh 程序是否被请求退出。
   * @en Will be true if the program was requested to quit.
   */
  readonly quitRequested: boolean;

  /**
   * @zh 在应用关闭前触发，此时仍可取消关闭。
   * @en Fired before shutting down. The shutdown can still be vetoed.
   */
  readonly onBeforeShutdown: Event<void>;

  /**
   * @zh 在确认应用即将关闭时触发，此时已无法取消。
   * @en Fired when the application is about to shut down. Veto is no longer possible.
   */
  readonly onWillShutdown: Event<ShutdownEvent>;

  /**
   * @zh 在一个窗口即将关闭时触发。
   * @en Fired before a window is closed.
   */
  readonly onBeforeCloseWindow: Event<IApplicationWindow>;

  /**
   * @zh 注册一个主窗口，使其纳入生命周期管理。
   * @en Registers a main window to be managed by the lifecycle service.
   */
  registerWindow: (window: IApplicationWindow) => void;

  /**
   * @zh 注册一个辅助窗口，使其纳入生命周期管理。
   * @en Registers an auxiliary window to be managed by the lifecycle service.
   */
  registerAuxiliaryWindow: (window: IAuxiliaryWindow) => void;

  /**
   * @zh 卸载一个窗口，会触发相应的生命周期事件。
   * @en Unloads a window, triggering the corresponding lifecycle events.
   */
  reload: (window: IApplicationWindow) => Promise<void>;

  unload: (window: IApplicationWindow, reason: UnloadReason) => Promise<boolean>;

  /**
   * @zh 重启应用程序。
   * @en Relaunches the application.
   */
  relaunch: () => Promise<void>;

  /**
   * @zh 退出应用程序。
   * @en Quits the application.
   */
  quit: () => Promise<boolean>;

  /**
   * @zh 强制终止应用程序。
   * @en Forcefully kills the application.
   */
  kill: (code?: number) => Promise<void>;

  /**
   * @zh 等待到达指定的生命周期阶段。
   * @en Returns a promise that resolves when a certain lifecycle phase has started.
   */
  when: (phase: LifecycleMainPhase) => Promise<void>;
}

/**
 * @zh 主进程生命周期服务的实现。
 * @en Implementation of the main process lifecycle service.
 */
@singleton()
export class LifecycleMainService extends Disposable implements ILifecycleMainService {
  declare readonly _serviceBrand: undefined;

  private readonly _onBeforeShutdown = this._register(new Emitter<void>());
  readonly onBeforeShutdown = this._onBeforeShutdown.event;

  private readonly _onWillShutdown = this._register(new Emitter<ShutdownEvent>());
  readonly onWillShutdown = this._onWillShutdown.event;

  private readonly _onBeforeCloseWindow = this._register(new Emitter<IApplicationWindow>());
  readonly onBeforeCloseWindow = this._onBeforeCloseWindow.event;

  private _phase = LifecycleMainPhase.Starting;
  get phase(): LifecycleMainPhase {
    return this._phase;
  }

  private _quitRequested = false;
  get quitRequested(): boolean {
    return this._quitRequested;
  }

  private windowToCloseRequest = new Set<number>();
  private oneTimeListenerTokenGenerator = 0;
  private windowCounter = 0;

  private pendingQuitPromise: Promise<boolean> | undefined = undefined;
  private pendingQuitPromiseResolve: { (veto: boolean): void } | undefined = undefined;

  private pendingWillShutdownPromise: Promise<void> | undefined = undefined;

  private readonly mapWindowIdToPendingUnload = new Map<number, Promise<boolean>>();

  private readonly phaseWhen = new Map<LifecycleMainPhase, Barrier>();

  constructor() {
    super();

    this.when(LifecycleMainPhase.Ready).then(() => {
      this.registerListeners();
      this.registerForceQuitHandlers();
    });
  }

  private registerListeners(): void {
    // 'before-quit' is the first event fired when the application is about to quit.
    // We use this to trigger our own 'onBeforeShutdown' event.
    const beforeQuitListener = () => {
      if (this._quitRequested) {
        return;
      }

      this._quitRequested = true;
      this._onBeforeShutdown.fire();

      // On macOS, if there are no windows open, we can immediately proceed with shutdown.
      if (isMacintosh && this.windowCounter === 0) {
        console.log("LifecycleMainService#before-quit: no windows open, quitting immediately");
        this.fireOnWillShutdown(ShutdownReason.QUIT);
      }
    };
    app.addListener("before-quit", beforeQuitListener);

    // 'window-all-closed' is fired when all windows have been closed.
    // On Windows and Linux, this means we should quit the app.
    // On macOS, the app should only quit if a quit was explicitly requested.
    const windowAllClosedListener = () => {
      console.log(
        `LifecycleMainService#window-all-closed: quitRequested=${this._quitRequested}, isMacintosh=${isMacintosh}`,
      );
      if (this._quitRequested || !isMacintosh) {
        app.quit();
      }
    };
    app.addListener("window-all-closed", windowAllClosedListener);

    // 'will-quit' is the final event before the app quits.
    // We prevent the default behavior to allow for asynchronous cleanup.
    app.once("will-quit", (e) => {
      e.preventDefault();
      console.log("LifecycleMainService#will-quit: running shutdown sequence");

      const shutdownPromise = this.fireOnWillShutdown(ShutdownReason.QUIT);

      shutdownPromise.finally(async () => {
        this.resolvePendingQuitPromise(false); // No veto at this point

        // Cleanup listeners and quit for real
        app.removeListener("before-quit", beforeQuitListener);
        app.removeListener("window-all-closed", windowAllClosedListener);
        app.quit();
      });
    });
  }

  private registerForceQuitHandlers(): void {
    // Handle force quit signals (Ctrl+C, WebStorm stop, etc.)
    const handleForceQuit = () => {
      console.log("Force quit signal received, cleaning up...");
      this.kill().catch((error) => {
        console.error("Error during force quit cleanup:", error);
        process.exit(1);
      });
    };

    process.on("SIGINT", handleForceQuit); // Ctrl+C
    process.on("SIGTERM", handleForceQuit); // Kill signal
    process.on("SIGQUIT", handleForceQuit); // Quit signal

    // Clean up listeners when the service is disposed
    this._register({
      dispose: () => {
        process.removeListener("SIGINT", handleForceQuit);
        process.removeListener("SIGTERM", handleForceQuit);
        process.removeListener("SIGQUIT", handleForceQuit);
      },
    });
  }

  async fireOnWillShutdown(reason: ShutdownReason): Promise<void> {
    if (this.pendingWillShutdownPromise) {
      return this.pendingWillShutdownPromise;
    }

    const joiners: Promise<void>[] = [];
    this._onWillShutdown.fire({
      reason,
      join(promise) {
        joiners.push(promise);
      },
    });

    this.pendingWillShutdownPromise = (async () => {
      await Promise.allSettled(joiners);
    })();

    return this.pendingWillShutdownPromise;
  }

  set phase(value: LifecycleMainPhase) {
    if (value < this.phase) {
      throw new Error("Lifecycle phase cannot go backwards.");
    }
    if (this._phase === value) {
      return;
    }

    this._phase = value;
    const barrier = this.phaseWhen.get(this._phase);
    if (barrier) {
      barrier.open();
      this.phaseWhen.delete(this._phase);
    }
  }

  async when(phase: LifecycleMainPhase): Promise<void> {
    if (phase <= this._phase) {
      return;
    }

    let barrier = this.phaseWhen.get(phase);
    if (!barrier) {
      barrier = new Barrier();
      this.phaseWhen.set(phase, barrier);
    }

    await barrier.wait();
  }

  registerWindow(window: IApplicationWindow): void {
    this.windowCounter++;

    window.win?.on("close", (e) => {
      const windowId = window.id;
      if (this.windowToCloseRequest.has(windowId)) {
        this.windowToCloseRequest.delete(windowId);
        return;
      }

      e.preventDefault();
      this.unload(window, UnloadReason.CLOSE).then((veto) => {
        if (veto) {
          this.windowToCloseRequest.delete(windowId);
          return;
        }

        this.windowToCloseRequest.add(windowId);
        this._onBeforeCloseWindow.fire(window);
        window.win?.close();
      });
    });

    window.onDidClose(() => {
      this.windowCounter--;
      if (this.windowCounter === 0 && !isMacintosh) {
        app.quit();
      }
    });
  }

  registerAuxiliaryWindow(window: IAuxiliaryWindow): void {
    window.win?.on("close", (e) => {
      /**
       * @zh 当应用开始退出流程时 (`quitRequested`)，我们阻止辅助窗口的默认关闭行为。
       * Electron 默认会先销毁所有辅助窗口，这可能导致状态保存等清理工作失败。
       * 通过阻止默认行为，我们将关闭控制权交还给主窗口的生命周期管理，从而确保所有窗口都能被优雅地处理。
       *
       * @en When the application's quit process has started (`quitRequested`), we prevent the default closing behavior of the auxiliary window.
       * Electron's default is to destroy all auxiliary windows first, which can interrupt cleanup tasks like state saving.
       * By preventing this, we allow the main window's lifecycle to manage the shutdown, ensuring all windows are handled gracefully.
       */
      if (this._quitRequested) {
        e.preventDefault();
      }
    });
  }

  async reload(window: IApplicationWindow): Promise<void> {
    const veto = await this.unload(window, UnloadReason.RELOAD);
    if (!veto) {
      window.reload();
    }
  }

  unload(window: IApplicationWindow, reason: UnloadReason): Promise<boolean> {
    const pendingUnloadPromise = this.mapWindowIdToPendingUnload.get(window.id);
    if (pendingUnloadPromise) {
      return pendingUnloadPromise;
    }

    const unloadPromise = this.doUnload(window, reason).finally(() => {
      this.mapWindowIdToPendingUnload.delete(window.id);
    });
    this.mapWindowIdToPendingUnload.set(window.id, unloadPromise);

    return unloadPromise;
  }

  private async doUnload(window: IApplicationWindow, reason: UnloadReason): Promise<boolean> {
    if (!window.isReady) {
      return false;
    }

    const windowUnloadReason = this._quitRequested ? UnloadReason.QUIT : reason;

    const veto = await this.onBeforeUnloadWindowInRenderer(window, windowUnloadReason);
    if (veto) {
      return this.handleWindowUnloadVeto(veto);
    }

    return false;
  }

  private handleWindowUnloadVeto(veto: boolean): boolean {
    if (!veto) {
      return false;
    }

    this.resolvePendingQuitPromise(true);
    this._quitRequested = false;

    return true;
  }

  private resolvePendingQuitPromise(veto: boolean): void {
    if (this.pendingQuitPromiseResolve) {
      this.pendingQuitPromiseResolve(veto);
      this.pendingQuitPromiseResolve = undefined;
      this.pendingQuitPromise = undefined;
    }
  }

  private onBeforeUnloadWindowInRenderer(
    window: IApplicationWindow,
    reason: UnloadReason,
  ): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      const oneTimeEventToken = this.oneTimeListenerTokenGenerator++;
      const okChannel = `app:ok-unload-${oneTimeEventToken}`;
      const cancelChannel = `app:cancel-unload-${oneTimeEventToken}`;

      ipcMain.once(okChannel, () => resolve(false));
      ipcMain.once(cancelChannel, () => resolve(true));

      window.send("app:on-before-unload", { okChannel, cancelChannel, reason });
    });
  }

  quit(): Promise<boolean> {
    if (this.pendingQuitPromise) {
      return this.pendingQuitPromise;
    }

    this.pendingQuitPromise = new Promise((resolve) => {
      this.pendingQuitPromiseResolve = resolve;
      app.quit();
    });

    return this.pendingQuitPromise;
  }

  async relaunch(): Promise<void> {
    const veto = await this.quit();
    if (!veto) {
      app.relaunch();
    }
  }

  async kill(code?: number): Promise<void> {
    await this.fireOnWillShutdown(ShutdownReason.KILL);

    for (const window of BrowserWindow.getAllWindows()) {
      window.destroy();
    }

    app.exit(code);
  }
}
