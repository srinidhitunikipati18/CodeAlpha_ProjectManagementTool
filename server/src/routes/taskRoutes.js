const express = require('express');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { TASK_STATUSES, TASK_PRIORITIES } = require('../models/Task');
const Comment = require('../models/Comment');
const { protect } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { isProjectMember, requireProjectAccess } = require('../utils/projectAccess');

const router = express.Router();

router.use(protect);

async function attachCommentCounts(tasks) {
  if (!tasks.length) return [];
  const taskIds = tasks.map((t) => t._id);
  const counts = await Comment.aggregate([
    { $match: { task: { $in: taskIds } } },
    { $group: { _id: '$task', count: { $sum: 1 } } }
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  return tasks.map((t) => {
    const obj = typeof t.toJSON === 'function' ? t.toJSON() : { ...t };
    return { ...obj, commentCount: map.get(String(t._id)) || 0 };
  });
}

// GET /api/tasks
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { projectId, status, priority, assignee, assignedToMe, search } = req.query;

    const userProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }]
    }).select('_id');

    const accessibleProjectIds = userProjects.map((p) => p._id);
    const query = { project: { $in: accessibleProjectIds } };

    if (projectId && projectId !== 'all') {
      await requireProjectAccess(projectId, req.user._id);
      query.project = projectId;
    }

    if (status && status !== 'All') {
      query.status = status;
    }
    if (priority && priority !== 'All') {
      query.priority = priority;
    }
    if (assignedToMe === 'true') {
      query.assignee = req.user._id;
    } else if (assignee && assignee !== 'all') {
      query.assignee = assignee === 'unassigned' ? null : assignee;
    }

    if (search && String(search).trim()) {
      const term = String(search).trim();
      query.$or = [
        { title: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { tags: { $regex: term, $options: 'i' } }
      ];
    }

    const tasks = await Task.find(query)
      .populate('project', 'name key color')
      .populate('assignee', 'name email jobTitle avatarColor')
      .populate('createdBy', 'name email avatarColor')
      .sort({ position: 1, updatedAt: -1 });

    const enriched = await attachCommentCounts(tasks);

    res.status(200).json({
      success: true,
      tasks: enriched
    });
  })
);

// POST /api/tasks
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { title, description, project: projectId, status, priority, dueDate, assignee, tags } =
      req.body;

    if (!title || String(title).trim().length < 2) {
      throw new AppError('Task title must be at least 2 characters', 400);
    }
    if (!projectId) {
      throw new AppError('Project is required', 400);
    }
    if (status && !TASK_STATUSES.includes(status)) {
      throw new AppError(`Status must be one of: ${TASK_STATUSES.join(', ')}`, 400);
    }
    if (priority && !TASK_PRIORITIES.includes(priority)) {
      throw new AppError(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`, 400);
    }

    const project = await requireProjectAccess(projectId, req.user._id);

    if (assignee && !isProjectMember(project, assignee)) {
      throw new AppError('Assignee must be a member of the project', 400);
    }

    const cleanTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 6)
      : [];

    const task = await Task.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      project: project._id,
      status: status || 'To Do',
      priority: priority || 'Medium',
      dueDate: dueDate || null,
      assignee: assignee || null,
      createdBy: req.user._id,
      tags: cleanTags
    });

    await logActivity({
      project: project._id,
      task: task._id,
      user: req.user._id,
      action: 'created_task',
      details: `${req.user.name} created task "${task.title}"`
    });

    const populated = await Task.findById(task._id)
      .populate('project', 'name key color')
      .populate('assignee', 'name email jobTitle avatarColor')
      .populate('createdBy', 'name email avatarColor');

    const [enriched] = await attachCommentCounts([populated]);

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task: enriched
    });
  })
);

// GET /api/tasks/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const task = await Task.findById(req.params.id)
      .populate({
        path: 'project',
        select: 'name key color owner members status',
        populate: {
          path: 'members',
          select: 'name email jobTitle avatarColor'
        }
      })
      .populate('assignee', 'name email jobTitle avatarColor')
      .populate('createdBy', 'name email jobTitle avatarColor');

    if (!task) {
      throw new AppError('Task not found', 404);
    }

    if (!isProjectMember(task.project, req.user._id)) {
      throw new AppError('You do not have access to this task', 403);
    }

    const comments = await Comment.find({ task: task._id })
      .populate('author', 'name email jobTitle avatarColor')
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      task: { ...task.toJSON(), commentCount: comments.length },
      comments
    });
  })
);

// PUT /api/tasks/:id
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const existingTask = await Task.findById(req.params.id);
    if (!existingTask) {
      throw new AppError('Task not found', 404);
    }

    const project = await requireProjectAccess(existingTask.project, req.user._id);
    const { title, description, status, priority, dueDate, assignee, tags, position } = req.body;

    const prevStatus = existingTask.status;

    if (title !== undefined) {
      if (String(title).trim().length < 2) {
        throw new AppError('Task title must be at least 2 characters', 400);
      }
      existingTask.title = String(title).trim();
    }
    if (description !== undefined) existingTask.description = String(description).trim();
    if (status !== undefined) {
      if (!TASK_STATUSES.includes(status)) {
        throw new AppError(`Status must be one of: ${TASK_STATUSES.join(', ')}`, 400);
      }
      existingTask.status = status;
    }
    if (priority !== undefined) {
      if (!TASK_PRIORITIES.includes(priority)) {
        throw new AppError(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`, 400);
      }
      existingTask.priority = priority;
    }
    if (dueDate !== undefined) existingTask.dueDate = dueDate || null;
    if (assignee !== undefined) {
      if (assignee && !isProjectMember(project, assignee)) {
        throw new AppError('Assignee must be a member of the project', 400);
      }
      existingTask.assignee = assignee || null;
    }
    if (Array.isArray(tags)) {
      existingTask.tags = tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 6);
    }
    if (typeof position === 'number') {
      existingTask.position = position;
    }

    await existingTask.save();

    const activityDetails =
      status && status !== prevStatus
        ? `${req.user.name} moved "${existingTask.title}" from ${prevStatus} to ${status}`
        : `${req.user.name} updated task "${existingTask.title}"`;

    await logActivity({
      project: project._id,
      task: existingTask._id,
      user: req.user._id,
      action: status && status !== prevStatus ? 'updated_status' : 'updated_task',
      details: activityDetails
    });

    const populated = await Task.findById(existingTask._id)
      .populate('project', 'name key color')
      .populate('assignee', 'name email jobTitle avatarColor')
      .populate('createdBy', 'name email avatarColor');

    const [enriched] = await attachCommentCounts([populated]);

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      task: enriched
    });
  })
);

// PATCH /api/tasks/:id/status
router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!TASK_STATUSES.includes(status)) {
      throw new AppError(`Status must be one of: ${TASK_STATUSES.join(', ')}`, 400);
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      throw new AppError('Task not found', 404);
    }

    const project = await requireProjectAccess(task.project, req.user._id);
    const prevStatus = task.status;
    task.status = status;
    await task.save();

    if (prevStatus !== status) {
      await logActivity({
        project: project._id,
        task: task._id,
        user: req.user._id,
        action: 'updated_status',
        details: `${req.user.name} moved "${task.title}" to ${status}`
      });
    }

    const populated = await Task.findById(task._id)
      .populate('project', 'name key color')
      .populate('assignee', 'name email jobTitle avatarColor')
      .populate('createdBy', 'name email avatarColor');

    const [enriched] = await attachCommentCounts([populated]);

    res.status(200).json({
      success: true,
      message: `Task moved to ${status}`,
      task: enriched
    });
  })
);

// DELETE /api/tasks/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const task = await Task.findById(req.params.id);
    if (!task) {
      throw new AppError('Task not found', 404);
    }

    const project = await requireProjectAccess(task.project, req.user._id);
    const taskTitle = task.title;

    await Comment.deleteMany({ task: task._id });
    await Task.deleteOne({ _id: task._id });

    await logActivity({
      project: project._id,
      user: req.user._id,
      action: 'deleted_task',
      details: `${req.user.name} deleted task "${taskTitle}"`
    });

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully'
    });
  })
);

module.exports = router;
