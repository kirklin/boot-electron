import React, { useEffect, useState } from "react";
import { Button } from "~/renderer/components/ui/button";
import { ContentHeader } from "~/renderer/layout/main";
import { BuiltinCommands } from "~/shared/constants/commands";

interface EnvironmentInfo {
  chromeVersion: string;
  nodeVersion: string;
  electronVersion: string;
}

export const DashboardPage: React.FC = () => {
  const [envInfo, setEnvInfo] = useState<EnvironmentInfo | null>(null);

  useEffect(() => {
    window.api.environment.getEnvironment().then(setEnvInfo);
  }, []);

  const handleOpenConfiguration = () => {
    window.api.commands.executeCommand(
      BuiltinCommands.OPEN_CONFIGURATION_WINDOW,
    );
  };

  return (
    <div className="flex flex-col h-full">
      <ContentHeader
        title="Dashboard"
        subtitle="Welcome to your Electron application"
        onSettingsClick={handleOpenConfiguration}
      />

      <div className="flex-1 p-6 overflow-auto">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border bg-card text-card-foreground shadow">
            <div className="p-6">
              <h2 className="text-lg font-semibold">Welcome</h2>
              <p className="text-sm text-muted-foreground">
                Welcome to your Electron application.
              </p>
            </div>
          </div>
          <div className="rounded-xl border bg-card text-card-foreground shadow">
            <div className="p-6">
              <h2 className="text-lg font-semibold">Actions</h2>
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    window.api.commands.executeCommand(
                      BuiltinCommands.CREATE_NEW_WINDOW,
                    );
                  }}
                >
                  Create New Window
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleOpenConfiguration}
                >
                  Open Configuration
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-card text-card-foreground shadow mt-4">
          <div className="p-6">
            <h2 className="text-lg font-semibold">Environment</h2>
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-sm">
                <span className="font-medium text-muted-foreground">Chrome:</span>
                <span className="text-foreground">
                  v
                  {envInfo?.chromeVersion ?? "..."}
                </span>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <span className="font-medium text-muted-foreground">
                  Node.js:
                </span>
                <span className="text-foreground">
                  v
                  {envInfo?.nodeVersion ?? "..."}
                </span>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <span className="font-medium text-muted-foreground">
                  Electron:
                </span>
                <span className="text-foreground">
                  v
                  {envInfo?.electronVersion ?? "..."}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
