import type { AppConfiguration } from "~/shared/types/configuration";
import React, { useEffect, useState } from "react";

interface EnvironmentInfo {
  appName: string;
  appVersion: string;
  isDev: boolean;
  nodeVersion: string;
  chromeVersion: string;
  electronVersion: string;
}

export const ConfigurationPage: React.FC = () => {
  const [configuration, setConfiguration] = useState<AppConfiguration | null>(null);
  const [envInfo, setEnvInfo] = useState<EnvironmentInfo | null>(null);

  useEffect(() => {
    window.api.configuration.get().then(setConfiguration);
    window.api.environment.getEnvironment().then(setEnvInfo);

    const disposable = window.api.configuration.onDidUpdate(setConfiguration);
    return () => disposable.dispose();
  }, []);

  const handleThemeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newTheme = event.target.value as AppConfiguration["theme"];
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
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Configuration</h2>
      <div className="space-y-4">
        <div>
          <label htmlFor="theme-select" className="block text-sm font-medium text-gray-700">
            Theme
          </label>
          <select
            id="theme-select"
            value={configuration.theme}
            onChange={handleThemeChange}
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-lg font-medium">About</h3>
        <p className="text-sm text-gray-500">
          {envInfo.appName}
          {" "}
          v
          {envInfo.appVersion}
        </p>
        <ul className="text-sm text-gray-500">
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
      </div>
    </div>
  );
};
