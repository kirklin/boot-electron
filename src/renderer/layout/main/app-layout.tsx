import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import { cn } from "~/renderer/lib/utils/cn";
import { AppHeader } from "./app-header";
import { AppTitleBar } from "./app-title-bar";
import { useAppLayout } from "./context";

export interface AppLayoutProps {
  className?: string;
  sidebarContent?: React.ReactNode;
  headerContent?: React.ReactNode;
  titleBarContent?: React.ReactNode;
  children?: React.ReactNode;
}

export function AppLayout({
  className = "",
  sidebarContent,
  headerContent,
  titleBarContent,
  children,
}: AppLayoutProps) {
  const { config } = useAppLayout();

  const sidebarEnabled = config.sidebar?.enabled;
  const resizable = config.sidebar?.resizable ?? true;
  const defaultWidth = config.sidebar?.defaultWidth || 220;
  const minWidth = config.sidebar?.minWidth || 200;
  const maxWidth = config.sidebar?.maxWidth || 400;

  // 使用state来管理侧边栏宽度，这样可以确保宽度固定
  const [sidebarWidth, setSidebarWidth] = useState(defaultWidth);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!resizable) {
      return;
    }

    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = startWidth + (e.clientX - startX);
      const clampedWidth = Math.min(Math.max(newWidth, minWidth), maxWidth);
      setSidebarWidth(clampedWidth);
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  return (
    <div className={cn("flex h-screen w-full bg-background", className)}>
      {sidebarEnabled && (
        <>
          {/* 左侧：侧边栏区域 */}
          <div
            className="bg-muted/50 flex flex-col flex-shrink-0"
            style={{ width: sidebarWidth }}
          >
            {/* 侧边栏顶部空间 - 对应titlebar高度，支持拖拽 */}
            <div
              className="flex-shrink-0"
              style={{
                height: config.titleBar?.height || 32,
                WebkitAppRegion: config.titleBar?.draggable ? "drag" : "no-drag",
              }}
            />
            {/* 侧边栏内容 */}
            <div className="flex-1 overflow-hidden">
              {sidebarContent}
            </div>
          </div>

          {/* 调整大小的handle */}
          {resizable && (
            <div
              className="w-1 cursor-col-resize flex-shrink-0 hover:cursor-col-resize"
              onMouseDown={handleMouseDown}
            />
          )}
        </>
      )}

      {/* 右侧：标题栏 + 主内容区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 标题栏 - 只在右侧 */}
        <AppTitleBar>
          {titleBarContent}
        </AppTitleBar>

        {/* 主内容区 */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* 页面头部 */}
          <AppHeader>
            {headerContent}
          </AppHeader>

          {/* 页面内容 */}
          <div className="flex-1 overflow-auto">
            {children || <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
}
