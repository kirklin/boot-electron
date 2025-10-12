/**
 * @en URI implementation for handling resource identifiers
 * @zh 用于处理资源标识符的 URI 实现
 *
 * @en Based on RFC 3986: https://tools.ietf.org/html/rfc3986
 * @zh 基于 RFC 3986 标准
 *
 * @example
 * ```txt
 *       foo://example.com:8042/over/there?name=ferret#nose
 *       \_/   \______________/\_________/ \_________/ \__/
 *        |           |            |            |        |
 *     scheme     authority       path        query   fragment
 * ```
 */

import { isWindows } from "./platform";

const _empty = "";
const _slash = "/";
const _regexp = /^(([^:/?#]+):)?(\/\/([^/?#]*))?([^?#]*)(\?([^#]*))?(#(.*))?/;
const _schemePattern = /^\w[\w+.-]*$/;

/**
 * @en URI components interface
 * @zh URI 组件接口
 */
export interface UriComponents {
  scheme: string;
  authority?: string;
  path?: string;
  query?: string;
  fragment?: string;
}

/**
 * @en Uniform Resource Identifier (URI) class
 * @zh 统一资源标识符 (URI) 类
 */
export class URI implements UriComponents {
  /**
   * @en URI scheme (e.g., "file", "http")
   * @zh URI scheme（例如 "file", "http"）
   */
  readonly scheme: string;

  /**
   * @en URI authority (e.g., "www.example.com", UNC server)
   * @zh URI authority（例如 "www.example.com", UNC 服务器）
   */
  readonly authority: string;

  /**
   * @en URI path
   * @zh URI 路径
   */
  readonly path: string;

  /**
   * @en URI query string
   * @zh URI 查询字符串
   */
  readonly query: string;

  /**
   * @en URI fragment
   * @zh URI 片段
   */
  readonly fragment: string;

  /**
   * @en Private constructor - use static factory methods instead
   * @zh 私有构造函数 - 请使用静态工厂方法
   */
  protected constructor(
    scheme: string,
    authority?: string,
    path?: string,
    query?: string,
    fragment?: string,
  ) {
    this.scheme = scheme || _empty;
    this.authority = authority || _empty;
    this.path = path || _empty;
    this.query = query || _empty;
    this.fragment = fragment || _empty;
  }

  /**
   * @en Check if a value is a URI instance
   * @zh 检查值是否为 URI 实例
   */
  static isUri(thing: unknown): thing is URI {
    if (thing instanceof URI) {
      return true;
    }
    if (!thing || typeof thing !== "object") {
      return false;
    }
    return (
      typeof (thing as URI).authority === "string"
      && typeof (thing as URI).fragment === "string"
      && typeof (thing as URI).path === "string"
      && typeof (thing as URI).query === "string"
      && typeof (thing as URI).scheme === "string"
      && typeof (thing as URI).fsPath === "string"
      && typeof (thing as URI).with === "function"
      && typeof (thing as URI).toString === "function"
    );
  }

  /**
   * @en Create a URI from a file system path
   * @zh 从文件系统路径创建 URI
   *
   * @param path - @en File system path @zh 文件系统路径
   *
   * @example
   * ```ts
   * URI.file('/usr/home') // file:///usr/home
   * URI.file('c:\\my\\files') // file:///c:/my/files
   * URI.file('\\\\server\\share') // file://server/share
   * ```
   */
  static file(path: string): URI {
    let authority = _empty;

    // Normalize to forward slashes on Windows
    if (isWindows) {
      path = path.replace(/\\/g, _slash);
    }

    // Check for UNC paths (Windows network shares)
    // \\server\share => file://server/share
    if (path[0] === _slash && path[1] === _slash) {
      const idx = path.indexOf(_slash, 2);
      if (idx === -1) {
        authority = path.substring(2);
        path = _slash;
      } else {
        authority = path.substring(2, idx);
        path = path.substring(idx) || _slash;
      }
    }

    return new URI("file", authority, path, _empty, _empty);
  }

  /**
   * @en Parse a URI string into a URI object
   * @zh 将 URI 字符串解析为 URI 对象
   *
   * @param value - @en URI string @zh URI 字符串
   *
   * @example
   * ```ts
   * URI.parse('http://example.com/path?query=1#fragment')
   * URI.parse('file:///usr/home')
   * ```
   */
  static parse(value: string): URI {
    const match = _regexp.exec(value);
    if (!match) {
      return new URI(_empty, _empty, _empty, _empty, _empty);
    }
    return new URI(
      match[2] || _empty,
      percentDecode(match[4] || _empty),
      percentDecode(match[5] || _empty),
      percentDecode(match[7] || _empty),
      percentDecode(match[9] || _empty),
    );
  }

  /**
   * @en Create a URI from components
   * @zh 从组件创建 URI
   *
   * @param components - @en URI components @zh URI 组件
   */
  static from(components: UriComponents): URI {
    return new URI(
      components.scheme,
      components.authority,
      components.path,
      components.query,
      components.fragment,
    );
  }

  /**
   * @en Join a URI path with path fragments
   * @zh 连接 URI 路径与路径片段
   *
   * @param uri - @en Base URI @zh 基础 URI
   * @param pathFragment - @en Path fragments to join @zh 要连接的路径片段
   *
   * @example
   * ```ts
   * const base = URI.parse('file:///usr/home');
   * URI.joinPath(base, 'project', 'src') // file:///usr/home/project/src
   * ```
   */
  static joinPath(uri: URI, ...pathFragment: string[]): URI {
    if (!uri.path) {
      throw new Error("[UriError]: cannot call joinPath on URI without path");
    }

    const segments = uri.path.split(_slash).filter(s => s.length > 0);
    for (const p of pathFragment) {
      const pathSegments = p.split(_slash).filter(s => s.length > 0);
      segments.push(...pathSegments);
    }

    const newPath = _slash + segments.join(_slash);
    return uri.with({ path: newPath });
  }

  /**
   * @en Get the file system path representation
   * @zh 获取文件系统路径表示
   *
   * @en Handles UNC paths and normalizes Windows drive letters to lower-case
   * @zh 处理 UNC 路径并将 Windows 驱动器号标准化为小写
   *
   * @example
   * ```ts
   * const u = URI.parse('file://server/c$/folder/file.txt')
   * u.authority === 'server'
   * u.path === '/c$/folder/file.txt'
   * u.fsPath === '\\\\server\\c$\\folder\\file.txt' // on Windows
   * ```
   */
  get fsPath(): string {
    return uriToFsPath(this);
  }

  /**
   * @en Create a new URI with modified parts
   * @zh 创建具有修改部分的新 URI
   *
   * @param change - @en Parts to change @zh 要修改的部分
   *
   * @example
   * ```ts
   * const uri = URI.parse('file:///usr/home')
   * uri.with({ path: '/usr/bin' }) // file:///usr/bin
   * uri.with({ scheme: 'http' }) // http:///usr/home
   * ```
   */
  with(change: {
    scheme?: string | null;
    authority?: string | null;
    path?: string | null;
    query?: string | null;
    fragment?: string | null;
  }): URI {
    if (!change) {
      return this;
    }

    let { scheme, authority, path, query, fragment } = change;

    if (scheme === undefined) {
      scheme = this.scheme;
    } else if (scheme === null) {
      scheme = _empty;
    }

    if (authority === undefined) {
      authority = this.authority;
    } else if (authority === null) {
      authority = _empty;
    }

    if (path === undefined) {
      path = this.path;
    } else if (path === null) {
      path = _empty;
    }

    if (query === undefined) {
      query = this.query;
    } else if (query === null) {
      query = _empty;
    }

    if (fragment === undefined) {
      fragment = this.fragment;
    } else if (fragment === null) {
      fragment = _empty;
    }

    // Return same instance if nothing changed
    if (
      scheme === this.scheme
      && authority === this.authority
      && path === this.path
      && query === this.query
      && fragment === this.fragment
    ) {
      return this;
    }

    return new URI(scheme, authority, path, query, fragment);
  }

  /**
   * @en Convert the URI to a string representation
   * @zh 将 URI 转换为字符串表示
   *
   * @param skipEncoding - @en Skip percent encoding (default: false) @zh 跳过百分号编码（默认：false）
   */
  toString(skipEncoding: boolean = false): string {
    return asFormatted(this, skipEncoding);
  }

  /**
   * @en Convert to JSON representation
   * @zh 转换为 JSON 表示
   */
  toJSON(): UriComponents {
    return {
      scheme: this.scheme,
      authority: this.authority,
      path: this.path,
      query: this.query,
      fragment: this.fragment,
    };
  }
}

// ---- Helper Functions ----

/**
 * @en Convert URI to file system path
 * @zh 将 URI 转换为文件系统路径
 */
function uriToFsPath(uri: URI): string {
  let value: string;

  if (uri.authority && uri.path.length > 1 && uri.scheme === "file") {
    // UNC path: file://server/share/path
    value = `//${uri.authority}${uri.path}`;
  } else if (
    uri.path.charCodeAt(0) === 47 // /
    && ((uri.path.charCodeAt(1) >= 65 && uri.path.charCodeAt(1) <= 90) // A-Z
      || (uri.path.charCodeAt(1) >= 97 && uri.path.charCodeAt(1) <= 122)) // a-z
      && uri.path.charCodeAt(2) === 58 // :
  ) {
    // Windows drive letter: file:///C:/path -> C:/path
    value = uri.path[1].toLowerCase() + uri.path.substring(2);
  } else {
    value = uri.path;
  }

  if (isWindows) {
    value = value.replace(/\//g, "\\");
  }

  return value;
}

/**
 * @en Format URI as string
 * @zh 将 URI 格式化为字符串
 */
function asFormatted(uri: URI, skipEncoding: boolean): string {
  const encoder = !skipEncoding ? encodeURIComponentFast : (s: string) => s;

  let res = "";
  const { scheme, authority, path, query, fragment } = uri;

  if (scheme) {
    res += scheme;
    res += ":";
  }

  if (authority || scheme === "file") {
    res += _slash;
    res += _slash;
  }

  if (authority) {
    res += encoder(authority);
  }

  if (path) {
    res += encoder(path);
  }

  if (query) {
    res += "?";
    res += encoder(query);
  }

  if (fragment) {
    res += "#";
    res += encoder(fragment);
  }

  return res;
}

/**
 * @en Fast URI component encoding
 * @zh 快速 URI 组件编码
 */
function encodeURIComponentFast(uriComponent: string): string {
  // For simplicity, use native encodeURIComponent
  // A full implementation would optimize like VSCode
  return encodeURIComponent(uriComponent);
}

/**
 * @en Decode percent-encoded string
 * @zh 解码百分号编码的字符串
 */
function percentDecode(str: string): string {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}
