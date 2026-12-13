const express = require('express');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const { protect } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { isProjectOwner, requireProjectAccess } = require('../utils/projectAccess');

const router = express.Router();

router.use(protect);

// GET /api/comments/task/:taskId
router.get(
  '/task/:taskId',
  asyncHandler(async (req, res) => {
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      throw new AppError('Task not found', 404);
    }
    await requireProjectAccess(task.project, req.user._id);

    const comments = await Comment.find({ task: task._id })
      .populate('author', 'name email jobTitle avatarColor')
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      comments
    });
  })
);

// POST /api/comments/task/:taskId
router.post(
  '/task/:taskId',
  asyncHandler(async (req, res) => {
    const { content } = req.body;
    if (!content || !String(content).trim()) {
      throw new AppError('Comment text cannot be empty', 400);
    }

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      throw new AppError('Task not found', 404);
    }

    const project = await requireProjectAccess(task.project, req.user._id);

    const comment = await Comment.create({
      task: task._id,
      author: req.user._id,
      content: String(content).trim()
    });

    await logActivity({
      project: project._id,
      task: task._id,
      user: req.user._id,
      action: 'added_comment',
      details: `${req.user.name} commented on "${task.title}"`
    });

    const populated = await Comment.findById(comment._id).populate(
      'author',
      'name email jobTitle avatarColor'
    );

    res.status(201).json({
      success: true,
      message: 'Comment added',
      comment: populated
    });
  })
);

// PUT /api/comments/:id
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const { content } = req.body;
    if (!content || !String(content).trim()) {
      throw new AppError('Comment text cannot be empty', 400);
    }

    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      throw new AppError('Comment not found', 404);
    }

    if (String(comment.author) !== String(req.user._id)) {
      throw new AppError('You can only edit your own comments', 403);
    }

    comment.content = String(content).trim();
    comment.isEdited = true;
    await comment.save();

    const populated = await Comment.findById(comment._id).populate(
      'author',
      'name email jobTitle avatarColor'
    );

    res.status(200).json({
      success: true,
      message: 'Comment updated',
      comment: populated
    });
  })
);

// DELETE /api/comments/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      throw new AppError('Comment not found', 404);
    }

    const task = await Task.findById(comment.task);
    if (!task) {
      await Comment.deleteOne({ _id: comment._id });
      return res.status(200).json({ success: true, message: 'Comment deleted' });
    }

    const project = await requireProjectAccess(task.project, req.user._id);
    const isAuthor = String(comment.author) === String(req.user._id);
    if (!isAuthor && !isProjectOwner(project, req.user._id)) {
      throw new AppError('You do not have permission to delete this comment', 403);
    }

    await Comment.deleteOne({ _id: comment._id });

    res.status(200).json({
      success: true,
      message: 'Comment deleted'
    });
  })
);

module.exports = router;
