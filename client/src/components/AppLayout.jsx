import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  Columns3,
  FolderPlus,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  CheckSquare,
  Moon,
  Sun
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Avatar from './Avatar';

export default function AppLayout({ title = 'Workspace', action, children }) {
  const { user, logout, updateUserState, applyTheme } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentTheme = user?.preferences?.theme || 'light';

  const handleToggleTheme = async () => {
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    try {
      const res = await api.put('/auth/settings', { theme: nextTheme });
      updateUserState(res.user);
    } catch {
      // Local theme still applied
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/projects', label: 'Projects', icon: FolderKanban },
    { to: '/board', label: 'Task Board', icon: Columns3 },
    { to: '/projects/new', label: 'Create Project', icon: FolderPlus }
  ];

  const accountItems = [
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings }
  ];

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/dashboard" className="brand-mark" onClick={() => setSidebarOpen(false)}>
            <span className="brand-icon">
              <CheckSquare size={19} />
            </span>
            <span>TaskFlow</span>
          </Link>
          <button
            className="btn btn-ghost btn-icon mobile-menu-btn"
            style={{ color: '#94a3b8' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Workspace</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/projects'}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="sidebar-section-label">Account</div>
          {accountItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <Link
            to="/profile"
            className="sidebar-user-card"
            onClick={() => setSidebarOpen(false)}
          >
            <Avatar user={user} size={34} />
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-role">{user?.jobTitle || user?.email}</div>
            </div>
          </Link>
          <button
            type="button"
            className="nav-item"
            style={{ background: 'transparent', border: 'none', width: '100%', cursor: 'pointer', color: '#f87171' }}
            onClick={handleLogout}
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-secondary btn-icon mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <span className="page-title-bar">{title}</span>
          </div>

          <div className="topbar-actions">
            {action}
            <Link to="/projects/new" className="btn btn-secondary btn-sm">
              <Plus size={15} />
              <span>New Project</span>
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={handleToggleTheme}
              title={`Switch to ${currentTheme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label="Toggle theme"
            >
              {currentTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <main className="page-content animate-in">{children}</main>
      </div>
    </div>
  );
}
