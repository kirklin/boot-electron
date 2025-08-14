import type { IEnvironmentService } from "../environment/environment-service";
import path from "node:path";
import fs from "fs-extra";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Disposable } from "~/shared/lifecycle";

export interface IFileService {
  readonly _serviceBrand: undefined;

  /**
   * @en Save binary data to file
   * @zh 保存二进制数据到文件
   */
  saveBinaryFile: (data: ArrayBuffer, filename: string, subdir?: string) => Promise<string>;

  /**
   * @en Open file in system file manager
   * @zh 在系统文件管理器中打开文件
   */
  openFileInFolder: (filePath: string) => Promise<boolean>;

  /**
   * @en Get temporary directory path
   * @zh 获取临时目录路径
   */
  getTempPath: (subdir?: string) => string;
}

@singleton()
export class FileService extends Disposable implements IFileService {
  readonly _serviceBrand: undefined;

  constructor(
    @inject(ServiceIdentifiers.IEnvironmentService)
    private readonly environmentService: IEnvironmentService,
  ) {
    super();
  }

  getTempPath(subdir?: string): string {
    const tempPath = path.join(this.environmentService.tmpPath, "boot-electron");
    return subdir ? path.join(tempPath, subdir) : tempPath;
  }

  async saveBinaryFile(data: ArrayBuffer, filename: string, subdir?: string): Promise<string> {
    const dirPath = this.getTempPath(subdir);
    const filePath = path.join(dirPath, filename);

    // Ensure directory exists
    await fs.ensureDir(dirPath);

    // Convert ArrayBuffer to Buffer and save
    const { Buffer } = await import("node:buffer");
    const buffer = Buffer.from(data);
    await fs.writeFile(filePath, buffer);

    console.log(`File saved to: ${filePath}`);
    return filePath;
  }

  async openFileInFolder(filePath: string): Promise<boolean> {
    try {
      const { shell } = await import("electron");
      shell.showItemInFolder(filePath);
      return true;
    } catch (error) {
      console.error("Failed to open file in folder:", error);
      return false;
    }
  }
}
