import { registerCommandsIpc } from "~/main/features/commands/commands-ipc";
import { registerSettingsIpc } from "~/main/features/settings/settings-ipc";
import { Disposable } from "~/shared/lifecycle";
import { registerEnvironmentIpc } from "./features/environment/environment-ipc";
import { registerShortcutsIpc } from "./features/shortcuts/shortcuts-ipc";
import { registerThemeIpc } from "./features/theme/theme-ipc";

export class IpcRouter extends Disposable {
  initialize() {
    const settingsIpcDisposable = registerSettingsIpc();
    this._register(settingsIpcDisposable);

    const environmentIpcDisposable = registerEnvironmentIpc();
    this._register(environmentIpcDisposable);

    const shortcutsIpcDisposable = registerShortcutsIpc();
    this._register(shortcutsIpcDisposable);

    const commandsIpcDisposable = registerCommandsIpc();
    this._register(commandsIpcDisposable);

    const themeIpcDisposable = registerThemeIpc();
    this._register(themeIpcDisposable);

    console.log("IPC Router Initialized");
  }
}
