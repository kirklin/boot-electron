import type { AppConfiguration } from "~/shared/types/configuration";
import React, { useEffect, useState } from "react";
import { TitleBar } from "~/renderer/components/TitleBar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/renderer/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/renderer/components/ui/select";

interface EnvironmentInfo {
  appName: string;
  appVersion: string;
  isDev: boolean;
  nodeVersion: string;
  chromeVersion: string;
  electronVersion: string;
}

export const ConfigurationPage: React.FC = () => {
  const [configuration, setConfiguration] = useState<AppConfiguration | null>(
    null,
  );
  const [envInfo, setEnvInfo] = useState<EnvironmentInfo | null>(null);

  useEffect(() => {
    window.api.configuration.get().then(setConfiguration);
    window.api.environment.getEnvironment().then(setEnvInfo);

    const disposable = window.api.configuration.onDidUpdate(setConfiguration);
    return () => disposable.dispose();
  }, []);

  const handleThemeChange = (newTheme: AppConfiguration["theme"]) => {
    if (configuration) {
      const newConfiguration = { ...configuration, theme: newTheme };
      // The UI will be updated by the onDidUpdate listener
      window.api.configuration.save(newConfiguration);
    }
  };

  if (!configuration || !envInfo) {
    return <div>Loading...</div>;
  }

  return (
    <div className="p-6 pt-12">
      <TitleBar />
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Configuration</h1>
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>
              Customize the appearance of the app.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <label className="text-sm font-medium">Theme</label>
              <Select
                value={configuration.theme}
                onValueChange={handleThemeChange}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select theme" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="system">System</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>About</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>
              {envInfo.appName}
              {" "}
              v
              {envInfo.appVersion}
            </p>
            <ul>
              <li>
                Electron:
                {envInfo.electronVersion}
              </li>
              <li>
                Chrome:
                {envInfo.chromeVersion}
              </li>
              <li>
                Node.js:
                {envInfo.nodeVersion}
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
