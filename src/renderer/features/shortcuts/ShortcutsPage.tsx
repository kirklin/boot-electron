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
import { ContentHeader } from "~/renderer/layout/main";
import { BuiltinCommands } from "~/shared/constants/commands";

export function ShortcutsPage() {
  const [keybindings, setKeybindings] = useState<Keybinding[]>([]);
  const [platform, setPlatform] = useState<NodeJS.Platform | "">("");

  useEffect(() => {
    window.api.shortcuts.getKeybindings().then(setKeybindings);
    window.api.environment.getEnvironment().then((env) => {
      setPlatform(env.platform);
    });
  }, []);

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

  const handleOpenConfiguration = () => {
    window.api.commands.executeCommand(
      BuiltinCommands.OPEN_CONFIGURATION_WINDOW,
    );
  };

  return (
    <div className="flex flex-col h-full">
      <ContentHeader
        title="Keyboard Shortcuts"
        subtitle="View and manage application shortcuts"
        onSettingsClick={handleOpenConfiguration}
      />

      <div className="flex-1 p-6 overflow-auto">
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
    </div>
  );
}
