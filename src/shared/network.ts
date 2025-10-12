/**
 * @en Network and URI utilities for file path handling across environments
 * @zh 网络和 URI 工具，用于跨环境处理文件路径
 */

import path from "node:path";
import { isNative } from "./platform";
import { URI } from "./uri";

/**
 * @en URI schemes used in the application
 * @zh 应用中使用的 URI schemes
 */
export const Schemas = {
  /**
   * @en File system scheme
   * @zh 文件系统 scheme
   */
  file: "file",

  /**
   * @en HTTP scheme
   * @zh HTTP scheme
   */
  http: "http",

  /**
   * @en HTTPS scheme
   * @zh HTTPS scheme
   */
  https: "https",

  /**
   * @en Data URI scheme
   * @zh 数据 URI scheme
   */
  data: "data",

  /**
   * @en App-specific file resource scheme for secure file loading
   * @zh 应用专用的文件资源 scheme，用于安全文件加载
   */
  appFileResource: "boot-electron-file",
} as const;

/**
 * @en Check if a target URI or string matches a specific scheme
 * @zh 检查目标 URI 或字符串是否匹配特定的 scheme
 */
export function matchesScheme(target: URI | string, scheme: string): boolean {
  if (URI.isUri(target)) {
    return target.scheme.toLowerCase() === scheme.toLowerCase();
  }
  return target.toLowerCase().startsWith(`${scheme.toLowerCase()}:`);
}

/**
 * @en Check if a target URI or string matches any of the given schemes
 * @zh 检查目标 URI 或字符串是否匹配任意给定的 scheme
 */
export function matchesSomeScheme(target: URI | string, ...schemes: string[]): boolean {
  return schemes.some(scheme => matchesScheme(target, scheme));
}

/**
 * @en A string pointing to a path inside the app. It should not begin with ./ or ../
 * @zh 指向应用内部路径的字符串。不应以 ./ 或 ../ 开头
 */
export type AppResourcePath = string;

/**
 * @en Authority used for app-specific URIs
 * @zh 应用专用 URI 使用的 authority
 */
export const APP_AUTHORITY = "boot-electron-app";

/**
 * @en FileAccess utility for handling file paths across development and production environments
 * @zh FileAccess 工具类，用于处理开发和生产环境的文件路径
 *
 * @en Architecture:
 * - Development: Uses file:// URIs with absolute paths
 * - Production: Uses relative paths within ASAR archive
 * @zh 架构：
 * - 开发环境：使用带绝对路径的 file:// URI
 * - 生产环境：使用 ASAR 归档内的相对路径
 */
class FileAccessImpl {
  private static readonly FALLBACK_AUTHORITY = APP_AUTHORITY;

  /**
   * @en Returns a URI to use in contexts where the browser is responsible for loading (e.g. fetch()) or when used within the DOM
   * @zh 返回用于浏览器负责加载的上下文中的 URI（例如 fetch()）或在 DOM 中使用时的 URI
   */
  asBrowserUri(resourcePath: AppResourcePath | ""): URI {
    const uri = this.toUri(resourcePath);
    return this.uriToBrowserUri(uri);
  }

  /**
   * @en Converts a URI to a browser-compatible URI
   * @zh 将 URI 转换为浏览器兼容的 URI
   */
  uriToBrowserUri(uri: URI): URI {
    // Convert file:// to app-file:// for native environments
    if (
      uri.scheme === Schemas.file
      && isNative
    ) {
      return uri.with({
        scheme: Schemas.appFileResource,
        // Provide an authority for origin/network purposes
        authority: uri.authority || FileAccessImpl.FALLBACK_AUTHORITY,
      });
    }

    return uri;
  }

  /**
   * @en Returns the `file` URI to use in contexts where node.js is responsible for loading
   * @zh 返回在 node.js 负责加载的上下文中使用的 `file` URI
   */
  asFileUri(resourcePath: AppResourcePath | ""): URI {
    const uri = this.toUri(resourcePath);
    return this.uriToFileUri(uri);
  }

  /**
   * @en Converts an app-file:// URI back to file:// URI
   * @zh 将 app-file:// URI 转换回 file:// URI
   */
  uriToFileUri(uri: URI): URI {
    // Convert app-file:// back to file://
    if (uri.scheme === Schemas.appFileResource) {
      return uri.with({
        scheme: Schemas.file,
        // Only preserve authority if it's not our fallback (for UNC paths)
        authority: uri.authority !== FileAccessImpl.FALLBACK_AUTHORITY ? uri.authority : "",
      });
    }

    return uri;
  }

  /**
   * @en Convert a resource path or URI to a URI object
   * @zh 将资源路径或 URI 转换为 URI 对象
   */
  private toUri(uriOrModule: URI | string): URI {
    if (URI.isUri(uriOrModule)) {
      return uriOrModule;
    }

    // Parse string as URI
    return URI.parse(uriOrModule);
  }

  /**
   * @en Get the renderer HTML file path for BrowserWindow.loadFile()
   * @zh 获取用于 BrowserWindow.loadFile() 的渲染器 HTML 文件路径
   *
   * @param windowName - @en Name of the window (e.g., "main_window") @zh 窗口名称（例如 "main_window"）
   * @returns @en File path suitable for BrowserWindow.loadFile() @zh 适用于 BrowserWindow.loadFile() 的文件路径
   *
   * @en In both dev and production: __dirname = .vite/build/
   * Renderer files are at: .vite/renderer/{windowName}/index.html
   * So we need: __dirname/../renderer/{windowName}/index.html
   * @zh 在开发和生产环境中：__dirname = .vite/build/
   * 渲染器文件位于：.vite/renderer/{windowName}/index.html
   * 因此我们需要：__dirname/../renderer/{windowName}/index.html
   */
  getRendererPath(windowName: string): string {
    return path.join(__dirname, `../renderer/${windowName}/index.html`);
  }
}

/**
 * @en Singleton instance of FileAccess utility
 * @zh FileAccess 工具的单例实例
 */
export const FileAccess = new FileAccessImpl();
