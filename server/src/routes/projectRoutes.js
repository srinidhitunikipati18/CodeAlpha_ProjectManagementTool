const express = require('express');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { isProjectOwner, requireProjectAccess } = require('../utils/projectAccess');

const router = express.Router();

router.use(protect);

async function attachProjectMetrics(projects) {
  if (!projects.length) return [];
  const projectIds = projects.map((p) => p._id);

  const counts = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: { project: '$project', status: '$status' },
        count: { $sum: 1 }
      }
    }
  ]);

  const statsMap = new Map();
  for (const id of projectIds) {
    statsMap.set(String(id), {
      totalTasks: 0,
      todoTasks: 0,
      inProgressTasks: 0,
      completedTasks: 0,
      progress: 0
    });
  }

  for (const row of counts) {
    const pid = String(row._id.project);
    const stat = statsMap.get(pid);
    if (!stat) continue;
    stat.totalTasks += row.count;
    if (row._id.status === 'To Do') stat.todoTasks += row.count;
    if (row._id.status === 'In Progress') stat.inProgressTasks += row.count;
    if (row._id.status === 'Completed') stat.completedTasks += row.count;
  }

  return projects.map((p) => {
    const obj = typeof p.toJSON === 'function' ? p.toJSON() : { ...p };
    const stat = statsMap.get(String(p._id));
    stat.progress = stat.totalTasks
      ? Math.round((stat.completedTasks / stat.totalTasks) * 100)
      : 0;
    return { ...obj, stats: stat };
  });
}

// GET /api/projects
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', status = '' } = req.query;
    const query = {
      $or: [{ owner: req.user._id }, { members: req.user._id }]
    };

    if (status && status !== 'All') {
      query.status = status;
    }

    if (String(search).trim()) {
      const term = String(search).trim();
      query.$and = [
        {
          $or: [
            { name: { $regex: term, $options: 'i' } },
            { description: { $regex: term, $options: 'i' } },
            { key: { $regex: term, $options: 'i' } }
          ]
        }
      ];
    }

    const projects = await Project.find(query)
      .populate('owner', 'name email jobTitle avatarColor')
      .populate('members', 'name email jobTitle avatarColor')
      .sort({ updatedAt: -1 });

    const enriched = await attachProjectMetrics(projects);

    res.status(200).json({
      success: true,
      projects: enriched
    });
  })
);

// POST /api/projects
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, key, description, color, status, dueDate, memberEmails = [], memberIds = [] } =
      req.body;

    if (!name || String(name).trim().length < 2) {
      throw new AppError('Project name must be at least 2 characters', 400);
    }

    const resolvedMemberIds = new Set([String(req.user._id)]);

    if (Array.isArray(memberIds) && memberIds.length) {
      const foundUsers = await User.find({ _id: { $in: memberIds } }).select('_id');
      foundUsers.forEach((u) => resolvedMemberIds.add(String(u._id)));
    }

    if (Array.isArray(memberEmails) && memberEmails.length) {
      const cleanEmails = memberEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean);
      if (cleanEmails.length) {
        const foundByEmail = await User.find({ email: { $in: cleanEmails } }).select('_id');
        foundByEmail.forEach((u) => resolvedMemberIds.add(String(u._id)));
      }
    }

    const project = await Project.create({
      name: String(name).trim(),
      key: key ? String(key).trim().toUpperCase() : undefined,
      description: description ? String(description).trim() : '',
      color: color || '#4f46e5',
      status: status || 'Active',
      dueDate: dueDate || null,
      owner: req.user._id,
      members: Array.from(resolvedMemberIds)
    });

    await logActivity({
      project: project._id,
      user: req.user._id,
      action: 'created_project',
      details: `${req.user.name} created project "${project.name}"`
    });

    const populated = await Project.findById(project._id)
      .populate('owner', 'name email jobTitle avatarColor')
      .populate('members', 'name email jobTitle avatarColor');

    const [enriched] = await attachProjectMetrics([populated]);

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project: enriched
    });
  })
);

// GET /api/projects/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const project = await requireProjectAccess(req.params.id, req.user._id, true);
    const [enriched] = await attachProjectMetrics([project]);

    const tasks = await Task.find({ project: project._id })
      .populate('assignee', 'name email jobTitle avatarColor')
      .populate('createdBy', 'name email avatarColor')
      .sort({ status: 1, position: 1, updatedAt: -1 });

    const activities = await Activity.find({ project: project._id })
      .populate('user', 'name email avatarColor')
      .sort({ createdAt: -1 })
      .limit(15);

    res.status(200).json({
      success: true,
      project: enriched,
      tasks,
      activities
    });
  })
);

// PUT /api/projects/:id
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const project = await requireProjectAccess(req.params.id, req.user._id);
    const { name, key, description, color, status, dueDate } = req.body;

    if (name !== undefined) {
      if (String(name).trim().length < 2) {
        throw new AppError('Project name must be at least 2 characters', 400);
      }
      project.name = String(name).trim();
    }
    if (key !== undefined) project.key = String(key).trim().toUpperCase();
    if (description !== undefined) project.description = String(description).trim();
    if (color !== undefined) project.color = String(color).trim();
    if (status !== undefined) project.status = status;
    if (dueDate !== undefined) project.dueDate = dueDate || null;

    await project.save();

    await logActivity({
      project: project._id,
      user: req.user._id,
      action: 'updated_project',
      details: `${req.user.name} updated project details for "${project.name}"`
    });

    const populated = await Project.findById(project._id)
      .populate('owner', 'name email jobTitle avatarColor')
      .populate('members', 'name email jobTitle avatarColor');

    const [enriched] = await attachProjectMetrics([populated]);

    res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      project: enriched
    });
  })
);

// DELETE /api/projects/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const project = await requireProjectAccess(req.params.id, req.user._id);

    if (!isProjectOwner(project, req.user._id)) {
      throw new AppError('Only the project owner can delete this project', 403);
    }

    const tasks = await Task.find({ project: project._id }).select('_id');
    const taskIds = tasks.map((t) => t._id);

    await Comment.deleteMany({ task: { $in: taskIds } });
    await Task.deleteMany({ project: project._id });
    await Activity.deleteMany({ project: project._id });
    await Project.deleteOne({ _id: project._id });

    res.status(200).json({
      success: true,
      message: 'Project and all associated tasks deleted successfully'
    });
  })
);

// POST /api/projects/:id/members
router.post(
  '/:id/members',
  asyncHandler(async (req, res) => {
    const project = await requireProjectAccess(req.params.id, req.user._id);
    const { email, userId } = req.body;

    let userToAdd = null;
    if (userId) {
      userToAdd = await User.findById(userId);
    } else if (email) {
      userToAdd = await User.findOne({ email: String(email).trim().toLowerCase() });
    } else {
      throw new AppError('Provide a member email or userId', 400);
    }

    if (!userToAdd) {
      throw new AppError('No registered user found with that email', 404);
    }

    const alreadyMember = project.members.some((m) => String(m) === String(userToAdd._id));
    if (alreadyMember) {
      throw new AppError(`${userToAdd.name} is already a member of this project`, 409);
    }

    project.members.push(userToAdd._id);
    await project.save();

    await logActivity({
      project: project._id,
      user: req.user._id,
      action: 'added_member',
      details: `${req.user.name} added ${userToAdd.name} to the project`
    });

    const populated = await Project.findById(project._id)
      .populate('owner', 'name email jobTitle avatarColor')
      .populate('members', 'name email jobTitle avatarColor');

    const [enriched] = await attachProjectMetrics([populated]);

    res.status(200).json({
      success: true,
      message: `${userToAdd.name} added to project`,
      project: enriched
    });
  })
);

// DELETE /api/projects/:id/members/:memberId
router.delete(
  '/:id/members/:memberId',
  asyncHandler(async (req, res) => {
    const project = await requireProjectAccess(req.params.id, req.user._id);

    if (!isProjectOwner(project, req.user._id) && String(req.user._id) !== req.params.memberId) {
      throw new AppError('Only the project owner can remove other members', 403);
    }

    if (String(project.owner) === String(req.params.memberId)) {
      throw new AppError('The project owner cannot be removed from the project', 400);
    }

    const removedUser = await User.findById(req.params.memberId).select('name');
    project.members = project.members.filter((m) => String(m) !== String(req.params.memberId));
    await project.save();

    // Unassign tasks owned by removed member in this project
    await Task.updateMany(
      { project: project._id, assignee: req.params.memberId },
      { $set: { assignee: null } }
    );

    if (removedUser) {
      await logActivity({
        project: project._id,
        user: req.user._id,
        action: 'removed_member',
        details: `${req.user.name} removed ${removedUser.name} from the project`
      });
    }

    const populated = await Project.findById(project._id)
      .populate('owner', 'name email jobTitle avatarColor')
      .populate('members', 'name email jobTitle avatarColor');

    const [enriched] = await attachProjectMetrics([populated]);

    res.status(200).json({
      success: true,
      message: 'Member removed from project',
      project: enriched
    });
  })
);

module.exports = router;
