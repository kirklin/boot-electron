import React from "react";
import { cn } from "~/renderer/lib/utils/cn";
import { useAppLayout } from "./context";

export interface AppSidebarProps {
  className?: string;
  children?: React.ReactNode;
}

export function AppSidebar({
  className = "",
  children,
}: AppSidebarProps) {
  const { config } = useAppLayout();

  if (!config.sidebar?.enabled) {
    return null;
  }

  const defaultWidth = config.sidebar.defaultWidth || 220;
  const position = config.sidebar.position || "left";

  return (
    <aside
      className={cn(
        "flex-shrink-0 bg-muted/50",
        className,
      )}
      style={{
        width: defaultWidth,
        order: position === "right" ? 1 : -1,
      }}
    >
      {/* 内容区域 */}
      <div className="h-full overflow-hidden">
        {children}
      </div>
    </aside>
  );
}
