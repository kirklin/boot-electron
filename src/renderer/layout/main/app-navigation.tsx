import { ComponentIcon } from "lucide-react";
import React from "react";
import { Link, NavLink } from "react-router-dom";
import { cn } from "~/renderer/lib/utils/cn";

export interface NavigationItem {
  id: string;
  label: string;
  to: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  tooltip?: string;
}

export interface NavigationGroup {
  id: string;
  title?: string;
  items: NavigationItem[];
}

export interface AppNavigationProps {
  groups: NavigationGroup[];
  appName?: string;
  appIcon?: React.ComponentType<{ className?: string }>;
  className?: string;
  onLogoClick?: () => void;
}

export function AppNavigation({
  groups,
  appName = "Boot Electron",
  appIcon: AppIcon = ComponentIcon,
  className = "",
  onLogoClick,
}: AppNavigationProps) {
  return (
    <div className={cn("flex flex-col h-full px-4 py-2", className)}>
      {/* 应用标题 */}
      <Link
        to="/"
        onClick={onLogoClick}
        className="flex items-center gap-3 mb-6 hover:opacity-80 transition-opacity cursor-pointer"
      >
        <AppIcon className="h-6 w-6 text-primary" />
        <span className="text-lg font-semibold truncate">{appName}</span>
      </Link>

      {/* 导航菜单 */}
      <nav className="flex-1 space-y-4 overflow-y-auto">
        {groups.map(group => (
          <div key={group.id} className="space-y-1">
            {/* 分组标题 */}
            {group.title && (
              <h2 className="px-2 text-xs font-semibold uppercase text-muted-foreground mb-2">
                {group.title}
              </h2>
            )}

            {/* 导航项 */}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.id}
                    to={item.to}
                    title={item.tooltip}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      )}
                  >
                    {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
                    <span className="truncate">{item.label}</span>
                    {item.badge && (
                      <span className="ml-auto text-xs bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );
}
