import type { SerializableDesktopCapturerSource } from "~/main/features/capturer/capturer-main-service";
import { LayoutGridIcon, Loader2 } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { ScrollArea, ScrollBar } from "../components/ui/scroll-area";
import { SourceCard } from "../components/ui/source-card";
import { cn } from "../lib/utils/cn";

export function DesktopCapturerPage() {
  const [sources, setSources] = useState<Omit<SerializableDesktopCapturerSource, "thumbnail">[]>([]);
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [shareAudio, setShareAudio] = useState(false);
  const [selectedAppName, setSelectedAppName] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSources = async () => {
      try {
        const availableSources = await window.api.capturer.getSources();
        setSources(availableSources);
      } finally {
        setLoading(false);
      }
    };
    fetchSources();
  }, []);

  useEffect(() => {
    const fetchThumbnails = async () => {
      for (const source of sources) {
        const thumbnail = await window.api.capturer.getSourceThumbnail(source.id);
        if (thumbnail) {
          setThumbnails(prev => ({ ...prev, [source.id]: thumbnail }));
        }
      }
    };

    if (sources.length > 0) {
      fetchThumbnails();
    }
  }, [sources]);

  const handleSelectSource = (source: SerializableDesktopCapturerSource) => {
    setSelectedSourceId(source.id);
    window.api.capturer.selectSource(source.id, shareAudio);
  };

  const fullSources = useMemo<SerializableDesktopCapturerSource[]>(() => {
    return sources.map(s => ({ ...s, thumbnail: thumbnails[s.id] }));
  }, [sources, thumbnails]);

  const { screens, windows, appSources } = useMemo(() => {
    const screens = fullSources.filter(s => s.id.startsWith("screen"));
    const windows = fullSources.filter(s => s.id.startsWith("window"));

    const appSourcesMap = new Map<string, { name: string; icon: string }>();
    windows.forEach((source) => {
      if (source.appName && source.appIcon && !appSourcesMap.has(source.appName)) {
        appSourcesMap.set(source.appName, { name: source.appName, icon: source.appIcon });
      }
    });

    return { screens, windows, appSources: Array.from(appSourcesMap.values()) };
  }, [fullSources]);

  const displayedSources = useMemo(() => {
    if (selectedAppName === "all") {
      return [...screens, ...windows];
    }
    return windows.filter(w => w.appName === selectedAppName);
  }, [screens, windows, selectedAppName]);

  if (loading) {
    return (
      <div className="bg-background text-foreground flex flex-col h-screen items-center justify-center">
        <Loader2 className="size-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="bg-background text-foreground flex flex-col h-screen">
      <header className="p-4 pt-8 flex-shrink-0 border-b">
        <h2 className="text-base font-semibold mb-3">选择共享内容</h2>
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex space-x-4 py-2 px-2">
            <Button
              variant="ghost"
              className={cn(
                "p-2 h-14 w-14 bg-muted/50 hover:bg-muted",
                selectedAppName === "all" && "ring-2 ring-primary",
              )}
              onClick={() => setSelectedAppName("all")}
            >
              <LayoutGridIcon className="size-6" />
            </Button>
            {appSources.map(app => (
              <Button
                key={app.name}
                variant="ghost"
                className={cn(
                  "p-2 h-14 bg-muted/50 hover:bg-muted",
                  selectedAppName === app.name && "ring-2 ring-primary",
                )}
                onClick={() => setSelectedAppName(app.name)}
              >
                <img src={app.icon} alt={app.name} className="size-10" />
              </Button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </header>

      <main className="flex-grow min-h-0">
        <ScrollArea className="h-full">
          <div className="p-4 grid grid-cols-2 gap-4">
            {displayedSources.map(source => (
              <SourceCard
                key={source.id}
                source={source}
                isSelected={selectedSourceId === source.id}
                onSelect={handleSelectSource}
              />
            ))}
          </div>
        </ScrollArea>
      </main>

      <footer className="p-4 flex-shrink-0 border-t">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="share-audio"
            checked={shareAudio}
            onCheckedChange={checked => setShareAudio(Boolean(checked))}
          />
          <label
            htmlFor="share-audio"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            共享音频
          </label>
        </div>
      </footer>
    </div>
  );
}
