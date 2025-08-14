import type { Buffer } from "node:buffer";
import type { IEnvironmentService } from "../environment/environment-service";
import type { Event } from "~/shared/event";
import type { URI } from "~/shared/uri";
import path from "node:path";
import fs from "fs-extra";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Emitter } from "~/shared/event";
import { Disposable } from "~/shared/lifecycle";

export enum FileType {
  Unknown = 0,
  File = 1,
  Directory = 2,
  SymbolicLink = 64,
}

export interface IFileStat {
  readonly type: FileType;
  readonly resource: URI;
  readonly name: string;
  readonly size: number;
  readonly mtime: number;
  readonly ctime: number;
  readonly isDirectory: boolean;
  readonly isFile: boolean;
  readonly children?: IFileStat[];
}

export interface IFileContent {
  readonly resource: URI;
  readonly value: Buffer;
  readonly etag?: string;
  readonly mtime?: number;
  readonly ctime?: number;
  readonly size?: number;
}

export interface IWriteFileOptions {
  readonly overwrite?: boolean;
  readonly create?: boolean;
  readonly atomic?: boolean;
}

export interface IReadFileOptions {
  readonly encoding?: string;
}

export interface IFileDeleteOptions {
  readonly recursive?: boolean;
  readonly useTrash?: boolean;
}

export interface IFileChange {
  readonly type: FileChangeType;
  readonly resource: URI;
}

export enum FileChangeType {
  UPDATED = 0,
  ADDED = 1,
  DELETED = 2,
}

export class FileChangesEvent {
  constructor(private readonly changes: IFileChange[]) {}

  contains(resource: URI, type?: FileChangeType): boolean {
    return this.changes.some(change =>
      change.resource.toString() === resource.toString()
      && (type === undefined || change.type === type),
    );
  }

  affects(resource: URI): boolean {
    return this.changes.some(change =>
      change.resource.toString() === resource.toString(),
    );
  }

  getChanges(): readonly IFileChange[] {
    return this.changes;
  }
}

export interface IFileService {
  readonly _serviceBrand: undefined;

  /**
   * @en Event fired when files change
   * @zh 文件变更时触发的事件
   */
  readonly onDidFilesChange: Event<FileChangesEvent>;

  // Basic file operations (infrastructure)
  /**
   * @en Check if file or directory exists
   * @zh 检查文件或目录是否存在
   */
  exists: (resource: URI) => Promise<boolean>;

  /**
   * @en Get file/directory metadata
   * @zh 获取文件/目录元数据
   */
  stat: (resource: URI) => Promise<IFileStat>;

  /**
   * @en Read file content as buffer
   * @zh 读取文件内容为缓冲区
   */
  readFile: (resource: URI, options?: IReadFileOptions) => Promise<IFileContent>;

  /**
   * @en Read file content as string
   * @zh 读取文件内容为字符串
   */
  readFileAsString: (resource: URI, encoding?: string) => Promise<string>;

  /**
   * @en Write content to file
   * @zh 写入内容到文件
   */
  writeFile: (resource: URI, content: Buffer | string, options?: IWriteFileOptions) => Promise<IFileStat>;

  /**
   * @en Create directory
   * @zh 创建目录
   */
  createFolder: (resource: URI) => Promise<IFileStat>;

  /**
   * @en Delete file or directory
   * @zh 删除文件或目录
   */
  delete: (resource: URI, options?: IFileDeleteOptions) => Promise<void>;

  // File operations
  move: (source: URI, target: URI, overwrite?: boolean) => Promise<IFileStat>;
  copy: (source: URI, target: URI, overwrite?: boolean) => Promise<IFileStat>;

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

  private readonly _onDidFilesChange = this._register(new Emitter<FileChangesEvent>());
  readonly onDidFilesChange = this._onDidFilesChange.event;

  constructor(
    @inject(ServiceIdentifiers.IEnvironmentService)
    private readonly environmentService: IEnvironmentService,
  ) {
    super();
  }

  // Infrastructure methods
  async exists(resource: URI): Promise<boolean> {
    try {
      await fs.access(resource.fsPath);
      return true;
    } catch {
      return false;
    }
  }

  async stat(resource: URI): Promise<IFileStat> {
    const stats = await fs.stat(resource.fsPath);
    const name = path.basename(resource.fsPath);

    return {
      type: stats.isDirectory()
        ? FileType.Directory
        : stats.isSymbolicLink() ? FileType.SymbolicLink : FileType.File,
      resource,
      name,
      size: stats.size,
      mtime: stats.mtime.getTime(),
      ctime: stats.ctime.getTime(),
      isDirectory: stats.isDirectory(),
      isFile: stats.isFile(),
    };
  }

  async readFile(resource: URI, _options?: IReadFileOptions): Promise<IFileContent> {
    const value = await fs.readFile(resource.fsPath);
    const stats = await fs.stat(resource.fsPath);

    return {
      resource,
      value,
      mtime: stats.mtime.getTime(),
      ctime: stats.ctime.getTime(),
      size: stats.size,
    };
  }

  async readFileAsString(resource: URI, encoding: string = "utf8"): Promise<string> {
    return fs.readFile(resource.fsPath, encoding);
  }

  async writeFile(resource: URI, content: Buffer | string, _options?: IWriteFileOptions): Promise<IFileStat> {
    const dirPath = path.dirname(resource.fsPath);

    // Ensure directory exists
    await fs.ensureDir(dirPath);

    // Write file
    await fs.writeFile(resource.fsPath, content);

    // Emit change event
    this._onDidFilesChange.fire(new FileChangesEvent([
      { type: FileChangeType.UPDATED, resource },
    ]));

    return this.stat(resource);
  }

  async createFolder(resource: URI): Promise<IFileStat> {
    await fs.ensureDir(resource.fsPath);

    this._onDidFilesChange.fire(new FileChangesEvent([
      { type: FileChangeType.ADDED, resource },
    ]));

    return this.stat(resource);
  }

  async delete(resource: URI, options?: IFileDeleteOptions): Promise<void> {
    if (options?.useTrash) {
      const { shell } = await import("electron");
      await shell.trashItem(resource.fsPath);
    } else {
      await fs.remove(resource.fsPath);
    }

    this._onDidFilesChange.fire(new FileChangesEvent([
      { type: FileChangeType.DELETED, resource },
    ]));
  }

  async move(source: URI, target: URI, overwrite?: boolean): Promise<IFileStat> {
    await fs.move(source.fsPath, target.fsPath, { overwrite });

    this._onDidFilesChange.fire(new FileChangesEvent([
      { type: FileChangeType.DELETED, resource: source },
      { type: FileChangeType.ADDED, resource: target },
    ]));

    return this.stat(target);
  }

  async copy(source: URI, target: URI, overwrite?: boolean): Promise<IFileStat> {
    await fs.copy(source.fsPath, target.fsPath, { overwrite });

    this._onDidFilesChange.fire(new FileChangesEvent([
      { type: FileChangeType.ADDED, resource: target },
    ]));

    return this.stat(target);
  }

  // Business-specific methods (existing functionality)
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
