import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Drawer, Button, Badge } from 'antd';
import { Menu, LogOut, ExternalLink, Bell } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export function DashboardLayout({ title, subtitle, navItems, activeKey, onSelect, children }) {
  const { user, logout } = useAuth();
  const socketCtx = useSocket();
  const unread = socketCtx?.unreadNotifications || 0;
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0b1e33] text-slate-200">
      <div className="px-5 py-5 border-b border-white/10">
        <Link to="/">
          <BrandLogo variant="dark" size="sm" />
        </Link>
        <div className="mt-3 text-[11px] uppercase tracking-wider font-semibold text-teal-300">
          {user?.role} Portal
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = item.key === activeKey;
          return (
            <button
              key={item.key}
              onClick={() => {
                onSelect(item.key);
                setDrawerOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#0d9488] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge > 0 && (
                <Badge count={item.badge} size="small" color={isActive ? '#0f2942' : '#0d9488'} />
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1.5">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <ExternalLink size={16} /> Back to Marketplace
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm text-rose-300 hover:bg-rose-500/15 cursor-pointer"
        >
          <LogOut size={16} /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-lg sm:text-xl text-[#0f2942] truncate">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-slate-500 truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onSelect('notifications')}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Notifications"
            >
              <Badge count={unread} size="small" color="#0d9488">
                <Bell size={19} />
              </Badge>
            </button>
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-[#0f2942] text-white text-xs font-bold flex items-center justify-center">
                {user?.fullName?.charAt(0)?.toUpperCase()}
              </div>
              <div className="leading-tight">
                <div className="text-xs font-bold text-[#0f2942] max-w-[140px] truncate">
                  {user?.fullName}
                </div>
                <div className="text-[11px] text-slate-400 capitalize">{user?.role}</div>
              </div>
            </div>
            <Button size="small" onClick={() => navigate('/properties')} className="hidden md:inline-flex">
              Browse
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      <Drawer
        placement="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={260}
        styles={{ body: { padding: 0 } }}
        closable={false}
      >
        {sidebarContent}
      </Drawer>
    </div>
  );
}
