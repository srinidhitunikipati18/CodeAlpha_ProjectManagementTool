import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, Briefcase, Mail, CheckCircle2, FolderKanban, ListTodo } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import Avatar from '../components/Avatar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, getPriorityBadgeClass, getStatusBadgeClass } from '../utils/formatters';

const AVATAR_COLORS = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#ef4444',
  '#14b8a6'
];

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || '#4f46e5');
  const [saving, setSaving] = useState(false);

  const [assignedTasks, setAssignedTasks] = useState([]);
  const [projectCount, setProjectCount] = useState(0);
  const [loadingTasks, setLoadingTasks] = useState(true);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setJobTitle(user.jobTitle || '');
      setBio(user.bio || '');
      setAvatarColor(user.avatarColor || '#4f46e5');
    }
  }, [user]);

  useEffect(() => {
    async function loadProfileStats() {
      setLoadingTasks(true);
      try {
        const [projRes, taskRes] = await Promise.all([
          api.get('/projects'),
          api.get('/tasks?assignedToMe=true')
        ]);
        setProjectCount((projRes.projects || []).length);
        setAssignedTasks(taskRes.tasks || []);
      } catch {
        // Non-blocking
      } finally {
        setLoadingTasks(false);
      }
    }
    loadProfileStats();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', {
        name: name.trim(),
        jobTitle: jobTitle.trim(),
        bio: bio.trim(),
        avatarColor
      });
      updateUserState(res.user);
      addToast('Profile updated');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const completedAssigned = assignedTasks.filter((t) => t.status === 'Completed').length;

  return (
    <AppLayout title="User Profile">
      <div className="page-header">
        <div>
          <h1>User Profile</h1>
          <p className="page-subtitle">
            Manage your public workspace identity and review tasks assigned to you.
          </p>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Profile Edit Card */}
        <div className="card card-padded">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              paddingBottom: 18,
              marginBottom: 18,
              borderBottom: '1px solid var(--border)'
            }}
          >
            <Avatar user={{ ...user, name, avatarColor }} size={64} />
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{name || user?.name}</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: 4, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Briefcase size={14} />
                  {jobTitle || 'Product Builder'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Mail size={14} />
                  {user?.email}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="prof-name">Full Name</label>
                <input
                  id="prof-name"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-role">Role / Job Title</label>
                <input
                  id="prof-role"
                  className="form-input"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-bio">Bio</label>
              <textarea
                id="prof-bio"
                className="form-textarea"
                placeholder="Tell teammates what you focus on..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Avatar Color</label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarColor(c)}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      background: c,
                      border: avatarColor === c ? '3px solid var(--text)' : '2px solid transparent',
                      cursor: 'pointer'
                    }}
                    aria-label={`Select avatar color ${c}`}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} />
                <span>{saving ? 'Saving...' : 'Save Profile'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Personal Stats & Assigned Tasks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-label">Projects</span>
                <FolderKanban size={17} color="var(--primary)" />
              </div>
              <div className="stat-value">{projectCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-label">Assigned</span>
                <ListTodo size={17} color="#0ea5e9" />
              </div>
              <div className="stat-value">{assignedTasks.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-label">Done</span>
                <CheckCircle2 size={17} color="#10b981" />
              </div>
              <div className="stat-value">{completedAssigned}</div>
            </div>
          </div>

          <div className="card card-padded">
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 14 }}>
              My Assigned Tasks ({assignedTasks.length})
            </h2>

            {loadingTasks ? (
              <div className="spinner-wrap" style={{ padding: 24 }}>
                <div className="spinner" />
              </div>
            ) : assignedTasks.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                You do not have any tasks assigned yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {assignedTasks.map((task) => (
                  <Link
                    key={task._id}
                    to={`/tasks/${task._id}`}
                    style={{
                      padding: '10px 12px',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.89rem' }}>{task.title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {task.project?.name} · {formatDate(task.dueDate)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <span className={getPriorityBadgeClass(task.priority)}>{task.priority}</span>
                      <span className={getStatusBadgeClass(task.status)}>{task.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
