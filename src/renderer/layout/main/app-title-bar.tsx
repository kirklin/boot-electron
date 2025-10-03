import React from "react";
import { WindowControls } from "~/renderer/components/window-controls";
import { useAppLayout } from "./context";

export interface AppTitleBarProps {
  className?: string;
  children?: React.ReactNode;
}

export function AppTitleBar({ className = "", children }: AppTitleBarProps) {
  const { config } = useAppLayout();

  if (!config.titleBar?.enabled) {
    return null;
  }

  return (
    <div
      className={`flex items-center justify-between bg-background ${className}`}
      style={{
        height: config.titleBar.height,
        WebkitAppRegion: config.titleBar.draggable ? "drag" : "no-drag",
        backgroundColor: config.titleBar.transparent ? "transparent" : undefined,
      }}
    >
      <div className="flex-1">{children}</div>
      <WindowControls />
    </div>
  );
}
