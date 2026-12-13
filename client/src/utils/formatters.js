export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatDate(dateInput) {
  if (!dateInput) return 'No due date';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function toInputDate(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export function timeAgo(dateInput) {
  if (!dateInput) return '';
  const seconds = Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(dateInput);
}

export function isOverdue(dateInput, status) {
  if (!dateInput || status === 'Completed') return false;
  const due = new Date(dateInput);
  due.setHours(23, 59, 59, 999);
  return due.getTime() < Date.now();
}

export function getStatusBadgeClass(status) {
  if (status === 'Completed') return 'badge badge-completed';
  if (status === 'In Progress') return 'badge badge-progress';
  return 'badge badge-todo';
}

export function getPriorityBadgeClass(priority) {
  if (priority === 'High') return 'badge badge-high';
  if (priority === 'Low') return 'badge badge-low';
  return 'badge badge-medium';
}
