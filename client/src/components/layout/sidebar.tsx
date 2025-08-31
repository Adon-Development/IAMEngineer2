import { Shield, Home, FileText, Code, History, Settings } from "lucide-react";
import { useTheme } from "@/components/common/theme-provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useLocation } from "wouter";
import type { Mode } from "@/pages/dashboard";

interface SidebarProps {
  currentMode: Mode;
}

export function Sidebar({ currentMode }: SidebarProps) {
  const { theme, toggleTheme } = useTheme();
  const [location, setLocation] = useLocation();

  const navItems = [
    { icon: Home, label: "Dashboard", active: location === '/', path: '/' },
    { icon: FileText, label: "Documentation", active: currentMode === 'documentation' && location === '/' },
    { icon: Code, label: "Implementation", active: currentMode === 'implementation' && location === '/' },
    { icon: History, label: "Execution Logs", active: location === '/logs', path: '/logs' },
    { icon: Settings, label: "Settings" },
  ];

  return (
    <div className="w-64 bg-card border-r border-border flex flex-col">
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Shield className="text-primary-foreground text-sm" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">AI IAM Engineer</h1>
            <p className="text-xs text-muted-foreground">v2.1.0</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => (
          <Button
            key={item.label}
            variant={item.active ? "default" : "ghost"}
            className="w-full justify-start space-x-3"
            onClick={() => {
              if (item.label === "Settings") {
                alert("Settings panel coming soon!");
              } else if (item.path) {
                setLocation(item.path);
              }
            }}
            data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Button>
        ))}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Theme</span>
          <Switch
            checked={theme === 'dark'}
            onCheckedChange={toggleTheme}
            data-testid="theme-toggle"
          />
        </div>
      </div>
    </div>
  );
}
