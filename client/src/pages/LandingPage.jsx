import { Link } from 'react-router-dom';
import {
  CheckSquare,
  ArrowRight,
  Columns3,
  Users,
  MessageSquare,
  BarChart3,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: Columns3,
      title: 'Trello-Style Kanban Boards',
      desc: 'Organize work across To Do, In Progress, and Completed columns with smooth drag-and-drop and instant filtering.'
    },
    {
      icon: Users,
      title: 'Collaborative Group Projects',
      desc: 'Create team workspaces, invite members by email, assign tasks clearly, and track project completion in real time.'
    },
    {
      icon: MessageSquare,
      title: 'Threaded Task Comments',
      desc: 'Discuss implementation details directly inside every task with live timestamps, commenter profiles, and edit history.'
    },
    {
      icon: BarChart3,
      title: 'Live SaaS Analytics',
      desc: 'Monitor total projects, pending work, overdue alerts, and team activity from a single real-time dashboard.'
    },
    {
      icon: ShieldCheck,
      title: 'Enterprise JWT Security',
      desc: 'Encrypted password hashing with bcrypt, protected API routes, and project-level membership access control.'
    },
    {
      icon: Zap,
      title: 'Fast & Responsive Anywhere',
      desc: 'Built for desktop, tablet, and mobile viewports with persistent Light and Dark workspace themes.'
    }
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="landing-nav">
        <div
          className="container"
          style={{
            height: 68,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16
          }}
        >
          <Link to="/" className="brand-mark" style={{ color: 'var(--text)' }}>
            <span className="brand-icon">
              <CheckSquare size={19} />
            </span>
            <span>TaskFlow</span>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary">
                <span>Open Dashboard</span>
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary">
                  <span>Get Started Free</span>
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <section className="landing-hero">
          <div className="container">
            <div className="hero-pill">
              <Zap size={14} />
              <span>CodeAlpha Full-Stack Project Management Suite</span>
            </div>
            <h1 className="hero-title">
              Ship team projects faster with{' '}
              <span className="hero-gradient-text">clarity & momentum</span>
            </h1>
            <p className="hero-subtitle">
              TaskFlow unifies Kanban task boards, group project collaboration, priority tracking,
              and contextual task discussions into one fast, modern SaaS workspace.
            </p>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 14,
                flexWrap: 'wrap',
                marginBottom: 48
              }}
            >
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="btn btn-primary btn-lg"
              >
                <span>{isAuthenticated ? 'Go to Workspace' : 'Create Free Workspace'}</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn btn-secondary btn-lg">
                Try Live Demo Account
              </Link>
            </div>

            {/* Interactive Board Preview Mockup */}
            <div
              className="card"
              style={{
                padding: 20,
                textAlign: 'left',
                boxShadow: 'var(--shadow-lg)',
                borderRadius: 'var(--radius-xl)',
                background: 'var(--surface)'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                  flexWrap: 'wrap',
                  gap: 10
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 4,
                      background: '#4f46e5',
                      display: 'inline-block'
                    }}
                  />
                  <strong style={{ fontSize: '0.98rem' }}>TaskFlow SaaS 2.0 Launch</strong>
                  <span className="badge badge-primary">Active Sprint</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <CheckCircle2 size={15} color="#10b981" />
                  <span>68% Sprint Progress</span>
                </div>
              </div>

              <div className="kanban-board">
                <div className="kanban-column" style={{ minHeight: 'auto' }}>
                  <div className="kanban-col-header">
                    <span className="kanban-col-title">
                      <span className="col-dot" style={{ background: '#64748b' }} />
                      To Do
                    </span>
                    <span className="kanban-count">2</span>
                  </div>
                  <div className="task-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span className="badge badge-medium">Medium</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>TFL-14</span>
                    </div>
                    <div className="task-card-title">Write API integration test suite</div>
                    <div className="task-card-footer">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={13} /> Dec 20
                      </span>
                      <span>2 comments</span>
                    </div>
                  </div>
                </div>

                <div className="kanban-column" style={{ minHeight: 'auto' }}>
                  <div className="kanban-col-header">
                    <span className="kanban-col-title">
                      <span className="col-dot" style={{ background: '#0ea5e9' }} />
                      In Progress
                    </span>
                    <span className="kanban-count">1</span>
                  </div>
                  <div className="task-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span className="badge badge-high">High</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>TFL-12</span>
                    </div>
                    <div className="task-card-title">Build drag-and-drop Kanban board</div>
                    <div className="task-card-footer">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={13} /> Dec 16
                      </span>
                      <span>5 comments</span>
                    </div>
                  </div>
                </div>

                <div className="kanban-column" style={{ minHeight: 'auto' }}>
                  <div className="kanban-col-header">
                    <span className="kanban-col-title">
                      <span className="col-dot" style={{ background: '#10b981' }} />
                      Completed
                    </span>
                    <span className="kanban-count">2</span>
                  </div>
                  <div className="task-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span className="badge badge-high">High</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>TFL-09</span>
                    </div>
                    <div className="task-card-title">JWT Auth & Mongoose schema architecture</div>
                    <div className="task-card-footer">
                      <span style={{ color: '#10b981', fontWeight: 600 }}>Done</span>
                      <span>4 comments</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section style={{ padding: '56px 0 80px', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
          <div className="container">
            <div style={{ textAlign: 'center', marginBottom: 42 }}>
              <h2 style={{ fontSize: '1.9rem', fontWeight: 800, marginBottom: 10 }}>
                Everything modern product teams need
              </h2>
              <p style={{ color: 'var(--text-muted)', maxWidth: 580, margin: '0 auto' }}>
                Designed with inspiration from Trello and Asana so teams spend less time managing tools and more time shipping.
              </p>
            </div>

            <div className="feature-grid">
              {features.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="card card-padded">
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 11,
                        background: 'var(--primary-soft)',
                        color: 'var(--primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 14
                      }}
                    >
                      <Icon size={21} />
                    </div>
                    <h3 style={{ fontSize: '1.05rem', marginBottom: 8 }}>{feat.title}</h3>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.89rem' }}>
                      {feat.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer
        style={{
          padding: '24px 0',
          borderTop: '1px solid var(--border)',
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.85rem'
        }}
      >
        <div className="container">
          TaskFlow Project Management System · Built with React, Node.js, Express & MongoDB
        </div>
      </footer>
    </div>
  );
}
