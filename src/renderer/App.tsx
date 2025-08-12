import React from "react";
import { Route, Routes } from "react-router-dom";
import { Toaster } from "~/renderer/components/ui/sonner";
import { ThemeProvider } from "./components/theme-provider";
import { DesktopCapturerPage } from "./features/capturer/desktop-capturer";
import { ConfigurationPage } from "./features/settings/ConfigurationPage";
import { ShortcutsPage } from "./features/shortcuts/ShortcutsPage";
import { Layout } from "./layout";
import { DashboardPage } from "./pages/dashboard";
import MediaPage from "./pages/media";

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/shortcuts" element={<ShortcutsPage />} />
          <Route path="/media" element={<MediaPage />} />
        </Route>
        <Route path="/configuration" element={<ConfigurationPage />} />
        <Route path="/desktop-capturer" element={<DesktopCapturerPage />} />
      </Routes>
      <Toaster />
    </ThemeProvider>
  );
};

export default App;
