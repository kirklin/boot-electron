import { registerCommandsIpc } from "~/main/features/commands/commands-ipc";
import { registerConfigurationIpc } from "~/main/features/settings/configuration-ipc";
import { Disposable } from "~/shared/lifecycle";
import { registerEnvironmentIpc } from "./features/environment/environment-ipc";
import { registerShortcutsIpc } from "./features/shortcuts/shortcuts-ipc";
import { registerThemeIpc } from "./features/theme/theme-ipc";
import { registerLayoutIpc } from "./features/windows/layout-ipc";

export class IpcRouter extends Disposable {
  initialize() {
    const configurationIpcDisposable = registerConfigurationIpc();
    this._register(configurationIpcDisposable);

    const environmentIpcDisposable = registerEnvironmentIpc();
    this._register(environmentIpcDisposable);

    const shortcutsIpcDisposable = registerShortcutsIpc();
    this._register(shortcutsIpcDisposable);

    const commandsIpcDisposable = registerCommandsIpc();
    this._register(commandsIpcDisposable);

    const themeIpcDisposable = registerThemeIpc();
    this._register(themeIpcDisposable);

    const layoutIpcDisposable = registerLayoutIpc();
    this._register(layoutIpcDisposable);

    console.log("IPC Router Initialized");
  }
}
