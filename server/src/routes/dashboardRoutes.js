const express = require('express');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

// GET /api/dashboard
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }]
    })
      .populate('owner', 'name email avatarColor')
      .populate('members', 'name email avatarColor')
      .sort({ updatedAt: -1 });

    const projectIds = projects.map((p) => p._id);
    const allTasks = await Task.find({ project: { $in: projectIds } })
      .populate('project', 'name key color')
      .populate('assignee', 'name email avatarColor')
      .sort({ updatedAt: -1 });

    const totalProjects = projects.length;
    const totalTasks = allTasks.length;
    const pendingTasks = allTasks.filter((t) => t.status === 'To Do').length;
    const inProgressTasks = allTasks.filter((t) => t.status === 'In Progress').length;
    const completedTasks = allTasks.filter((t) => t.status === 'Completed').length;
    const assignedToMe = allTasks.filter(
      (t) => t.assignee && String(t.assignee._id) === String(req.user._id)
    ).length;

    const now = new Date();
    const overdueTasks = allTasks.filter(
      (t) => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < now
    ).length;

    const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const priorityBreakdown = {
      High: allTasks.filter((t) => t.priority === 'High').length,
      Medium: allTasks.filter((t) => t.priority === 'Medium').length,
      Low: allTasks.filter((t) => t.priority === 'Low').length
    };

    const recentProjects = projects.slice(0, 5).map((p) => {
      const pTasks = allTasks.filter((t) => String(t.project?._id || t.project) === String(p._id));
      const done = pTasks.filter((t) => t.status === 'Completed').length;
      return {
        ...p.toJSON(),
        stats: {
          totalTasks: pTasks.length,
          completedTasks: done,
          progress: pTasks.length ? Math.round((done / pTasks.length) * 100) : 0
        }
      };
    });

    const recentActivities = await Activity.find({ project: { $in: projectIds } })
      .populate('user', 'name email avatarColor')
      .populate('project', 'name key color')
      .populate('task', 'title status')
      .sort({ createdAt: -1 })
      .limit(10);

    const upcomingTasks = allTasks
      .filter((t) => t.status !== 'Completed')
      .sort((a, b) => {
        if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      })
      .slice(0, 6);

    res.status(200).json({
      success: true,
      stats: {
        totalProjects,
        totalTasks,
        pendingTasks,
        inProgressTasks,
        completedTasks,
        overdueTasks,
        assignedToMe,
        completionRate
      },
      priorityBreakdown,
      recentProjects,
      recentActivities,
      upcomingTasks
    });
  })
);

module.exports = router;
