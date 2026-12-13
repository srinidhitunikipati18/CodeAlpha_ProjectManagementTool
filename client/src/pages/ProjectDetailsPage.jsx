import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Columns3,
  Edit3,
  Trash2,
  UserPlus,
  UserMinus,
  Plus,
  Calendar,
  X,
  CheckCircle2
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import Avatar from '../components/Avatar';
import ConfirmModal from '../components/ConfirmModal';
import TaskModal from '../components/TaskModal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatDate,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  timeAgo,
  toInputDate
} from '../utils/formatters';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals & member form
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    key: '',
    description: '',
    status: 'Active',
    color: '#4f46e5',
    dueDate: ''
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [memberEmail, setMemberEmail] = useState('');
  const [addingMember, setAddingMember] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.project);
      setTasks(res.tasks || []);
      setActivities(res.activities || []);
      setEditForm({
        name: res.project.name || '',
        key: res.project.key || '',
        description: res.project.description || '',
        status: res.project.status || 'Active',
        color: res.project.color || '#4f46e5',
        dueDate: toInputDate(res.project.dueDate)
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleSaveProject = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      await api.put(`/projects/${id}`, editForm);
      addToast('Project details updated');
      setEditOpen(false);
      loadDetails();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteProject = async () => {
    setDeleting(true);
    try {
      await api.del(`/projects/${id}`);
      addToast('Project deleted');
      navigate('/projects');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!memberEmail.trim()) return;
    setAddingMember(true);
    try {
      const res = await api.post(`/projects/${id}/members`, {
        email: memberEmail.trim()
      });
      setProject(res.project);
      setMemberEmail('');
      addToast(res.message || 'Member added');
      loadDetails();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async (memberId, memberName) => {
    try {
      await api.del(`/projects/${id}/members/${memberId}`);
      addToast(`Removed ${memberName}`);
      loadDetails();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const isOwner =
    project && String(project.owner?._id || project.owner) === String(user?._id);

  return (
    <AppLayout
      title={project ? project.name : 'Project Details'}
      action={
        project && (
          <Link to={`/projects/${project._id}/board`} className="btn btn-primary btn-sm">
            <Columns3 size={15} />
            <span>Open Board</span>
          </Link>
        )
      }
    >
      <div style={{ marginBottom: 16 }}>
        <Link to="/projects" className="btn btn-ghost btn-sm">
          <ArrowLeft size={15} />
          <span>Back to Projects</span>
        </Link>
      </div>

      {loading && (
        <div className="spinner-wrap">
          <div className="spinner" />
          <span>Loading project workspace...</span>
        </div>
      )}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && project && (
        <>
          {/* Project Hero Card */}
          <div className="card card-padded" style={{ marginBottom: 20, position: 'relative', overflow: 'hidden' }}>
            <div
              className="project-accent-bar"
              style={{ background: project.color || '#4f46e5' }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 16,
                flexWrap: 'wrap'
              }}
            >
              <div style={{ maxWidth: 700 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span className="badge badge-todo">{project.key}</span>
                  <span className="badge badge-primary">{project.status}</span>
                  {project.dueDate && (
                    <span
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--text-muted)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5
                      }}
                    >
                      <Calendar size={14} />
                      Due {formatDate(project.dueDate)}
                    </span>
                  )}
                </div>
                <h1 style={{ fontSize: '1.65rem', fontWeight: 800, marginBottom: 8 }}>
                  {project.name}
                </h1>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                  {project.description || 'No description added yet.'}
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditOpen(true)}
                >
                  <Edit3 size={15} />
                  <span>Edit</span>
                </button>
                <Link to={`/projects/${project._id}/board`} className="btn btn-primary btn-sm">
                  <Columns3 size={15} />
                  <span>Kanban Board</span>
                </Link>
                {isOwner && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 size={15} />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>

            {/* Progress Bar & Counts */}
            <div
              style={{
                marginTop: 20,
                paddingTop: 18,
                borderTop: '1px solid var(--border)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: 14,
                alignItems: 'center'
              }}
            >
              <div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Total Tasks</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{project.stats?.totalTasks || 0}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>To Do</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{project.stats?.todoTasks || 0}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>In Progress</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{project.stats?.inProgressTasks || 0}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Completed</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--success)' }}>
                  {project.stats?.completedTasks || 0}
                </div>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Completion Progress</span>
                  <strong>{project.stats?.progress || 0}%</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${project.stats?.progress || 0}%`,
                      background: project.color || '#4f46e5'
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-grid">
            {/* Project Tasks */}
            <div className="card card-padded">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16
                }}
              >
                <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                  Project Tasks ({tasks.length})
                </h2>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setTaskModalOpen(true)}
                >
                  <Plus size={15} />
                  <span>Add Task</span>
                </button>
              </div>

              {tasks.length === 0 ? (
                <div className="empty-state" style={{ padding: 28 }}>
                  <CheckCircle2 size={26} color="var(--primary)" />
                  <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                    No tasks in this project yet. Add your first task!
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {tasks.map((task) => (
                    <Link
                      key={task._id}
                      to={`/tasks/${task._id}`}
                      style={{
                        padding: '12px 14px',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{task.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 3 }}>
                          {task.assignee ? `Assigned to ${task.assignee.name}` : 'Unassigned'}
                          {task.dueDate ? ` · Due ${formatDate(task.dueDate)}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <span className={getPriorityBadgeClass(task.priority)}>{task.priority}</span>
                        <span className={getStatusBadgeClass(task.status)}>{task.status}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Members + Activity */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="card card-padded">
                <h2 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: 14 }}>
                  Team Members ({project.members?.length || 0})
                </h2>

                <form
                  onSubmit={handleAddMember}
                  style={{ display: 'flex', gap: 8, marginBottom: 16 }}
                >
                  <input
                    type="email"
                    className="form-input"
                    placeholder="Invite by user email..."
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    required
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={addingMember}
                  >
                    <UserPlus size={15} />
                    <span>{addingMember ? 'Adding' : 'Add'}</span>
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {(project.members || []).map((member) => {
                    const memberIsOwner =
                      String(member._id) === String(project.owner?._id || project.owner);
                    return (
                      <div
                        key={member._id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '8px 10px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-subtle)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <Avatar user={member} size={32} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                              {member.name}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {member.email}
                            </div>
                          </div>
                        </div>

                        {memberIsOwner ? (
                          <span className="badge badge-primary">Owner</span>
                        ) : (
                          (isOwner || String(member._id) === String(user?._id)) && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              title="Remove member"
                              onClick={() => handleRemoveMember(member._id, member.name)}
                              style={{ color: 'var(--danger)' }}
                            >
                              <UserMinus size={15} />
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="card card-padded">
                <h2 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: 14 }}>
                  Recent Activity
                </h2>
                {activities.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    No project activity logged yet.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {activities.slice(0, 8).map((act) => (
                      <div key={act._id} style={{ display: 'flex', gap: 10, fontSize: '0.84rem' }}>
                        <Avatar user={act.user} size={26} />
                        <div>
                          <div>{act.details}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {timeAgo(act.createdAt)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit Project Modal */}
      {editOpen && (
        <div className="modal-backdrop" onClick={() => setEditOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem' }}>Edit Project</h3>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setEditOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveProject} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Project Name</label>
                  <input
                    className="form-input"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Key</label>
                  <input
                    className="form-input"
                    maxLength={8}
                    value={editForm.key}
                    onChange={(e) => setEditForm({ ...editForm, key: e.target.value.toUpperCase() })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Planning">Planning</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.dueDate}
                    onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSaved={loadDetails}
        projects={project ? [project] : []}
        defaultProjectId={project?._id}
      />

      <ConfirmModal
        open={deleteOpen}
        title="Delete Project"
        message={`Permanently delete "${project?.name}" and all its tasks and comments? This cannot be undone.`}
        confirmText="Delete Project"
        loading={deleting}
        onConfirm={handleDeleteProject}
        onClose={() => setDeleteOpen(false)}
      />
    </AppLayout>
  );
}
