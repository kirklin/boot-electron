import type { PlatformName } from "~/shared/platform";
import os from "node:os";
import path from "node:path";
import { app } from "electron";
import { singleton } from "tsyringe";
import { Disposable } from "~/shared/lifecycle";
import { platform } from "~/shared/platform";
import pkg from "../../../../package.json";

export interface IEnvironmentService {
  readonly userDataPath: string;
  readonly tmpPath: string;
  readonly appName: string;
  readonly appVersion: string;
  readonly isDev: boolean;
  readonly nodeVersion: string;
  readonly chromeVersion: string;
  readonly electronVersion: string;
  readonly platform: PlatformName;
}

@singleton()
export class EnvironmentService extends Disposable implements IEnvironmentService {
  get userDataPath(): string {
    return path.join(app.getPath("userData"), "User");
  }

  get tmpPath(): string {
    return os.tmpdir();
  }

  get appName(): string {
    return pkg.name;
  }

  get appVersion(): string {
    return pkg.version;
  }

  get isDev(): boolean {
    return !app.isPackaged;
  }

  get nodeVersion(): string {
    return process.versions.node;
  }

  get chromeVersion(): string {
    return process.versions.chrome;
  }

  get electronVersion(): string {
    return process.versions.electron;
  }

  get platform(): PlatformName {
    return platform;
  }
}
