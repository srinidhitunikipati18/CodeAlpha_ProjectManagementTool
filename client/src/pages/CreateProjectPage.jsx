import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FolderPlus, UserPlus, X } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import Avatar from '../components/Avatar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const COLOR_SWATCHES = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#ef4444',
  '#14b8a6'
];

export default function CreateProjectPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#4f46e5');
  const [status, setStatus] = useState('Active');
  const [dueDate, setDueDate] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadUsers() {
      try {
        const res = await api.get('/users');
        setAllUsers((res.users || []).filter((u) => u._id !== user?._id));
      } catch {
        // Non-blocking
      }
    }
    loadUsers();
  }, [user]);

  const handleNameChange = (val) => {
    setName(val);
    if (!key || key === autoKey(name)) {
      setKey(autoKey(val));
    }
  };

  function autoKey(str) {
    const words = str
      .trim()
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
    if (words.length >= 2) {
      return words
        .slice(0, 3)
        .map((w) => w[0])
        .join('')
        .toUpperCase();
    }
    return (words[0] || '').slice(0, 3).toUpperCase();
  }

  const toggleMember = (memberObj) => {
    const exists = selectedMembers.some((m) => m._id === memberObj._id);
    if (exists) {
      setSelectedMembers((prev) => prev.filter((m) => m._id !== memberObj._id));
    } else {
      setSelectedMembers((prev) => [...prev, memberObj]);
    }
  };

  const filteredUsers = allUsers.filter(
    (u) =>
      !selectedMembers.some((m) => m._id === u._id) &&
      (u.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(memberSearch.toLowerCase()))
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Project name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/projects', {
        name: name.trim(),
        key: key.trim().toUpperCase() || undefined,
        description: description.trim(),
        color,
        status,
        dueDate: dueDate || null,
        memberIds: selectedMembers.map((m) => m._id)
      });
      addToast(`Project "${res.project.name}" created!`);
      navigate(`/projects/${res.project._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title="Create Project">
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <div style={{ marginBottom: 18 }}>
          <Link to="/projects" className="btn btn-ghost btn-sm">
            <ArrowLeft size={15} />
            <span>Back to Projects</span>
          </Link>
        </div>

        <div className="card card-padded" style={{ padding: 28 }}>
          <div style={{ marginBottom: 22 }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 6 }}>
              Create New Group Project
            </h1>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Set up a shared project workspace, pick a color theme, and invite collaborators.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="proj-name">Project Name *</label>
                <input
                  id="proj-name"
                  className="form-input"
                  placeholder="e.g., Customer Portal Redesign"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="proj-key">Project Key</label>
                <input
                  id="proj-key"
                  className="form-input"
                  placeholder="CPR"
                  maxLength={8}
                  value={key}
                  onChange={(e) => setKey(e.target.value.toUpperCase())}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="proj-desc">Description</label>
              <textarea
                id="proj-desc"
                className="form-textarea"
                placeholder="Outline project goals, deliverables, and sprint scope..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="proj-status">Project Status</label>
                <select
                  id="proj-status"
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Active">Active</option>
                  <option value="Planning">Planning</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="proj-due">Target Due Date</label>
                <input
                  id="proj-due"
                  type="date"
                  className="form-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Project Accent Color</label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    aria-label={`Select color ${swatch}`}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      background: swatch,
                      border: color === swatch ? '3px solid var(--text)' : '2px solid transparent',
                      cursor: 'pointer',
                      transform: color === swatch ? 'scale(1.08)' : 'scale(1)'
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Add Team Members</label>
              {selectedMembers.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  {selectedMembers.map((m) => (
                    <span
                      key={m._id}
                      className="badge badge-primary"
                      style={{ padding: '5px 10px', gap: 6 }}
                    >
                      {m.name}
                      <button
                        type="button"
                        onClick={() => toggleMember(m)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          color: 'inherit',
                          display: 'inline-flex'
                        }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <input
                className="form-input"
                placeholder="Filter registered users by name or email..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
              />

              {filteredUsers.length > 0 && (
                <div
                  style={{
                    marginTop: 8,
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    maxHeight: 170,
                    overflowY: 'auto'
                  }}
                >
                  {filteredUsers.slice(0, 6).map((u) => (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => toggleMember(u)}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        color: 'var(--text)',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar user={u} size={28} />
                        <div>
                          <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{u.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {u.email} · {u.jobTitle}
                          </div>
                        </div>
                      </div>
                      <UserPlus size={15} color="var(--primary)" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, paddingTop: 6 }}>
              <Link to="/projects" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <FolderPlus size={16} />
                <span>{submitting ? 'Creating Project...' : 'Create Project'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
