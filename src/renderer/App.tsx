import type { NavigationGroup } from "./layout/main";
import { ComponentIcon, HomeIcon, KeyRoundIcon, MicIcon, VideoIcon } from "lucide-react";
import React from "react";
import { Route, Routes } from "react-router-dom";
import { Toaster } from "~/renderer/components/ui/sonner";
import { PageHeaderProvider } from "~/renderer/layout/main";
import { ThemeProvider } from "./components/theme-provider";
import { DesktopCapturerPage } from "./features/capturer/desktop-capturer";
import { ConfigurationPage } from "./features/settings/ConfigurationPage";
import { ShortcutsPage } from "./features/shortcuts/ShortcutsPage";
import {
  AppLayout,
  AppLayoutProvider,
  AppNavigation,
} from "./layout/main";
import { AppHeaderContent } from "./layout/main/app-header-content";
import AudioPage from "./pages/audio";
import { DashboardPage } from "./pages/dashboard";
import MediaPage from "./pages/media";

const navigationGroups: NavigationGroup[] = [
  {
    id: "discover",
    title: "Discover",
    items: [
      { id: "dashboard", label: "Dashboard", to: "/", icon: HomeIcon },
    ],
  },
  {
    id: "library",
    title: "Library",
    items: [
      { id: "shortcuts", label: "Shortcuts", to: "/shortcuts", icon: KeyRoundIcon },
      { id: "audio", label: "Audio", to: "/audio", icon: MicIcon },
      { id: "media", label: "Media", to: "/media", icon: VideoIcon },
    ],
  },
];

function SidebarContent() {
  return (
    <AppNavigation
      groups={navigationGroups}
      appName="Boot Electron"
      appIcon={ComponentIcon}
    />
  );
}

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <PageHeaderProvider>
        <AppLayoutProvider
          initialConfig={{
            titleBar: {
              enabled: true,
              draggable: true,
              height: 30,
            },
            sidebar: {
              enabled: true,
              defaultWidth: 220,
              minWidth: 200,
            },
            header: {
              enabled: true,
              height: 60,
              sticky: false,
            },
          }}
        >
          <Routes>
            {/* 配置页面 - 使用AppLayout但不显示侧边栏，保持拖拽功能 */}
            <Route
              path="/configuration"
              element={(
                <AppLayoutProvider
                  initialConfig={{
                    titleBar: { enabled: true, draggable: true, height: 32 },
                    sidebar: { enabled: false },
                    header: { enabled: false },
                  }}
                >
                  <AppLayout>
                    <ConfigurationPage />
                  </AppLayout>
                </AppLayoutProvider>
              )}
            />

            {/* 桌面捕获页面 - 使用AppLayout但不显示侧边栏，保持拖拽功能 */}
            <Route
              path="/desktop-capturer"
              element={(
                <AppLayoutProvider
                  initialConfig={{
                    titleBar: { enabled: false, draggable: true, height: 32 },
                    sidebar: { enabled: false },
                    header: { enabled: false },
                  }}
                >
                  <AppLayout>
                    <DesktopCapturerPage />
                  </AppLayout>
                </AppLayoutProvider>
              )}
            />

            {/* 主应用布局 - 使用通配符匹配所有其他路由 */}
            <Route
              path="*"
              element={(
                <AppLayout
                  sidebarContent={<SidebarContent />}
                  headerContent={<AppHeaderContent />}
                >
                  <Routes>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/shortcuts" element={<ShortcutsPage />} />
                    <Route path="/audio" element={<AudioPage />} />
                    <Route path="/media" element={<MediaPage />} />
                  </Routes>
                </AppLayout>
              )}
            />
          </Routes>
          <Toaster />
        </AppLayoutProvider>
      </PageHeaderProvider>
    </ThemeProvider>
  );
};

export default App;
