import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderPlus,
  Search,
  FolderKanban,
  Calendar,
  ArrowRight,
  Trash2,
  Users
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import Avatar from '../components/Avatar';
import ConfirmModal from '../components/ConfirmModal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/formatters';

export default function ProjectsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'All') params.set('status', statusFilter);
      const res = await api.get(`/projects?${params.toString()}`);
      setProjects(res.projects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.del(`/projects/${deleteTarget._id}`);
      addToast(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      fetchProjects();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout
      title="Projects"
      action={
        <Link to="/projects/new" className="btn btn-primary btn-sm">
          <FolderPlus size={15} />
          <span>Create Project</span>
        </Link>
      }
    >
      <div className="page-header">
        <div>
          <h1>Group Projects</h1>
          <p className="page-subtitle">
            Manage team projects, track task completion, and collaborate with members.
          </p>
        </div>
        <Link to="/projects/new" className="btn btn-primary">
          <FolderPlus size={16} />
          <span>New Project</span>
        </Link>
      </div>

      <div className="board-toolbar">
        <div className="board-filters">
          <div className="search-box">
            <Search size={16} />
            <input
              className="form-input"
              placeholder="Search projects by name or key..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 160 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Planning">Planning</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
        <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          {projects.length} {projects.length === 1 ? 'project' : 'projects'}
        </span>
      </div>

      {loading && (
        <div className="spinner-wrap">
          <div className="spinner" />
          <span>Loading projects...</span>
        </div>
      )}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && projects.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            <FolderKanban size={24} />
          </div>
          <h3 style={{ fontSize: '1.1rem' }}>No projects found</h3>
          <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 420 }}>
            {search || statusFilter !== 'All'
              ? 'Try adjusting your search query or status filter.'
              : 'Create your first group project to start assigning tasks and collaborating with your team.'}
          </p>
          <Link to="/projects/new" className="btn btn-primary" style={{ marginTop: 8 }}>
            <FolderPlus size={16} />
            <span>Create First Project</span>
          </Link>
        </div>
      )}

      {!loading && !error && projects.length > 0 && (
        <div className="projects-grid">
          {projects.map((project) => {
            const isOwner = String(project.owner?._id || project.owner) === String(user?._id);
            const progress = project.stats?.progress || 0;
            return (
              <div key={project._id} className="project-card">
                <div
                  className="project-accent-bar"
                  style={{ background: project.color || '#4f46e5' }}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className="badge badge-todo">{project.key}</span>
                      <span className="badge badge-primary">{project.status}</span>
                    </div>
                    <Link
                      to={`/projects/${project._id}`}
                      style={{ fontSize: '1.08rem', fontWeight: 700, display: 'block' }}
                    >
                      {project.name}
                    </Link>
                  </div>

                  {isOwner && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      title="Delete project"
                      onClick={() => setDeleteTarget(project)}
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                <p
                  style={{
                    margin: 0,
                    fontSize: '0.86rem',
                    color: 'var(--text-secondary)',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    minHeight: 40
                  }}
                >
                  {project.description || 'No description provided for this project.'}
                </p>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      marginBottom: 6
                    }}
                  >
                    <span style={{ color: 'var(--text-muted)' }}>
                      {project.stats?.completedTasks || 0}/{project.stats?.totalTasks || 0} tasks completed
                    </span>
                    <strong style={{ color: 'var(--text)' }}>{progress}%</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${progress}%`,
                        background: project.color || '#4f46e5'
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 10,
                    borderTop: '1px solid var(--border)',
                    marginTop: 'auto'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="avatar-stack">
                      {(project.members || []).slice(0, 4).map((m) => (
                        <Avatar key={m._id} user={m} size={26} />
                      ))}
                    </div>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Users size={13} />
                      {project.members?.length || 1}
                    </span>
                  </div>

                  {project.dueDate && (
                    <span
                      style={{
                        fontSize: '0.76rem',
                        color: 'var(--text-muted)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                    >
                      <Calendar size={13} />
                      {formatDate(project.dueDate)}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <Link
                    to={`/projects/${project._id}`}
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                  >
                    Details
                  </Link>
                  <Link
                    to={`/projects/${project._id}/board`}
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                  >
                    <span>Board</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All tasks and comments inside it will be permanently removed.`}
        confirmText="Delete Project"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
