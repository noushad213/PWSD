'use client';

import { useAuthStore, type ViewType } from '@/store/auth-store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTheme } from 'next-themes';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  LayoutDashboard,
  ListChecks,
  MessageSquareWarning,
  Sun,
  Moon,
  Monitor,
  LogOut,
  User,
  Building2,
  Database,
} from 'lucide-react';

export function Navbar() {
  const { user, logout, setView } = useAuthStore();
  const { theme, setTheme } = useTheme();

  const navItems: { label: string; view: ViewType; icon: React.ReactNode; roles: string[] }[] = [
    {
      label: 'Dashboard',
      view: 'dashboard',
      icon: <LayoutDashboard className="h-4 w-4" />,
      roles: ['ADMIN', 'OFFICER'],
    },
    {
      label: 'Schemes',
      view: 'schemes',
      icon: <ListChecks className="h-4 w-4" />,
      roles: ['CITIZEN', 'OFFICER', 'ADMIN'],
    },
    {
      label: 'Grievances',
      view: 'grievances',
      icon: <MessageSquareWarning className="h-4 w-4" />,
      roles: ['CITIZEN', 'OFFICER', 'ADMIN'],
    },
  ];

  const roleColors: Record<string, string> = {
    ADMIN: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    OFFICER: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    CITIZEN: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo & Nav */}
          <div className="flex items-center gap-6">
            <button
              onClick={() => setView(user?.role === 'ADMIN' || user?.role === 'OFFICER' ? 'dashboard' : 'schemes')}
              className="flex items-center gap-2 font-semibold text-lg hover:opacity-80 transition-opacity"
            >
              <Database className="h-5 w-5 text-primary" />
              <span className="hidden sm:inline">PWSD</span>
            </button>

            <nav className="hidden md:flex items-center gap-1">
              {navItems
                .filter((item) => item.roles.includes(user?.role || ''))
                .map((item) => (
                  <Button
                    key={item.view}
                    variant="ghost"
                    size="sm"
                    onClick={() => setView(item.view)}
                    className="gap-2"
                  >
                    {item.icon}
                    {item.label}
                  </Button>
                ))}
            </nav>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9">
                  <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                  <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                  <span className="sr-only">Toggle theme</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setTheme('light')}>
                  <Sun className="mr-2 h-4 w-4" /> Light
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme('dark')}>
                  <Moon className="mr-2 h-4 w-4" /> Dark
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme('system')}>
                  <Monitor className="mr-2 h-4 w-4" /> System
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile Nav */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="md:hidden gap-1">
                  <Building2 className="h-4 w-4" />
                  <span className="text-xs">Menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {navItems
                  .filter((item) => item.roles.includes(user?.role || ''))
                  .map((item) => (
                    <DropdownMenuItem key={item.view} onClick={() => setView(item.view)}>
                      {item.icon}
                      {item.label}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline max-w-[120px] truncate">{user?.name}</span>
                  <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${roleColors[user?.role || '']}`}>
                    {user?.role}
                  </Badge>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                  {user?.role === 'OFFICER' && user?.department && (
                    <p className="text-xs text-primary mt-0.5">{user.department.name} · {user.department.state.name}</p>
                  )}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setView('grievances')} className="cursor-pointer">
                  <MessageSquareWarning className="mr-2 h-4 w-4" />
                  {user?.role === 'ADMIN' ? 'All Grievances' : 'My Grievances'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
