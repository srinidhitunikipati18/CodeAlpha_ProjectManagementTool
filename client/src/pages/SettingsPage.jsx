import { useState } from 'react';
import { Sun, Moon, Shield, Bell, Save } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function SettingsPage() {
  const { user, updateUserState, applyTheme } = useAuth();
  const { addToast } = useToast();

  const [theme, setTheme] = useState(user?.preferences?.theme || 'light');
  const [compactBoard, setCompactBoard] = useState(Boolean(user?.preferences?.compactBoard));
  const [emailNotifications, setEmailNotifications] = useState(
    user?.preferences?.emailNotifications !== false
  );
  const [taskReminders, setTaskReminders] = useState(
    user?.preferences?.taskReminders !== false
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    applyTheme(theme);
    try {
      const res = await api.put('/auth/settings', {
        theme,
        compactBoard,
        emailNotifications,
        taskReminders
      });
      updateUserState(res.user);
      addToast('Workspace settings saved');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError('');

    if (newPassword.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New passwords do not match.');
      return;
    }

    setSavingPwd(true);
    try {
      await api.put('/auth/password', {
        currentPassword,
        newPassword
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      addToast('Password changed successfully');
    } catch (err) {
      setPwdError(err.message);
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <AppLayout title="Settings">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="page-subtitle">
            Customize your workspace theme, board density, notifications, and account security.
          </p>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Appearance & Workspace Preferences */}
        <form onSubmit={handleSavePreferences} className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Bell size={18} color="var(--primary)" />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>
              Appearance & Workspace Preferences
            </h2>
          </div>

          <div className="form-group">
            <label className="form-label">Color Theme</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <button
                type="button"
                className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setTheme('light');
                  applyTheme('light');
                }}
              >
                <Sun size={16} />
                <span>Light Mode</span>
              </button>
              <button
                type="button"
                className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setTheme('dark');
                  applyTheme('dark');
                }}
              >
                <Moon size={16} />
                <span>Dark Mode</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer'
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Compact Kanban Cards</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Show condensed task cards to fit more items on screen
                </div>
              </div>
              <input
                type="checkbox"
                checked={compactBoard}
                onChange={(e) => setCompactBoard(e.target.checked)}
                style={{ width: 18, height: 18 }}
              />
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer'
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Email Notifications</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Receive updates when you are assigned to tasks or mentioned in comments
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                style={{ width: 18, height: 18 }}
              />
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer'
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Due Date Reminders</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Highlight upcoming and overdue tasks on your dashboard
                </div>
              </div>
              <input
                type="checkbox"
                checked={taskReminders}
                onChange={(e) => setTaskReminders(e.target.checked)}
                style={{ width: 18, height: 18 }}
              />
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={savingPrefs}>
              <Save size={16} />
              <span>{savingPrefs ? 'Saving...' : 'Save Preferences'}</span>
            </button>
          </div>
        </form>

        {/* Security / Change Password */}
        <form onSubmit={handleChangePassword} className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 15, height: 'fit-content' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Shield size={18} color="var(--primary)" />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Account Security</h2>
          </div>

          {pwdError && <div className="alert alert-error">{pwdError}</div>}

          <div className="form-group">
            <label className="form-label" htmlFor="cur-pwd">Current Password</label>
            <input
              id="cur-pwd"
              type="password"
              className="form-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="new-pwd">New Password</label>
            <input
              id="new-pwd"
              type="password"
              className="form-input"
              placeholder="Minimum 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="conf-pwd">Confirm New Password</label>
            <input
              id="conf-pwd"
              type="password"
              className="form-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <button type="submit" className="btn btn-primary" disabled={savingPwd}>
              {savingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
