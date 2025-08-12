import { ComponentIcon, HomeIcon, KeyRoundIcon, VideoIcon } from "lucide-react";
import React from "react";
import { NavLink } from "react-router-dom";
import { cn } from "~/renderer/lib/utils/cn";

const navGroups = [
  {
    title: "Discover",
    items: [{ to: "/", label: "Dashboard", icon: HomeIcon }],
  },
  {
    title: "Library",
    items: [
      { to: "/shortcuts", label: "Shortcuts", icon: KeyRoundIcon },
      { to: "/media", label: "Media", icon: VideoIcon },
    ],
  },
];

export function Sidebar() {
  return (
    <aside className="w-60 flex-shrink-0 border-r bg-background p-4 pt-12">
      <div className="flex h-full flex-col gap-4">
        <NavLink to="/" className="flex items-center gap-2 text-foreground">
          <ComponentIcon className="h-6 w-6" />
          <span className="text-lg font-semibold">Boot electron</span>
        </NavLink>
        <nav className="flex flex-col gap-4">
          {navGroups.map((group, index) => (
            <div key={index} className="flex flex-col gap-1">
              {group.title && (
                <h2 className="px-2 text-xs font-semibold uppercase text-muted-foreground">
                  {group.title}
                </h2>
              )}
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted hover:text-foreground",
                    )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}
