import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  FileText,
  Users,
  Settings,
  Building2,
  LogOut,
  Menu,
  X,
  ClipboardList,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NavItem {
  label: string;
  icon: React.ElementType;
  path: string;
  permission?: 'permission_users' | 'permission_values' | 'permission_workplan';
}

const navItems: NavItem[] = [
  { label: 'לוח בקרה', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'מכרזים', icon: FileText, path: '/tenders' },
  { label: 'תוכנית עבודה', icon: ClipboardList, path: '/workplan', permission: 'permission_workplan' },
  { label: 'משתמשים', icon: Users, path: '/users', permission: 'permission_users' },
  { label: 'מבנה ארגוני', icon: Building2, path: '/org-structure', permission: 'permission_values' },
  { label: 'ניהול ערכים', icon: Settings, path: '/values', permission: 'permission_values' },
];

const AppLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const allowedItems = navItems.filter((item) => {
    if (!item.permission) return true;
    const perm = user?.[item.permission];
    return perm === 'view' || perm === 'edit';
  });

  return (
    <div className="min-h-screen flex" dir="rtl">
      {/* Sidebar */}
      <aside
        className={cn(
          'gradient-sidebar text-sidebar-foreground transition-all duration-300 flex flex-col fixed right-0 top-0 h-full z-40',
          sidebarOpen ? 'w-60' : 'w-16'
        )}
      >
        <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
          {sidebarOpen && (
            <h1 className="text-lg font-bold text-sidebar-primary">ניהול מכרזים</h1>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>

        <nav className="flex-1 py-4 space-y-1 px-2">
          {allowedItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-primary font-medium'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
                )}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          {sidebarOpen && (
            <div className="text-xs text-sidebar-foreground/60 mb-2 px-2">
              {user?.username}
            </div>
          )}
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>יציאה</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main
        className={cn(
          'flex-1 transition-all duration-300',
          sidebarOpen ? 'mr-60' : 'mr-16'
        )}
      >
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AppLayout;
