/**
 * @en Safe process access for node.js, Electron renderer, and web environments
 * @zh 为 node.js、Electron 渲染进程和 Web 环境提供安全的进程访问
 */
import type { INodeProcess } from "./platform";
import { isMacintosh, isWindows } from "./platform";

let safeProcess: Omit<INodeProcess, "arch"> & { arch: string | undefined };
declare const process: INodeProcess;

// Electron renderer environment with nodeIntegration disabled
const electronGlobal = (globalThis as any).electron;
if (typeof electronGlobal !== "undefined" && typeof electronGlobal.process !== "undefined") {
  const sandboxProcess: INodeProcess = electronGlobal.process;
  safeProcess = {
    get platform() {
      return sandboxProcess.platform;
    },
    get arch() {
      return sandboxProcess.arch;
    },
    get env() {
      return sandboxProcess.env;
    },
    get versions() {
      return sandboxProcess.versions;
    },
    get type() {
      return sandboxProcess.type;
    },
  };
} else if (typeof process !== "undefined" && typeof process?.versions?.node === "string") {
  // Native node.js environment
  safeProcess = {
    get platform() {
      return process.platform;
    },
    get arch() {
      return process.arch;
    },
    get env() {
      return process.env;
    },
    get versions() {
      return process.versions;
    },
    get type() {
      return process.type;
    },
  };
} else {
  // Web environment
  safeProcess = {
    // Supported
    get platform() {
      return isWindows ? "win32" : isMacintosh ? "darwin" : "linux";
    },
    get arch(): undefined {
      return undefined; /* arch is undefined in web */
    },

    // Unsupported
    get env() {
      return {};
    },
    get versions(): undefined {
      return undefined;
    },
    get type(): undefined {
      return undefined;
    },
  };
}

/**
 * @en Provides safe access to the `env` property in node.js, Electron renderer or web environments.
 * @zh 在 node.js、Electron 渲染进程或 Web 环境中提供对 `env` 属性的安全访问。
 *
 * Note: in web, this property is hardcoded to be `{}`.
 */
export const env = safeProcess.env;

/**
 * @en Provides safe access to the `platform` property in node.js, Electron renderer or web environments.
 * @zh 在 node.js、Electron 渲染进程或 Web 环境中提供对 `platform` 属性的安全访问。
 */
export const platform = safeProcess.platform;

/**
 * @en Provides safe access to the `arch` property in node.js, Electron renderer or web environments.
 * @zh 在 node.js、Electron 渲染进程或 Web 环境中提供对 `arch` 属性的安全访问。
 *
 * Note: `arch` is `undefined` in web
 */
export const arch = safeProcess.arch;

/**
 * @en Provides safe access to the `versions` property in node.js, Electron renderer or web environments.
 * @zh 在 node.js、Electron 渲染进程或 Web 环境中提供对 `versions` 属性的安全访问。
 */
export const versions = safeProcess.versions;

/**
 * @en Provides safe access to the `type` property in node.js, Electron renderer or web environments.
 * @zh 在 node.js、Electron 渲染进程或 Web 环境中提供对 `type` 属性的安全访问。
 */
export const type = safeProcess.type;
