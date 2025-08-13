import { ChevronLeft, ChevronRight } from "lucide-react";
import React from "react";
import { Button } from "~/renderer/components/ui/button";
import { cn } from "~/renderer/lib/utils/cn";
import { useAppLayout } from "./context";

export interface AppSidebarProps {
  className?: string;
  children?: React.ReactNode;
  collapseTrigger?: boolean;
}

export function AppSidebar({
  className = "",
  children,
  collapseTrigger = true,
}: AppSidebarProps) {
  const { config, state, toggleSidebar } = useAppLayout();

  if (!config.sidebar?.enabled) {
    return null;
  }

  const isCollapsed = state.sidebarCollapsed;
  const width = isCollapsed ? 70 : config.sidebar.width;
  const position = config.sidebar.position || "left";

  return (
    <aside
      className={cn(
        "flex-shrink-0 bg-muted/50 transition-all duration-200 ease-in-out relative",
        className,
      )}
      style={{
        width,
        order: position === "right" ? 1 : -1,
      }}
    >
      {/* 内容区域 */}
      <div className="h-full overflow-hidden">
        {children}
      </div>

      {/* 折叠/展开按钮 */}
      {collapseTrigger && config.sidebar.collapsible && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute top-2 -right-3 z-10 h-6 w-6 p-0 rounded-full border bg-background shadow-sm"
          onClick={toggleSidebar}
          style={{ WebkitAppRegion: "no-drag" }}
        >
          {isCollapsed
            ? (
                <ChevronRight className="h-3 w-3" />
              )
            : (
                <ChevronLeft className="h-3 w-3" />
              )}
        </Button>
      )}
    </aside>
  );
}
