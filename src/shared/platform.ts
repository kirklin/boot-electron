/**
 * @en The default language.
 * @zh 默认语言。
 */
export const LANGUAGE_DEFAULT = "en";

let _isWindows = false;
let _isMacintosh = false;
let _isLinux = false;
let _isLinuxSnap = false;
let _isNative = false;
let _isWeb = false;
let _isElectron = false;
let _isIOS = false;
let _isCI = false;
let _isMobile = false;
let _locale: string | undefined;
let _language: string = LANGUAGE_DEFAULT;
let _userAgent: string | undefined;

/**
 * @en An interface for the process environment.
 * @zh 进程环境接口。
 */
export interface IProcessEnvironment {
  [key: string]: string | undefined;
}

/**
 * @en This interface is intentionally not identical to node.js
 * process because it also works in sandboxed environments
 * where the process object is implemented differently. We
 * define the properties here that we need for `platform`
 * to work and nothing else.
 * @zh 这个接口故意与 node.js 的 process 不同，
 * 因为它也适用于沙盒环境，在这些环境中 process 对象的实现方式不同。
 * 我们在这里只定义 `platform` 工作所需的属性。
 */
export interface INodeProcess {
  platform: string;
  arch: string;
  env: IProcessEnvironment;
  versions?: {
    node?: string;
    electron?: string;
    chrome?: string;
  };
  type?: string;
}

declare const navigator: any;

const $globalThis: any = globalThis;

// Safe process access
let safeProcess: INodeProcess | undefined;
if (typeof process !== "undefined") {
  safeProcess = process as INodeProcess;
}

const isElectronProcess = safeProcess && typeof safeProcess.versions?.electron === "string";
const isElectronRenderer = isElectronProcess && safeProcess?.type === "renderer";

// Native environment
if (safeProcess && typeof safeProcess.platform === "string") {
  _isWindows = (safeProcess.platform === "win32");
  _isMacintosh = (safeProcess.platform === "darwin");
  _isLinux = (safeProcess.platform === "linux");
  _isLinuxSnap = _isLinux && !!safeProcess.env?.SNAP && !!safeProcess.env?.SNAP_REVISION;
  _isElectron = isElectronProcess;
  _isCI = !!safeProcess.env?.CI || !!safeProcess.env?.BUILD_ARTIFACTSTAGINGDIRECTORY || !!safeProcess.env?.GITHUB_WORKSPACE;
  _locale = LANGUAGE_DEFAULT;
  _language = LANGUAGE_DEFAULT;
  _isNative = true;
} else if (typeof navigator === "object" && !isElectronRenderer) { // Web environment
  _userAgent = navigator.userAgent;
  _isWindows = _userAgent.includes("Windows");
  _isMacintosh = _userAgent.includes("Macintosh");
  _isIOS = (_userAgent.includes("Macintosh") || _userAgent.includes("iPad") || _userAgent.includes("iPhone")) && !!navigator.maxTouchPoints && navigator.maxTouchPoints > 0;
  _isLinux = _userAgent.includes("Linux");
  _isMobile = _userAgent?.includes("Mobi");
  _isWeb = true;
  _language = navigator.language || LANGUAGE_DEFAULT;
  _locale = navigator.language;
}

/**
 * @en The platform.
 * @zh 平台。
 */
export const Platform = {
  Web: "Web",
  Mac: "Mac",
  Linux: "Linux",
  Windows: "Windows",
} as const;

export type PlatformName = typeof Platform[keyof typeof Platform];

let _platform: PlatformName = Platform.Web;
if (_isMacintosh) {
  _platform = Platform.Mac;
} else if (_isWindows) {
  _platform = Platform.Windows;
} else if (_isLinux) {
  _platform = Platform.Linux;
}

/**
 * @en Whether the platform is Windows.
 * @zh 当前平台是否为 Windows。
 */
export const isWindows = _isWindows;

/**
 * @en Whether the platform is Macintosh.
 * @zh 当前平台是否为 Macintosh。
 */
export const isMacintosh = _isMacintosh;

/**
 * @en Whether the platform is Linux.
 * @zh 当前平台是否为 Linux。
 */
export const isLinux = _isLinux;

/**
 * @en Whether the platform is a Linux snap.
 * @zh 当前平台是否为 Linux snap。
 */
export const isLinuxSnap = _isLinuxSnap;

/**
 * @en Whether the environment is native.
 * @zh 当前环境是否为原生环境。
 */
export const isNative = _isNative;

/**
 * @en Whether the environment is Electron.
 * @zh 当前环境是否为 Electron。
 */
export const isElectron = _isElectron;

/**
 * @en Whether the environment is a web browser.
 * @zh 当前环境是否为 Web 浏览器。
 */
export const isWeb = _isWeb;

/**
 * @en Whether the environment is a web worker.
 * @zh 当前环境是否为 Web Worker。
 */
export const isWebWorker = (_isWeb && typeof $globalThis.importScripts === "function");

/**
 * @en Whether the platform is iOS.
 * @zh 当前平台是否为 iOS。
 */
export const isIOS = _isIOS;

/**
 * @en Whether the platform is a mobile device.
 * @zh 当前平台是否为移动设备。
 */
export const isMobile = _isMobile;

/**
 * @en Whether we are running in a CI environment.
 * @zh 是否在 CI 环境中运行。
 */
export const isCI = _isCI;

/**
 * @en The platform.
 * @zh 平台。
 */
export const platform = _platform;

/**
 * @en The user agent.
 * @zh 用户代理。
 */
export const userAgent = _userAgent;

/**
 * @en The language.
 * @zh 语言。
 */
export const language = _language;

/**
 * @en The locale.
 * @zh 区域设置。
 */
export const locale = _locale;

/**
 * @en The operating system.
 * @zh 操作系统。
 */
export const OperatingSystem = {
  Windows: 1,
  Macintosh: 2,
  Linux: 3,
} as const;

export type OperatingSystem_Type = typeof OperatingSystem[keyof typeof OperatingSystem];

/**
 * @en The operating system.
 * @zh 操作系统。
 */
export const OS = (_isMacintosh || _isIOS ? OperatingSystem.Macintosh : (_isWindows ? OperatingSystem.Windows : OperatingSystem.Linux));

let _isLittleEndian = true;
let _isLittleEndianComputed = false;

/**
 * @en A function to determine if the current platform is little-endian.
 * @zh 一个用来检测当前平台是否为小端序的函数。
 */
export function isLittleEndian(): boolean {
  if (!_isLittleEndianComputed) {
    _isLittleEndianComputed = true;
    const test = new Uint8Array(2);
    test[0] = 1;
    test[1] = 2;
    const view = new Uint16Array(test.buffer);
    _isLittleEndian = (view[0] === (2 << 8) + 1);
  }
  return _isLittleEndian;
}

/**
 * @en Whether the browser is Chrome.
 * @zh 当前浏览器是否为 Chrome。
 */
export const isChrome = !!(userAgent && userAgent.includes("Chrome"));

/**
 * @en Whether the browser is Firefox.
 * @zh 当前浏览器是否为 Firefox。
 */
export const isFirefox = !!(userAgent && userAgent.includes("Firefox"));

/**
 * @en Whether the browser is Safari.
 * @zh 当前浏览器是否为 Safari。
 */
export const isSafari = !!(!isChrome && (userAgent && userAgent.includes("Safari")));

/**
 * @en Whether the browser is Edge.
 * @zh 当前浏览器是否为 Edge。
 */
export const isEdge = !!(userAgent && userAgent.includes("Edg/"));

/**
 * @en Whether the platform is Android.
 * @zh 当前平台是否为 Android。
 */
export const isAndroid = !!(userAgent && userAgent.includes("Android"));

/**
 * @en A function to determine if the current macOS version is Big Sur or newer.
 * @zh 一个用来检测当前 macOS 版本是否为 Big Sur 或更新版本的函数。
 */
export function isBigSurOrNewer(osVersion: string): boolean {
  return Number.parseFloat(osVersion) >= 20;
}
