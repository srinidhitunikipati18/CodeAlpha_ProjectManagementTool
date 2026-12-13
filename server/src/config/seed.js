const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const { connectDB, disconnectDB } = require('./db');

async function seedDemoData() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return { seeded: false, message: 'Database already contains data' };
  }

  const demoUsers = [
    {
      name: 'Aarav Sharma',
      email: 'demo@taskflow.app',
      password: 'password123',
      jobTitle: 'Product Lead',
      bio: 'Leading cross-functional product sprints and engineering roadmaps.',
      avatarColor: '#4f46e5'
    },
    {
      name: 'Priya Nair',
      email: 'priya@taskflow.app',
      password: 'password123',
      jobTitle: 'Senior UI/UX Designer',
      bio: 'Crafting clean SaaS interfaces and accessible design systems.',
      avatarColor: '#ec4899'
    },
    {
      name: 'Rohan Verma',
      email: 'rohan@taskflow.app',
      password: 'password123',
      jobTitle: 'Full Stack Engineer',
      bio: 'Building scalable Node.js APIs and React applications.',
      avatarColor: '#10b981'
    },
    {
      name: 'Meera Kapoor',
      email: 'meera@taskflow.app',
      password: 'password123',
      jobTitle: 'QA & DevOps Engineer',
      bio: 'Automating end-to-end test suites and CI/CD pipelines.',
      avatarColor: '#f59e0b'
    }
  ];

  const users = [];
  for (const u of demoUsers) {
    users.push(await User.create(u));
  }
  const [aarav, priya, rohan, meera] = users;

  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();

  const p1 = await Project.create({
    name: 'TaskFlow SaaS 2.0 Launch',
    key: 'TFL',
    description:
      'Next-generation collaborative workspace redesign with Kanban boards, real-time analytics, and team workflows.',
    color: '#4f46e5',
    status: 'Active',
    dueDate: new Date(now + 18 * day),
    owner: aarav._id,
    members: [aarav._id, priya._id, rohan._id, meera._id]
  });

  const p2 = await Project.create({
    name: 'Mobile Companion App',
    key: 'MCA',
    description:
      'Cross-platform mobile client for quick task updates, push reminders, and offline board caching.',
    color: '#0ea5e9',
    status: 'Active',
    dueDate: new Date(now + 32 * day),
    owner: priya._id,
    members: [priya._id, aarav._id, rohan._id]
  });

  const p3 = await Project.create({
    name: 'API Security & Performance Audit',
    key: 'ASA',
    description:
      'Comprehensive JWT hardening, rate limiting, MongoDB index optimization, and automated load testing.',
    color: '#10b981',
    status: 'Planning',
    dueDate: new Date(now + 12 * day),
    owner: rohan._id,
    members: [rohan._id, aarav._id, meera._id]
  });

  const createdTasks = await Task.insertMany([
    {
      title: 'Design modular Kanban card & column tokens',
      description:
        'Finalize spacing, priority pills, assignee avatars, and hover elevation states for desktop and mobile viewports.',
      project: p1._id,
      status: 'Completed',
      priority: 'High',
      dueDate: new Date(now - 2 * day),
      assignee: priya._id,
      createdBy: aarav._id,
      tags: ['UI/UX', 'Design System'],
      completedAt: new Date(now - 1 * day)
    },
    {
      title: 'Implement JWT authentication & protected routes',
      description:
        'Set up bcryptjs password hashing, Express auth middleware, and frontend route guards with automatic session hydration.',
      project: p1._id,
      status: 'Completed',
      priority: 'High',
      dueDate: new Date(now - 1 * day),
      assignee: rohan._id,
      createdBy: aarav._id,
      tags: ['Backend', 'Security'],
      completedAt: new Date(now - 12 * 3600 * 1000)
    },
    {
      title: 'Build drag-and-drop task status transitions',
      description:
        'Support dragging cards across To Do, In Progress, and Completed columns with optimistic UI updates and API persistence.',
      project: p1._id,
      status: 'In Progress',
      priority: 'High',
      dueDate: new Date(now + 3 * day),
      assignee: rohan._id,
      createdBy: aarav._id,
      tags: ['Frontend', 'Kanban']
    },
    {
      title: 'Add team activity feed & progress metrics',
      description:
        'Aggregate live task counts, completion percentages, and recent activity logs on the main SaaS dashboard.',
      project: p1._id,
      status: 'In Progress',
      priority: 'Medium',
      dueDate: new Date(now + 5 * day),
      assignee: aarav._id,
      createdBy: aarav._id,
      tags: ['Analytics', 'Dashboard']
    },
    {
      title: 'Write integration tests for projects & comments API',
      description:
        'Cover project membership access control, task CRUD, status transitions, and comment ownership permissions.',
      project: p1._id,
      status: 'To Do',
      priority: 'Medium',
      dueDate: new Date(now + 7 * day),
      assignee: meera._id,
      createdBy: aarav._id,
      tags: ['QA', 'Testing']
    },
    {
      title: 'Draft onboarding empty states & tooltips',
      description:
        'Create welcoming empty states with clear primary CTAs when a user has no tasks or projects yet.',
      project: p1._id,
      status: 'To Do',
      priority: 'Low',
      dueDate: new Date(now + 10 * day),
      assignee: priya._id,
      createdBy: priya._id,
      tags: ['Copywriting', 'UX']
    },
    {
      title: 'Prototype mobile swipe gestures for task cards',
      description:
        'Test quick-complete swipe right and snooze swipe left interactions on iOS and Android prototypes.',
      project: p2._id,
      status: 'In Progress',
      priority: 'High',
      dueDate: new Date(now + 6 * day),
      assignee: priya._id,
      createdBy: priya._id,
      tags: ['Mobile', 'Prototype']
    },
    {
      title: 'Configure push notification payload schema',
      description:
        'Define JSON payload for task assignment, due-date reminders, and @comment notifications.',
      project: p2._id,
      status: 'To Do',
      priority: 'Medium',
      dueDate: new Date(now + 11 * day),
      assignee: rohan._id,
      createdBy: aarav._id,
      tags: ['API', 'Notifications']
    },
    {
      title: 'Benchmark Mongoose aggregation queries',
      description:
        'Verify compound index coverage on project + status queries under 10k task documents.',
      project: p3._id,
      status: 'To Do',
      priority: 'High',
      dueDate: new Date(now + 4 * day),
      assignee: meera._id,
      createdBy: rohan._id,
      tags: ['MongoDB', 'Performance']
    },
    {
      title: 'Audit password policy & error responses',
      description:
        'Ensure no plain-text passwords or stack traces are ever leaked in production error payloads.',
      project: p3._id,
      status: 'Completed',
      priority: 'High',
      dueDate: new Date(now - 3 * day),
      assignee: aarav._id,
      createdBy: rohan._id,
      tags: ['Security'],
      completedAt: new Date(now - 2 * day)
    }
  ]);

  await Comment.insertMany([
    {
      task: createdTasks[2]._id,
      author: priya._id,
      content: 'I updated the Figma spec with subtle drop-zone highlight borders when dragging cards.'
    },
    {
      task: createdTasks[2]._id,
      author: rohan._id,
      content: 'Awesome, wiring up the PATCH /api/tasks/:id/status endpoint with optimistic fallback now.'
    },
    {
      task: createdTasks[3]._id,
      author: aarav._id,
      content: 'Dashboard numbers now pull straight from MongoDB Task and Activity collections.'
    },
    {
      task: createdTasks[4]._id,
      author: meera._id,
      content: 'Will include negative permission tests so non-members receive 403 Forbidden.'
    }
  ]);

  await Activity.insertMany([
    {
      project: p1._id,
      user: aarav._id,
      action: 'created_project',
      details: 'Aarav Sharma created project "TaskFlow SaaS 2.0 Launch"'
    },
    {
      project: p1._id,
      task: createdTasks[0]._id,
      user: priya._id,
      action: 'updated_status',
      details: 'Priya Nair moved "Design modular Kanban card & column tokens" to Completed'
    },
    {
      project: p1._id,
      task: createdTasks[1]._id,
      user: rohan._id,
      action: 'updated_status',
      details: 'Rohan Verma moved "Implement JWT authentication & protected routes" to Completed'
    },
    {
      project: p1._id,
      task: createdTasks[2]._id,
      user: rohan._id,
      action: 'added_comment',
      details: 'Rohan Verma commented on "Build drag-and-drop task status transitions"'
    },
    {
      project: p2._id,
      user: priya._id,
      action: 'created_project',
      details: 'Priya Nair created project "Mobile Companion App"'
    },
    {
      project: p3._id,
      user: rohan._id,
      action: 'created_project',
      details: 'Rohan Verma created project "API Security & Performance Audit"'
    }
  ]);

  return { seeded: true, users: users.length, projects: 3, tasks: createdTasks.length };
}

if (require.main === module) {
  (async () => {
    try {
      const conn = await connectDB();
      console.log(`[Seed] Connected (${conn.mode})`);
      const result = await seedDemoData();
      console.log('[Seed]', result);
    } catch (err) {
      console.error('[Seed Error]', err);
      process.exitCode = 1;
    } finally {
      await disconnectDB();
    }
  })();
}

module.exports = { seedDemoData };
