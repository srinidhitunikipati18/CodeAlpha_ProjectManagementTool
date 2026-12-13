import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  ListTodo,
  Clock,
  Loader,
  CheckCircle2,
  ArrowRight,
  Plus,
  Activity as ActivityIcon,
  Calendar
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import Avatar from '../components/Avatar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatDate,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  isOverdue,
  timeAgo
} from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/dashboard');
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.stats || {
    totalProjects: 0,
    totalTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
    assignedToMe: 0,
    completionRate: 0
  };

  const statCards = [
    {
      label: 'Total Projects',
      value: stats.totalProjects,
      meta: 'Active team spaces',
      icon: FolderKanban,
      color: '#4f46e5',
      bg: 'rgba(79, 70, 229, 0.12)'
    },
    {
      label: 'Total Tasks',
      value: stats.totalTasks,
      meta: `${stats.assignedToMe} assigned to you`,
      icon: ListTodo,
      color: '#0ea5e9',
      bg: 'rgba(14, 165, 233, 0.12)'
    },
    {
      label: 'Pending (To Do)',
      value: stats.pendingTasks,
      meta: 'Ready to pick up',
      icon: Clock,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.14)'
    },
    {
      label: 'In Progress',
      value: stats.inProgressTasks,
      meta: `${stats.overdueTasks} overdue`,
      icon: Loader,
      color: '#8b5cf6',
      bg: 'rgba(139, 92, 246, 0.14)'
    },
    {
      label: 'Completed',
      value: stats.completedTasks,
      meta: `${stats.completionRate}% completion rate`,
      icon: CheckCircle2,
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.14)'
    }
  ];

  const pb = data?.priorityBreakdown || { High: 0, Medium: 0, Low: 0 };
  const totalForBars = Math.max(stats.totalTasks, 1);

  return (
    <AppLayout
      title="Dashboard"
      action={
        <Link to="/board" className="btn btn-primary btn-sm">
          <span>Open Board</span>
          <ArrowRight size={15} />
        </Link>
      }
    >
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="page-subtitle">
            Live overview of your group projects, task progress, and team activity.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/projects/new" className="btn btn-primary">
            <Plus size={16} />
            <span>Create Project</span>
          </Link>
        </div>
      </div>

      {loading && (
        <div className="spinner-wrap">
          <div className="spinner" />
          <span>Loading live workspace metrics...</span>
        </div>
      )}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && (
        <>
          {/* Statistics Cards */}
          <div className="stats-grid">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">{card.label}</span>
                    <span
                      className="stat-icon"
                      style={{ background: card.bg, color: card.color }}
                    >
                      <Icon size={18} />
                    </span>
                  </div>
                  <div className="stat-value">{card.value}</div>
                  <div className="stat-meta">{card.meta}</div>
                </div>
              );
            })}
          </div>

          {/* Task Progress Overview */}
          <div className="card card-padded" style={{ marginBottom: 20 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                flexWrap: 'wrap',
                marginBottom: 14
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                  Task Progress Overview
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Distribution across workflow stages and priority levels
                </p>
              </div>
              <span className="badge badge-primary" style={{ fontSize: '0.82rem', padding: '5px 12px' }}>
                {stats.completionRate}% Overall Completion
              </span>
            </div>

            {/* Segmented progress bar */}
            <div
              style={{
                display: 'flex',
                height: 12,
                borderRadius: 999,
                overflow: 'hidden',
                background: 'var(--bg-subtle)',
                marginBottom: 14
              }}
            >
              <div
                style={{
                  width: `${(stats.completedTasks / totalForBars) * 100}%`,
                  background: '#10b981',
                  transition: 'width 0.4s ease'
                }}
                title={`Completed: ${stats.completedTasks}`}
              />
              <div
                style={{
                  width: `${(stats.inProgressTasks / totalForBars) * 100}%`,
                  background: '#0ea5e9',
                  transition: 'width 0.4s ease'
                }}
                title={`In Progress: ${stats.inProgressTasks}`}
              />
              <div
                style={{
                  width: `${(stats.pendingTasks / totalForBars) * 100}%`,
                  background: '#94a3b8',
                  transition: 'width 0.4s ease'
                }}
                title={`To Do: ${stats.pendingTasks}`}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 16,
                fontSize: '0.83rem'
              }}
            >
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span className="col-dot" style={{ background: '#10b981' }} />
                  Completed: <strong>{stats.completedTasks}</strong>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span className="col-dot" style={{ background: '#0ea5e9' }} />
                  In Progress: <strong>{stats.inProgressTasks}</strong>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span className="col-dot" style={{ background: '#94a3b8' }} />
                  To Do: <strong>{stats.pendingTasks}</strong>
                </span>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <span className="badge badge-high">High: {pb.High}</span>
                <span className="badge badge-medium">Medium: {pb.Medium}</span>
                <span className="badge badge-low">Low: {pb.Low}</span>
              </div>
            </div>
          </div>

          <div className="dashboard-grid">
            {/* Recent Projects + Upcoming Tasks */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="card card-padded">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 16
                  }}
                >
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recent Projects</h2>
                  <Link
                    to="/projects"
                    style={{ fontSize: '0.84rem', color: 'var(--primary)', fontWeight: 600 }}
                  >
                    View all
                  </Link>
                </div>

                {data.recentProjects.length === 0 ? (
                  <div className="empty-state" style={{ padding: 28 }}>
                    <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                      No projects yet. Create your first team project to get started.
                    </p>
                    <Link to="/projects/new" className="btn btn-primary btn-sm">
                      Create Project
                    </Link>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {data.recentProjects.map((proj) => (
                      <Link
                        key={proj._id}
                        to={`/projects/${proj._id}`}
                        style={{
                          padding: 14,
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                          transition: 'background 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 3,
                                background: proj.color || '#4f46e5'
                              }}
                            />
                            <strong style={{ fontSize: '0.94rem' }}>{proj.name}</strong>
                            <span className="badge badge-todo">{proj.key}</span>
                          </div>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)' }}>
                            {proj.stats?.progress || 0}%
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${proj.stats?.progress || 0}%`,
                              background: proj.color || '#4f46e5'
                            }}
                          />
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '0.78rem',
                            color: 'var(--text-muted)'
                          }}
                        >
                          <span>
                            {proj.stats?.completedTasks || 0} of {proj.stats?.totalTasks || 0} tasks done
                          </span>
                          <div className="avatar-stack">
                            {(proj.members || []).slice(0, 4).map((m) => (
                              <Avatar key={m._id} user={m} size={24} />
                            ))}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Priority / Upcoming Tasks */}
              <div className="card card-padded">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 16
                  }}
                >
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Focus Tasks</h2>
                  <Link
                    to="/board"
                    style={{ fontSize: '0.84rem', color: 'var(--primary)', fontWeight: 600 }}
                  >
                    Open Task Board
                  </Link>
                </div>

                {data.upcomingTasks.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    All caught up! No pending tasks right now.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {data.upcomingTasks.map((task) => {
                      const overdue = isOverdue(task.dueDate, task.status);
                      return (
                        <Link
                          key={task._id}
                          to={`/tasks/${task._id}`}
                          style={{
                            padding: '11px 13px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: '0.9rem',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}
                            >
                              {task.title}
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                marginTop: 4,
                                fontSize: '0.76rem',
                                color: 'var(--text-muted)'
                              }}
                            >
                              <span>{task.project?.name}</span>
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
                                  <Calendar size={12} />
                                  {formatDate(task.dueDate)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            <span className={getPriorityBadgeClass(task.priority)}>
                              {task.priority}
                            </span>
                            <span className={getStatusBadgeClass(task.status)}>
                              {task.status}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Task Activities */}
            <div className="card card-padded" style={{ height: 'fit-content' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 16
                }}
              >
                <ActivityIcon size={18} color="var(--primary)" />
                <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recent Task Activities</h2>
              </div>

              {data.recentActivities.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Activity logs will appear here as your team creates and updates tasks.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {data.recentActivities.map((act) => (
                    <div
                      key={act._id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 11,
                        paddingBottom: 12,
                        borderBottom: '1px solid var(--border)'
                      }}
                    >
                      <Avatar user={act.user} size={30} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '0.86rem', color: 'var(--text)' }}>
                          {act.details}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            marginTop: 4,
                            fontSize: '0.75rem',
                            color: 'var(--text-muted)'
                          }}
                        >
                          {act.project && (
                            <span
                              style={{
                                fontWeight: 600,
                                color: act.project.color || 'var(--primary)'
                              }}
                            >
                              {act.project.key}
                            </span>
                          )}
                          <span>·</span>
                          <span>{timeAgo(act.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </AppLayout>
  );
}
