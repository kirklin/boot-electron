import React from "react";
import { Outlet } from "react-router-dom";
import { cn } from "~/renderer/lib/utils/cn";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";
import { AppTitleBar } from "./app-title-bar";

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
  return (
    <div className={cn("flex flex-col h-screen w-full bg-background", className)}>
      {/* 标题栏 */}
      <AppTitleBar>
        {titleBarContent}
      </AppTitleBar>

      {/* 主要内容区域 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 侧边栏 */}
        <AppSidebar>
          {sidebarContent}
        </AppSidebar>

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
