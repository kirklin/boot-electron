import type { Keybinding } from "~/shared/types/shortcuts";
import React, { useEffect, useState } from "react";
import { Badge } from "~/renderer/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/renderer/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/renderer/components/ui/table";
import { usePageHeader } from "~/renderer/layout/main";

export function ShortcutsPage() {
  const [keybindings, setKeybindings] = useState<Keybinding[]>([]);
  const [platform, setPlatform] = useState<NodeJS.Platform | "">("");
  const { setHeaderData } = usePageHeader();

  useEffect(() => {
    setHeaderData({
      title: "Keyboard Shortcuts",
      subtitle: "View and manage application shortcuts",
    });

    window.api.shortcuts.getKeybindings().then(setKeybindings);
    window.api.environment.getEnvironment().then((env) => {
      setPlatform(env.platform);
    });

    return () => {
      setHeaderData({});
    };
  }, [setHeaderData]);

  const formatKeybinding = (key: string): string[] => {
    const parts = key.split("+");
    if (platform === "darwin") {
      return parts.map(part =>
        part.toLowerCase()
          .replace(/cmdorctrl/i, "⌘")
          .replace(/alt/i, "⌥")
          .replace(/shift/i, "⇧"),
      );
    }
    return parts;
  };

  return (
    <div className="p-6 h-full overflow-auto">
      <Card>
        <CardHeader>
          <CardTitle>Shortcuts</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Keybinding</TableHead>
                <TableHead>Source</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keybindings.map(binding => (
                <TableRow key={binding.command}>
                  <TableCell>{binding.name}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {formatKeybinding(binding.key).map((part, index) => (
                        <Badge key={index} variant="outline" className="capitalize">
                          {part}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="capitalize">{binding.source}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
