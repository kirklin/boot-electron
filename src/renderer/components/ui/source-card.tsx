import type { SerializableDesktopCapturerSource } from "~/main/features/capturer/capturer-main-service";
import { Loader2 } from "lucide-react";
import React from "react";
import { cn } from "~/renderer/lib/utils/cn";

interface SourceCardProps {
  source: SerializableDesktopCapturerSource;
  isSelected: boolean;
  onSelect: (source: SerializableDesktopCapturerSource) => void;
}

export function SourceCard({ source, isSelected, onSelect }: SourceCardProps) {
  return (
    <div
      className={cn(
        "relative cursor-pointer rounded-md overflow-hidden border-2 group",
        isSelected ? "border-primary" : "border-transparent",
      )}
      onClick={() => onSelect(source)}
    >
      <div className="aspect-video bg-muted flex items-center justify-center overflow-hidden">
        {source.thumbnail
          ? (
              <img src={source.thumbnail} alt={source.name} className="w-full h-full object-cover" />
            )
          : (
              <Loader2 className="size-10 animate-spin text-muted-foreground" />
            )}
      </div>
      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <p className="text-white font-semibold">点击开始共享</p>
      </div>
      {source.appIcon && (
        <img
          src={source.appIcon}
          alt={`${source.name} app icon`}
          className="absolute top-2 left-2 w-6 h-6 rounded-md"
        />
      )}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
        <p className="text-white text-xs truncate text-center font-medium">{source.name}</p>
      </div>
    </div>
  );
}
