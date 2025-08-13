import React from "react";
import { useAppLayout } from "./context";

export interface AppHeaderProps {
  className?: string;
  children?: React.ReactNode;
}

export function AppHeader({ className = "", children }: AppHeaderProps) {
  const { config } = useAppLayout();

  if (!config.header?.enabled) {
    return null;
  }

  return (
    <header
      className={`bg-background ${config.header.sticky ? "sticky top-0 z-10" : ""} ${className}`}
      style={{
        height: config.header.height,
        WebkitAppRegion: "no-drag",
      }}
    >
      {children}
    </header>
  );
}
