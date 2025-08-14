import "reflect-metadata";
import { app, BrowserWindow, session } from "electron";
import started from "electron-squirrel-startup";
import { container, Lifecycle } from "tsyringe";
import { DisposableStore } from "../shared/lifecycle";
import { CapturerMainService } from "./features/capturer/capturer-main-service";
import { registerBuiltinCommands } from "./features/commands/commands-builtin";
import { CommandsService } from "./features/commands/commands-service";
import { EnvironmentService } from "./features/environment/environment-service";
import { FileService } from "./features/file/file-service";
import { LifecycleMainPhase, LifecycleMainService } from "./features/lifecycle/lifecycle-main-service";
import { ConfigurationService } from "./features/settings/configuration-service";
import { ShortcutsService } from "./features/shortcuts/shortcuts-service";
import { StorageService } from "./features/storage/storage-service";
import { ThemeMainService } from "./features/theme/theme-main-service";
import { AuxiliaryWindowsMainService } from "./features/windows/auxiliary-windows-main-service";
import { LayoutMainService } from "./features/windows/layout-main-service";
import { WindowsMainService } from "./features/windows/windows-main-service";
import { IpcRouter } from "./ipc-router";
import { ServiceIdentifiers } from "./service-identifiers";

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

const disposables = new DisposableStore();

function setupDisplayMediaRequestHandler(capturerMainService: CapturerMainService): void {
  session.defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    try {
      const result = await capturerMainService.openSelector();

      if (result?.source) {
        const { source, shareAudio } = result;
        const response: { video: Electron.DesktopCapturerSource; audio?: "loopback" } = { video: source };
        if (shareAudio) {
          response.audio = "loopback";
        }
        callback(response);
      } else {
        // The user canceled the selection, so we cancel the request.
        callback({});
      }
    } catch (error) {
      console.error("Error selecting display media:", error);
      // An error occurred, so we cancel the request.
      callback({});
    }
  });
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on("ready", async () => {
  // Register all services
  container.register(ServiceIdentifiers.ILifecycleMainService, { useClass: LifecycleMainService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.IWindowsMainService, { useClass: WindowsMainService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.IAuxiliaryWindowsMainService, { useClass: AuxiliaryWindowsMainService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.IEnvironmentService, { useClass: EnvironmentService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.ILayoutMainService, { useClass: LayoutMainService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.IConfigurationService, { useClass: ConfigurationService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.IShortcutsService, { useClass: ShortcutsService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.ICommandService, { useClass: CommandsService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.IThemeService, { useClass: ThemeMainService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.IStorageService, { useClass: StorageService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.IFileService, { useClass: FileService }, { lifecycle: Lifecycle.Singleton });
  container.register(ServiceIdentifiers.ICapturerMainService, { useClass: CapturerMainService }, { lifecycle: Lifecycle.Singleton });

  // Resolve services
  const lifecycleMainService = container.resolve<LifecycleMainService>(ServiceIdentifiers.ILifecycleMainService);
  const shortcutsService = container.resolve<ShortcutsService>(ServiceIdentifiers.IShortcutsService);
  const windowsMainService = container.resolve<WindowsMainService>(ServiceIdentifiers.IWindowsMainService);
  const capturerMainService = container.resolve<CapturerMainService>(ServiceIdentifiers.ICapturerMainService);

  // Add all services that need to be disposed to the disposable store
  disposables.add(lifecycleMainService);
  disposables.add(windowsMainService);
  disposables.add(shortcutsService);
  disposables.add(container.resolve<EnvironmentService>(ServiceIdentifiers.IEnvironmentService));
  disposables.add(container.resolve<ConfigurationService>(ServiceIdentifiers.IConfigurationService));
  disposables.add(container.resolve<CommandsService>(ServiceIdentifiers.ICommandService));
  disposables.add(container.resolve<AuxiliaryWindowsMainService>(ServiceIdentifiers.IAuxiliaryWindowsMainService));
  disposables.add(container.resolve<LayoutMainService>(ServiceIdentifiers.ILayoutMainService));
  disposables.add(container.resolve<ThemeMainService>(ServiceIdentifiers.IThemeService));
  disposables.add(container.resolve<StorageService>(ServiceIdentifiers.IStorageService));
  disposables.add(container.resolve<FileService>(ServiceIdentifiers.IFileService));
  disposables.add(capturerMainService);

  // Initialize infrastructure services first
  const storageService = container.resolve<StorageService>(ServiceIdentifiers.IStorageService);
  const configurationService = container.resolve<ConfigurationService>(ServiceIdentifiers.IConfigurationService);

  // Initialize in dependency order: FileService -> StorageService -> ConfigurationService
  await storageService.initialize();
  await configurationService.initialize();

  // Initialize other services
  await shortcutsService.initialize();
  setupDisplayMediaRequestHandler(capturerMainService);

  registerBuiltinCommands();

  const ipcRouter = new IpcRouter();
  disposables.add(ipcRouter);
  ipcRouter.initialize();

  lifecycleMainService.phase = LifecycleMainPhase.Ready;

  await windowsMainService.open();

  lifecycleMainService.phase = LifecycleMainPhase.AfterWindowOpen;

  // Register all shortcuts after initialization
  shortcutsService.registerAll();

  // Register cleanup for when app quits
  lifecycleMainService.onWillShutdown((e) => {
    e.join(Promise.resolve().then(() => disposables.dispose()));
  });

  // After a few seconds, trigger the Eventually phase for low-priority tasks
  setTimeout(() => {
    lifecycleMainService.phase = LifecycleMainPhase.Eventually;
  }, 2500);
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
//
// @zh: 此listener已被新的 LifecycleMainService 接管，它会根据平台和退出请求来决定是否退出应用。
// @en: This listener is now handled by the new LifecycleMainService, which decides whether to quit the app based on the platform and quit requests.
// app.on("window-all-closed", () => {
//   if (process.platform !== "darwin") {
//     app.quit();
//   }
// });

app.on("activate", () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    const windowsMainService = container.resolve<WindowsMainService>(ServiceIdentifiers.IWindowsMainService);
    windowsMainService.open();
  }
});
