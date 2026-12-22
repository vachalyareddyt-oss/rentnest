import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Badge, Dropdown, Drawer, Button } from 'antd';
import {
  Heart,
  Menu,
  User,
  LogOut,
  LayoutDashboard,
  Bell,
  Home,
  Building2,
  Phone,
  Info,
  KeyRound,
  ShoppingBag,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { useSocket } from '../../context/SocketContext';
import { getDashboardPath } from '../../utils/format';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { wishlistIds } = useWishlist();
  const socketCtx = useSocket();
  const unreadNotif = socketCtx?.unreadNotifications || 0;
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'Home', end: true, icon: <Home size={16} /> },
    { to: '/properties?listingType=rent', label: 'Rent', matchPath: '/rent', icon: <KeyRound size={16} /> },
    { to: '/properties?listingType=sale', label: 'Buy', matchPath: '/buy', icon: <ShoppingBag size={16} /> },
    { to: '/properties', label: 'Properties', end: true, icon: <Building2 size={16} /> },
    { to: '/about', label: 'About Us', icon: <Info size={16} /> },
    { to: '/contact', label: 'Contact Us', icon: <Phone size={16} /> },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const userMenuItems = user
    ? [
        {
          key: 'role',
          disabled: true,
          label: (
            <div className="py-1">
              <div className="font-semibold text-slate-900">{user.fullName}</div>
              <div className="text-xs text-teal-600 capitalize">{user.role} Account</div>
            </div>
          ),
        },
        { type: 'divider' },
        {
          key: 'dashboard',
          icon: <LayoutDashboard size={15} />,
          label: 'My Dashboard',
          onClick: () => navigate(getDashboardPath(user.role)),
        },
        {
          key: 'profile',
          icon: <User size={15} />,
          label: 'My Profile',
          onClick: () => navigate(`${getDashboardPath(user.role)}?tab=profile`),
        },
        {
          key: 'wishlist',
          icon: <Heart size={15} />,
          label: `Wishlist (${wishlistIds.length})`,
          onClick: () => navigate('/dashboard/tenant?tab=wishlist'),
        },
        { type: 'divider' },
        {
          key: 'logout',
          danger: true,
          icon: <LogOut size={15} />,
          label: 'Logout',
          onClick: handleLogout,
        },
      ]
    : [];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="shrink-0">
          <BrandLogo variant="light" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive && !item.to.includes('?')
                    ? 'bg-slate-100 text-[#0f2942] font-semibold'
                    : 'text-slate-600 hover:text-[#0f2942] hover:bg-slate-50'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to={isAuthenticated ? `${getDashboardPath(user?.role)}?tab=wishlist` : '/login'}
            onClick={(e) => {
              if (isAuthenticated && user?.role !== 'tenant') {
                e.preventDefault();
                navigate('/properties');
              }
            }}
            className="p-2 rounded-lg text-slate-600 hover:text-[#0d9488] hover:bg-teal-50 transition-colors"
            title="Wishlist"
          >
            <Badge count={wishlistIds.length} size="small" color="#0d9488">
              <Heart size={20} />
            </Badge>
          </Link>

          {isAuthenticated && (
            <Link
              to={`${getDashboardPath(user.role)}?tab=notifications`}
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-600 hover:text-[#0d9488] hover:bg-teal-50 transition-colors"
              title="Notifications"
            >
              <Badge count={unreadNotif} size="small" color="#0f2942">
                <Bell size={20} />
              </Badge>
            </Link>
          )}

          {isAuthenticated ? (
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
              <button className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-slate-200 hover:border-teal-400 bg-slate-50 hover:bg-white transition-all cursor-pointer">
                <span className="w-7 h-7 rounded-full bg-[#0f2942] text-white text-xs font-bold flex items-center justify-center">
                  {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <span className="text-sm font-semibold text-slate-800 max-w-[120px] truncate">
                  {user.fullName.split(' ')[0]}
                </span>
              </button>
            </Dropdown>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login">
                <Button type="text" className="text-[#0f2942] font-semibold">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button
                  type="primary"
                  className="!bg-[#0d9488] hover:!bg-[#0f766e] !shadow-none"
                >
                  Register
                </Button>
              </Link>
            </div>
          )}

          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <Drawer
        title={<BrandLogo variant="light" size="sm" />}
        placement="right"
        onClose={() => setMobileOpen(false)}
        open={mobileOpen}
        width={290}
      >
        <div className="flex flex-col gap-1">
          {navLinks.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-700 hover:bg-teal-50 hover:text-teal-700 font-medium"
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </div>

        <div className="mt-6 pt-6 border-t border-slate-200 flex flex-col gap-2.5">
          {isAuthenticated ? (
            <>
              <div className="px-2 pb-2">
                <div className="font-semibold text-slate-900">{user.fullName}</div>
                <div className="text-xs text-teal-600 capitalize">{user.role} Account</div>
              </div>
              <Button
                type="primary"
                block
                onClick={() => {
                  setMobileOpen(false);
                  navigate(getDashboardPath(user.role));
                }}
              >
                Go to Dashboard
              </Button>
              <Button
                danger
                block
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
              >
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button
                block
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/login');
                }}
              >
                Login
              </Button>
              <Button
                type="primary"
                block
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/register');
                }}
              >
                Create Account
              </Button>
            </>
          )}
        </div>
      </Drawer>
    </header>
  );
}
