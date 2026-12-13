import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Trash2,
  MessageSquare,
  Send,
  Edit3,
  Clock,
  Check,
  X
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import Avatar from '../components/Avatar';
import ConfirmModal from '../components/ConfirmModal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatDateTime,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  toInputDate
} from '../utils/formatters';

export default function TaskDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editable task state
  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'To Do',
    priority: 'Medium',
    dueDate: '',
    assignee: '',
    tagsInput: ''
  });
  const [savingTask, setSavingTask] = useState(false);

  // Comment state
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadTask = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/tasks/${id}`);
      setTask(res.task);
      setComments(res.comments || []);
      setForm({
        title: res.task.title || '',
        description: res.task.description || '',
        status: res.task.status || 'To Do',
        priority: res.task.priority || 'Medium',
        dueDate: toInputDate(res.task.dueDate),
        assignee: res.task.assignee?._id || '',
        tagsInput: (res.task.tags || []).join(', ')
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setSavingTask(true);
    try {
      const tags = form.tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await api.put(`/tasks/${id}`, {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate || null,
        assignee: form.assignee || null,
        tags
      });
      setTask((prev) => ({ ...prev, ...res.task, project: prev.project }));
      addToast('Task updated successfully');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingTask(false);
    }
  };

  const handleDeleteTask = async () => {
    setDeleting(true);
    try {
      await api.del(`/tasks/${id}`);
      addToast('Task deleted');
      navigate(task?.project?._id ? `/projects/${task.project._id}/board` : '/board');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setPostingComment(true);
    try {
      const res = await api.post(`/comments/task/${id}`, {
        content: newComment.trim()
      });
      setComments((prev) => [...prev, res.comment]);
      setNewComment('');
      addToast('Comment posted');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleSaveEditedComment = async (commentId) => {
    if (!editingCommentText.trim()) return;
    try {
      const res = await api.put(`/comments/${commentId}`, {
        content: editingCommentText.trim()
      });
      setComments((prev) =>
        prev.map((c) => (c._id === commentId ? res.comment : c))
      );
      setEditingCommentId(null);
      addToast('Comment updated');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await api.del(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      addToast('Comment deleted');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const projectMembers = task?.project?.members || [];
  const isProjectOwner =
    task?.project && String(task.project.owner) === String(user?._id);

  return (
    <AppLayout title={task ? task.title : 'Task Details'}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 18,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link
            to={task?.project?._id ? `/projects/${task.project._id}/board` : '/board'}
            className="btn btn-ghost btn-sm"
          >
            <ArrowLeft size={15} />
            <span>Back to Board</span>
          </Link>
          {task?.project && (
            <Link to={`/projects/${task.project._id}`} className="badge badge-primary">
              {task.project.name} ({task.project.key})
            </Link>
          )}
        </div>

        {task && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 size={14} />
            <span>Delete Task</span>
          </button>
        )}
      </div>

      {loading && (
        <div className="spinner-wrap">
          <div className="spinner" />
          <span>Loading task details...</span>
        </div>
      )}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && task && (
        <div className="dashboard-grid">
          {/* Task Editor Form */}
          <div className="card card-padded">
            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              <span className={getStatusBadgeClass(form.status)}>{form.status}</span>
              <span className={getPriorityBadgeClass(form.priority)}>{form.priority} Priority</span>
            </div>

            <form onSubmit={handleSaveTask} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="td-title">Task Title</label>
                <input
                  id="td-title"
                  className="form-input"
                  style={{ fontSize: '1.08rem', fontWeight: 700 }}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="td-desc">Description</label>
                <textarea
                  id="td-desc"
                  className="form-textarea"
                  style={{ minHeight: 130 }}
                  placeholder="Describe requirements, edge cases, or links..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="td-status">Status</label>
                  <select
                    id="td-status"
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="td-priority">Priority</label>
                  <select
                    id="td-priority"
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="td-assignee">Assignee</label>
                  <select
                    id="td-assignee"
                    className="form-select"
                    value={form.assignee}
                    onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {projectMembers.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name} ({m.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="td-due">Due Date</label>
                  <input
                    id="td-due"
                    type="date"
                    className="form-input"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="td-tags">Tags (comma separated)</label>
                <input
                  id="td-tags"
                  className="form-input"
                  value={form.tagsInput}
                  onChange={(e) => setForm({ ...form, tagsInput: e.target.value })}
                  placeholder="Backend, Auth, UI"
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 10,
                  borderTop: '1px solid var(--border)',
                  flexWrap: 'wrap',
                  gap: 10
                }}
              >
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Created by {task.createdBy?.name || 'Team member'} · {formatDateTime(task.createdAt)}
                </span>
                <button type="submit" className="btn btn-primary" disabled={savingTask}>
                  <Save size={16} />
                  <span>{savingTask ? 'Saving...' : 'Save Task Changes'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Comments & Communication */}
          <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageSquare size={18} color="var(--primary)" />
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                Task Discussion ({comments.length})
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 440, overflowY: 'auto' }}>
              {comments.length === 0 ? (
                <div
                  style={{
                    padding: '28px 16px',
                    textAlign: 'center',
                    background: 'var(--bg-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-muted)',
                    fontSize: '0.88rem'
                  }}
                >
                  No comments yet. Start the conversation with your team!
                </div>
              ) : (
                comments.map((comment) => {
                  const isAuthor = String(comment.author?._id) === String(user?._id);
                  const isEditing = editingCommentId === comment._id;

                  return (
                    <div
                      key={comment._id}
                      style={{
                        padding: 13,
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-subtle)'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 8
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <Avatar user={comment.author} size={28} />
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                              {comment.author?.name || 'Team Member'}
                            </div>
                            <div
                              style={{
                                fontSize: '0.72rem',
                                color: 'var(--text-muted)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 5
                              }}
                            >
                              <Clock size={11} />
                              <span>{formatDateTime(comment.createdAt)}</span>
                              {comment.isEdited && <span>(edited)</span>}
                            </div>
                          </div>
                        </div>

                        {(isAuthor || isProjectOwner) && !isEditing && (
                          <div style={{ display: 'flex', gap: 2 }}>
                            {isAuthor && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                title="Edit comment"
                                onClick={() => {
                                  setEditingCommentId(comment._id);
                                  setEditingCommentText(comment.content);
                                }}
                              >
                                <Edit3 size={13} />
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              title="Delete comment"
                              onClick={() => handleDeleteComment(comment._id)}
                              style={{ color: 'var(--danger)' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>

                      {isEditing ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <textarea
                            className="form-textarea"
                            style={{ minHeight: 70 }}
                            value={editingCommentText}
                            onChange={(e) => setEditingCommentText(e.target.value)}
                          />
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setEditingCommentId(null)}
                            >
                              <X size={13} />
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleSaveEditedComment(comment._id)}
                            >
                              <Check size={13} />
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p style={{ margin: 0, fontSize: '0.89rem', whiteSpace: 'pre-wrap' }}>
                          {comment.content}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleAddComment}
              style={{
                marginTop: 'auto',
                paddingTop: 12,
                borderTop: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              <textarea
                className="form-textarea"
                style={{ minHeight: 80 }}
                placeholder="Write a comment or status update..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={postingComment || !newComment.trim()}
                >
                  <Send size={14} />
                  <span>{postingComment ? 'Posting...' : 'Post Comment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteOpen}
        title="Delete Task"
        message={`Are you sure you want to delete "${task?.title}"? All comments on this task will be deleted.`}
        confirmText="Delete Task"
        loading={deleting}
        onConfirm={handleDeleteTask}
        onClose={() => setDeleteOpen(false)}
      />
    </AppLayout>
  );
}
