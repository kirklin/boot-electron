import { Settings } from "lucide-react";
import React from "react";
import { ModeToggle } from "~/renderer/components/mode-toggle";
import { Button } from "~/renderer/components/ui/button";

export interface ContentHeaderProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  showSettings?: boolean;
  onSettingsClick?: () => void;
}

export function ContentHeader({
  title,
  subtitle,
  actions,
  showSettings = true,
  onSettingsClick,
}: ContentHeaderProps) {
  return (
    <header className="flex items-center justify-between px-6 py-0 bg-background/80 backdrop-blur-sm">
      {/* 左侧标题区域 */}
      <div className="flex-1">
        {title && (
          <div>
            <h1 className="text-xl font-semibold text-foreground">{title}</h1>
            {subtitle && (
              <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
            )}
          </div>
        )}
      </div>

      {/* 右侧操作区域 */}
      <div className="flex items-center gap-2">
        {actions}

        {/* 主题切换 */}
        <ModeToggle />

        {/* 设置按钮 */}
        {showSettings && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onSettingsClick}
            className="h-8 w-8 p-0"
          >
            <Settings className="h-4 w-4" />
          </Button>
        )}
      </div>
    </header>
  );
}
