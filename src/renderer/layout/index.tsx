import { Outlet } from "react-router-dom";
import { TitleBar } from "~/renderer/components/TitleBar";
import { Sidebar } from "./sidebar";

export function Layout() {
  return (
    <div className="flex h-screen w-full bg-muted/40">
      <Sidebar />
      <div className="flex flex-col flex-1">
        <TitleBar />
        <main className="overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
