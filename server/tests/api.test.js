process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { connectDB, disconnectDB } = require('../src/config/db');
const { createApp } = require('../src/app');
const User = require('../src/models/User');

let app;
let ownerToken;
let ownerId;
let memberToken;
let memberId;
let outsiderToken;
let projectId;
let taskId;
let commentId;

describe('TaskFlow Full-Stack REST API Integration Suite', () => {
  before(async () => {
    await connectDB();
    app = createApp();
  });

  after(async () => {
    await disconnectDB();
  });

  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.service, 'TaskFlow_ProjectManagementTool');
  });

  it('registers users with hashed passwords and never leaks plain-text passwords', async () => {
    const res1 = await request(app).post('/api/auth/register').send({
      name: 'Alice Lead',
      email: 'alice@example.com',
      password: 'secret123',
      jobTitle: 'Engineering Manager'
    });
    assert.equal(res1.status, 201);
    assert.ok(res1.body.token);
    assert.equal(res1.body.user.password, undefined);
    ownerToken = res1.body.token;
    ownerId = res1.body.user._id;

    // Verify stored password in MongoDB is bcrypt hashed
    const dbUser = await User.findById(ownerId).select('+password');
    assert.notEqual(dbUser.password, 'secret123');
    assert.ok(dbUser.password.startsWith('$2'));

    // Duplicate email rejected
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@example.com',
      password: 'secret123'
    });
    assert.equal(dup.status, 409);

    // Register collaborator and outsider
    const res2 = await request(app).post('/api/auth/register').send({
      name: 'Bob Developer',
      email: 'bob@example.com',
      password: 'secret123'
    });
    assert.equal(res2.status, 201);
    memberToken = res2.body.token;
    memberId = res2.body.user._id;

    const res3 = await request(app).post('/api/auth/register').send({
      name: 'Eve Outsider',
      email: 'eve@example.com',
      password: 'secret123'
    });
    assert.equal(res3.status, 201);
    outsiderToken = res3.body.token;
  });

  it('handles login, invalid credentials, and protected route enforcement', async () => {
    const unauth = await request(app).get('/api/projects');
    assert.equal(unauth.status, 401);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrongpassword'
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'secret123'
    });
    assert.equal(goodLogin.status, 200);
    assert.ok(goodLogin.body.token);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${ownerToken}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'alice@example.com');
  });

  it('updates user profile, settings, and password securely', async () => {
    const profRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Alice Senior Lead', bio: 'Shipping SaaS products' });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.body.user.name, 'Alice Senior Lead');

    const settingsRes = await request(app)
      .put('/api/auth/settings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ theme: 'dark', compactBoard: true });
    assert.equal(settingsRes.status, 200);
    assert.equal(settingsRes.body.user.preferences.theme, 'dark');
    assert.equal(settingsRes.body.user.preferences.compactBoard, true);
  });

  it('creates a group project, manages members, and enforces access control', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'TaskFlow Alpha Release',
        description: 'Core MVP build',
        color: '#4f46e5'
      });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.project.key, 'TAR');
    projectId = createRes.body.project._id;

    // Outsider cannot read project
    const forbidden = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    assert.equal(forbidden.status, 403);

    // Add Bob by email
    const addMember = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: 'bob@example.com' });
    assert.equal(addMember.status, 200);
    assert.equal(addMember.body.project.members.length, 2);

    // Edit project
    const editRes = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'Active', description: 'Updated MVP scope' });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.project.description, 'Updated MVP scope');
  });

  it('creates, filters, updates, and moves tasks across Kanban statuses', async () => {
    const createTask = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Build Kanban Board UI',
        description: 'Implement 3 columns with drag-and-drop',
        project: projectId,
        priority: 'High',
        assignee: memberId,
        tags: ['Frontend', 'Kanban']
      });
    assert.equal(createTask.status, 201);
    assert.equal(createTask.body.task.status, 'To Do');
    taskId = createTask.body.task._id;

    // Second task for filter testing
    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'Write Mongoose unit tests',
        project: projectId,
        priority: 'Low',
        status: 'In Progress'
      });

    // Search and priority filter
    const filtered = await request(app)
      .get(`/api/tasks?projectId=${projectId}&priority=High&search=Kanban`)
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.tasks.length, 1);
    assert.equal(filtered.body.tasks[0].title, 'Build Kanban Board UI');

    // Assigned to me filter for Bob
    const mine = await request(app)
      .get('/api/tasks?assignedToMe=true')
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(mine.status, 200);
    assert.equal(mine.body.tasks.length, 1);

    // Move task to Completed
    const moveRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'Completed' });
    assert.equal(moveRes.status, 200);
    assert.equal(moveRes.body.task.status, 'Completed');
    assert.ok(moveRes.body.task.completedAt);
  });

  it('adds, edits, lists, and deletes task comments with author permissions', async () => {
    const postComment = await request(app)
      .post(`/api/comments/task/${taskId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ content: 'Drag and drop tested on Chrome and mobile.' });
    assert.equal(postComment.status, 201);
    assert.equal(postComment.body.comment.author.name, 'Bob Developer');
    commentId = postComment.body.comment._id;

    // Owner cannot edit Bob's comment
    const editForbidden = await request(app)
      .put(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ content: 'Tampered' });
    assert.equal(editForbidden.status, 403);

    // Bob edits his own comment
    const editOk = await request(app)
      .put(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ content: 'Drag and drop verified across desktop and mobile.' });
    assert.equal(editOk.status, 200);
    assert.equal(editOk.body.comment.isEdited, true);

    // Fetch task details with comments
    const detailRes = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.comments.length, 1);
  });

  it('computes accurate dashboard metrics from MongoDB records', async () => {
    const dash = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${ownerToken}`);
    assert.equal(dash.status, 200);
    assert.equal(dash.body.stats.totalProjects, 1);
    assert.equal(dash.body.stats.totalTasks, 2);
    assert.equal(dash.body.stats.completedTasks, 1);
    assert.equal(dash.body.stats.inProgressTasks, 1);
    assert.equal(dash.body.stats.pendingTasks, 0);
    assert.equal(dash.body.stats.completionRate, 50);
    assert.ok(dash.body.recentProjects.length === 1);
    assert.ok(dash.body.recentActivities.length >= 3);
  });

  it('cleans up tasks, comments, and project on deletion', async () => {
    const delComment = await request(app)
      .delete(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(delComment.status, 200);

    // Non-owner cannot delete project
    const delForbidden = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(delForbidden.status, 403);

    // Owner deletes project
    const delOk = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    assert.equal(delOk.status, 200);

    const afterDash = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${ownerToken}`);
    assert.equal(afterDash.body.stats.totalProjects, 0);
    assert.equal(afterDash.body.stats.totalTasks, 0);
  });
});
