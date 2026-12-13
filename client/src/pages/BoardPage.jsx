import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Columns3,
  List,
  Calendar,
  MessageSquare,
  Edit3,
  Trash2,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import Avatar from '../components/Avatar';
import TaskModal from '../components/TaskModal';
import ConfirmModal from '../components/ConfirmModal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatDate,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  isOverdue
} from '../utils/formatters';

const COLUMNS = [
  { key: 'To Do', label: 'To Do', dotColor: '#64748b' },
  { key: 'In Progress', label: 'In Progress', dotColor: '#0ea5e9' },
  { key: 'Completed', label: 'Completed', dotColor: '#10b981' }
];

export default function BoardPage() {
  const { id: routeProjectId } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(routeProjectId || 'all');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [assignedToMe, setAssignedToMe] = useState(false);
  const [viewMode, setViewMode] = useState('kanban');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Drag-and-drop & modals
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState('');
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [modalDefaultStatus, setModalDefaultStatus] = useState('To Do');
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const compactBoard = user?.preferences?.compactBoard || false;

  useEffect(() => {
    if (routeProjectId) {
      setSelectedProjectId(routeProjectId);
    }
  }, [routeProjectId]);

  const loadBoardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (selectedProjectId && selectedProjectId !== 'all') {
        params.set('projectId', selectedProjectId);
      }
      if (priorityFilter !== 'All') params.set('priority', priorityFilter);
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (assignedToMe) params.set('assignedToMe', 'true');
      if (search.trim()) params.set('search', search.trim());

      const [projRes, taskRes] = await Promise.all([
        api.get('/projects'),
        api.get(`/tasks?${params.toString()}`)
      ]);
      setProjects(projRes.projects || []);
      setTasks(taskRes.tasks || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, priorityFilter, statusFilter, assignedToMe, search]);

  useEffect(() => {
    loadBoardData();
  }, [loadBoardData]);

  const handleMoveStatus = async (taskId, newStatus) => {
    const existing = tasks.find((t) => t._id === taskId);
    if (!existing || existing.status === newStatus) return;

    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      const res = await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.task : t)));
      addToast(`Moved task to ${newStatus}`);
    } catch (err) {
      addToast(err.message, 'error');
      loadBoardData();
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.del(`/tasks/${deleteTarget._id}`);
      addToast('Task deleted');
      setDeleteTarget(null);
      loadBoardData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openCreateModal = (defaultStatus = 'To Do') => {
    setTaskToEdit(null);
    setModalDefaultStatus(defaultStatus);
    setTaskModalOpen(true);
  };

  const currentProject = projects.find((p) => p._id === selectedProjectId);

  return (
    <AppLayout
      title={currentProject ? `${currentProject.name} · Board` : 'Task Management Board'}
      action={
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => openCreateModal('To Do')}
          disabled={projects.length === 0}
        >
          <Plus size={15} />
          <span>Add Task</span>
        </button>
      }
    >
      <div className="page-header">
        <div>
          <h1>{currentProject ? `${currentProject.name} Board` : 'Task Management Board'}</h1>
          <p className="page-subtitle">
            Drag cards between columns, filter by priority or assignee, and open tasks to comment.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              display: 'inline-flex',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: 3
            }}
          >
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'kanban' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setViewMode('kanban')}
            >
              <Columns3 size={14} />
              <span>Board</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setViewMode('list')}
            >
              <List size={14} />
              <span>List</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openCreateModal('To Do')}
            disabled={projects.length === 0}
          >
            <Plus size={16} />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="board-toolbar">
        <div className="board-filters">
          <div className="search-box">
            <Search size={16} />
            <input
              className="form-input"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 165 }}
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            aria-label="Filter by project"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.key})
              </option>
            ))}
          </select>

          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 135 }}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 135 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <button
            type="button"
            className={`btn btn-sm ${assignedToMe ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setAssignedToMe((v) => !v)}
          >
            Assigned to Me
          </button>
        </div>

        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
        </span>
      </div>

      {loading && (
        <div className="spinner-wrap">
          <div className="spinner" />
          <span>Loading task board...</span>
        </div>
      )}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && projects.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            <CheckCircle2 size={24} />
          </div>
          <h3>Create a project before adding tasks</h3>
          <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 440 }}>
            Tasks belong to group projects so your team can collaborate on boards and discussions.
          </p>
          <Link to="/projects/new" className="btn btn-primary" style={{ marginTop: 8 }}>
            Create First Project
          </Link>
        </div>
      )}

      {!loading && !error && projects.length > 0 && viewMode === 'kanban' && (
        <div className="kanban-board">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            return (
              <div
                key={col.key}
                className={`kanban-column ${dragOverCol === col.key ? 'drag-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.key);
                }}
                onDragLeave={() => setDragOverCol('')}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverCol('');
                  if (draggedTaskId) {
                    handleMoveStatus(draggedTaskId, col.key);
                    setDraggedTaskId(null);
                  }
                }}
              >
                <div className="kanban-col-header">
                  <div className="kanban-col-title">
                    <span className="col-dot" style={{ background: col.dotColor }} />
                    <span>{col.label}</span>
                    <span className="kanban-count">{colTasks.length}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    title={`Add task to ${col.label}`}
                    onClick={() => openCreateModal(col.key)}
                  >
                    <Plus size={16} />
                  </button>
                </div>

                {colTasks.length === 0 ? (
                  <div
                    style={{
                      border: '1px dashed var(--border-strong)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '26px 14px',
                      textAlign: 'center',
                      fontSize: '0.82rem',
                      color: 'var(--text-muted)'
                    }}
                  >
                    No tasks in {col.label}
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const overdue = isOverdue(task.dueDate, task.status);
                    return (
                      <div
                        key={task._id}
                        draggable
                        onDragStart={() => setDraggedTaskId(task._id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverCol('');
                        }}
                        className={`task-card ${compactBoard ? 'compact' : ''}`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span className={getPriorityBadgeClass(task.priority)}>
                              {task.priority}
                            </span>
                            {task.project && (
                              <span
                                className="badge"
                                style={{
                                  background: `${task.project.color || '#4f46e5'}18`,
                                  color: task.project.color || '#4f46e5'
                                }}
                              >
                                {task.project.key}
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: 2 }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              title="Edit task"
                              onClick={() => {
                                setTaskToEdit(task);
                                setTaskModalOpen(true);
                              }}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              title="Delete task"
                              onClick={() => setDeleteTarget(task)}
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <Link to={`/tasks/${task._id}`} className="task-card-title">
                          {task.title}
                        </Link>

                        {!compactBoard && task.description && (
                          <div className="task-card-desc">{task.description}</div>
                        )}

                        {task.tags?.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {task.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                style={{
                                  fontSize: '0.7rem',
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  background: 'var(--bg-subtle)',
                                  color: 'var(--text-secondary)'
                                }}
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Quick Status Move */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <select
                            className="form-select"
                            style={{ padding: '4px 8px', fontSize: '0.75rem', width: 'auto' }}
                            value={task.status}
                            onChange={(e) => handleMoveStatus(task._id, e.target.value)}
                            aria-label={`Change status for ${task.title}`}
                          >
                            <option value="To Do">To Do</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                          </select>

                          <Link
                            to={`/tasks/${task._id}`}
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: 'var(--primary)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3
                            }}
                          >
                            <span>Open</span>
                            <ArrowRight size={12} />
                          </Link>
                        </div>

                        <div className="task-card-footer">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {task.dueDate && (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  color: overdue ? 'var(--danger)' : 'inherit',
                                  fontWeight: overdue ? 600 : 400
                                }}
                              >
                                <Calendar size={13} />
                                {formatDate(task.dueDate)}
                              </span>
                            )}
                            <Link
                              to={`/tasks/${task._id}`}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <MessageSquare size={13} />
                              {task.commentCount || 0}
                            </Link>
                          </div>

                          {task.assignee ? (
                            <Avatar user={task.assignee} size={24} title={`Assigned to ${task.assignee.name}`} />
                          ) : (
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              Unassigned
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      )}

      {!loading && !error && projects.length > 0 && viewMode === 'list' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Project</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Due Date</th>
                <th>Comments</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                    No matching tasks found.
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task._id}>
                    <td>
                      <Link to={`/tasks/${task._id}`} style={{ fontWeight: 600 }}>
                        {task.title}
                      </Link>
                    </td>
                    <td>{task.project?.name || '—'}</td>
                    <td>
                      <span className={getStatusBadgeClass(task.status)}>{task.status}</span>
                    </td>
                    <td>
                      <span className={getPriorityBadgeClass(task.priority)}>{task.priority}</span>
                    </td>
                    <td>
                      {task.assignee ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Avatar user={task.assignee} size={24} />
                          <span>{task.assignee.name}</span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                      )}
                    </td>
                    <td>{formatDate(task.dueDate)}</td>
                    <td>{task.commentCount || 0}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => {
                            setTaskToEdit(task);
                            setTaskModalOpen(true);
                          }}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => setDeleteTarget(task)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <TaskModal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setTaskToEdit(null);
        }}
        onSaved={loadBoardData}
        projects={projects}
        defaultProjectId={selectedProjectId !== 'all' ? selectedProjectId : ''}
        defaultStatus={modalDefaultStatus}
        taskToEdit={taskToEdit}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? All task comments will be deleted too.`}
        confirmText="Delete Task"
        loading={deleting}
        onConfirm={handleDeleteTask}
        onClose={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
