import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../services/api';
import { toInputDate } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export default function TaskModal({
  open,
  onClose,
  onSaved,
  projects = [],
  defaultProjectId = '',
  defaultStatus = 'To Do',
  taskToEdit = null
}) {
  const { addToast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState('');
  const [status, setStatus] = useState('To Do');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');
  const [assignee, setAssignee] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (taskToEdit) {
      setTitle(taskToEdit.title || '');
      setDescription(taskToEdit.description || '');
      setProject(taskToEdit.project?._id || taskToEdit.project || '');
      setStatus(taskToEdit.status || 'To Do');
      setPriority(taskToEdit.priority || 'Medium');
      setDueDate(toInputDate(taskToEdit.dueDate));
      setAssignee(taskToEdit.assignee?._id || taskToEdit.assignee || '');
      setTagsInput((taskToEdit.tags || []).join(', '));
    } else {
      const initialProject =
        defaultProjectId || (projects.length ? projects[0]._id : '');
      setTitle('');
      setDescription('');
      setProject(initialProject);
      setStatus(defaultStatus || 'To Do');
      setPriority('Medium');
      setDueDate('');
      setAssignee('');
      setTagsInput('');
    }
  }, [open, taskToEdit, defaultProjectId, defaultStatus, projects]);

  if (!open) return null;

  const selectedProjectObj = projects.find((p) => p._id === project);
  const projectMembers = selectedProjectObj?.members || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || title.trim().length < 2) {
      setError('Task title must be at least 2 characters.');
      return;
    }
    if (!project) {
      setError('Please select a project.');
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        project,
        status,
        priority,
        dueDate: dueDate || null,
        assignee: assignee || null,
        tags
      };

      let res;
      if (taskToEdit) {
        res = await api.put(`/tasks/${taskToEdit._id}`, payload);
        addToast('Task updated successfully');
      } else {
        res = await api.post('/tasks', payload);
        addToast('Task created successfully');
      }

      onSaved?.(res.task);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontSize: '1.15rem' }}>
            {taskToEdit ? 'Edit Task' : 'Create New Task'}
          </h3>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label" htmlFor="task-title">
              Task Title *
            </label>
            <input
              id="task-title"
              className="form-input"
              placeholder="e.g., Implement Sprint Analytics API"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-desc">
              Description
            </label>
            <textarea
              id="task-desc"
              className="form-textarea"
              placeholder="Add acceptance criteria, links, or implementation notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="task-project">
                Project *
              </label>
              <select
                id="task-project"
                className="form-select"
                value={project}
                onChange={(e) => {
                  setProject(e.target.value);
                  setAssignee('');
                }}
                disabled={Boolean(taskToEdit)}
                required
              >
                <option value="">Select project...</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.key})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-assignee">
                Assignee
              </label>
              <select
                id="task-assignee"
                className="form-select"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
              >
                <option value="">Unassigned</option>
                {projectMembers.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="task-status">
                Status
              </label>
              <select
                id="task-status"
                className="form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-priority">
                Priority
              </label>
              <select
                id="task-priority"
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="task-due">
                Due Date
              </label>
              <input
                id="task-due"
                type="date"
                className="form-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-tags">
                Tags (comma separated)
              </label>
              <input
                id="task-tags"
                className="form-input"
                placeholder="Frontend, API, Design"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : taskToEdit ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
