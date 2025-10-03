import type { PlatformName } from "~/shared/platform";
import { Minus, Square, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Platform } from "~/shared/platform";
import { Button } from "./ui/button";

export function WindowControls() {
  const [platform, setPlatform] = useState<PlatformName | null>(null);

  useEffect(() => {
    window.api.environment.getEnvironment().then((env) => {
      setPlatform(env.platform);
    });
  }, []);

  // 只在 Windows 上显示自定义窗口控制按钮
  // macOS 使用原生的红绿灯按钮
  if (platform !== Platform.Windows) {
    return null;
  }

  const handleMinimize = () => {
    window.api.windows.minimize();
  };

  const handleMaximize = () => {
    window.api.windows.maximize();
  };

  const handleClose = () => {
    window.api.windows.close();
  };

  return (
    <div className="flex items-center h-full" style={{ WebkitAppRegion: "no-drag" }}>
      <Button
        variant="ghost"
        size="icon"
        className="h-full w-12 rounded-none hover:bg-accent"
        onClick={handleMinimize}
      >
        <Minus className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-full w-12 rounded-none hover:bg-accent"
        onClick={handleMaximize}
      >
        <Square className="h-3 w-3" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-full w-12 rounded-none hover:bg-destructive hover:text-destructive-foreground"
        onClick={handleClose}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
