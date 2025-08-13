import { Settings } from "lucide-react";
import React from "react";
import { ModeToggle } from "~/renderer/components/mode-toggle";
import { Button } from "~/renderer/components/ui/button";
import { BuiltinCommands } from "~/shared/constants/commands";
import { usePageHeader } from "./app-header-context";

export function AppHeaderContent() {
  const { headerData } = usePageHeader();

  const handleOpenConfiguration = () => {
    window.api.commands.executeCommand(
      BuiltinCommands.OPEN_CONFIGURATION_WINDOW,
    );
  };

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-background">
      {/* 左侧标题区域 */}
      <div className="flex-1">
        {headerData.title && (
          <div>
            <h1 className="text-xl font-semibold text-foreground">{headerData.title}</h1>
            {headerData.subtitle && (
              <p className="text-sm text-muted-foreground mt-1">{headerData.subtitle}</p>
            )}
          </div>
        )}
      </div>

      {/* 中间自定义操作区域 */}
      {headerData.actions && (
        <div className="flex items-center gap-2 mx-4">
          {headerData.actions}
        </div>
      )}

      {/* 右侧全局操作区域 */}
      <div className="flex items-center gap-2">
        {/* 主题切换 */}
        <ModeToggle />

        {/* 全局设置按钮 */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleOpenConfiguration}
          className="h-8 w-8 p-0"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
