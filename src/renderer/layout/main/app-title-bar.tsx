import React from "react";
import { useAppLayout } from "./context";

export interface AppTitleBarProps {
  className?: string;
  children?: React.ReactNode;
}

export function AppTitleBar({ className = "", children }: AppTitleBarProps) {
  const { config, state } = useAppLayout();

  if (!config.titleBar?.enabled) {
    return null;
  }

  const sidebarWidth = config.sidebar?.enabled
    ? (state.sidebarCollapsed ? 70 : config.sidebar.width || 240)
    : 0;

  return (
    <div
      className={`flex items-center justify-between relative ${className}`}
      style={{
        height: config.titleBar.height,
        WebkitAppRegion: config.titleBar.draggable ? "drag" : "no-drag",
        backgroundColor: config.titleBar.transparent ? "transparent" : undefined,
      }}
    >
      {/*
        分割背景设计说明：
        为了实现沉浸式的界面设计，titlebar需要在视觉上与下方的侧边栏和主内容区域无缝融合。
        这里使用分割背景的方式：
        1. 左侧部分匹配侧边栏的背景色 (bg-muted/50)
        2. 右侧部分匹配主内容区的背景色 (bg-background)
        3. 动态响应侧边栏的展开/折叠状态，宽度实时调整
        4. 添加与侧边栏相同的过渡动画，确保动画效果同步
        这样避免了titlebar看起来像"浮在上面"的问题，创造了现代化的分层设计效果
      */}
      {config.sidebar?.enabled && (
        <>
          {/* 左侧侧边栏区域背景 - 匹配侧边栏颜色 */}
          <div
            className="absolute top-0 left-0 h-full bg-muted/50 transition-all duration-200 ease-in-out"
            style={{ width: sidebarWidth }}
          />
          {/* 右侧主内容区域背景 - 匹配主内容区颜色 */}
          <div
            className="absolute top-0 h-full bg-background transition-all duration-200 ease-in-out"
            style={{ left: sidebarWidth, right: 0 }}
          />
        </>
      )}

      {/* 内容层 */}
      <div className="relative z-10 flex items-center justify-between w-full">
        {children}
      </div>
    </div>
  );
}
