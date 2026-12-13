const Project = require('../models/Project');
const { AppError } = require('../middleware/errorHandler');

function isProjectMember(project, userId) {
  const uid = String(userId);
  if (String(project.owner?._id || project.owner) === uid) {
    return true;
  }
  return (project.members || []).some((m) => String(m?._id || m) === uid);
}

function isProjectOwner(project, userId) {
  return String(project.owner?._id || project.owner) === String(userId);
}

async function requireProjectAccess(projectId, userId, populate = false) {
  let query = Project.findById(projectId);
  if (populate) {
    query = query
      .populate('owner', 'name email jobTitle avatarColor')
      .populate('members', 'name email jobTitle avatarColor');
  }
  const project = await query;
  if (!project) {
    throw new AppError('Project not found', 404);
  }
  if (!isProjectMember(project, userId)) {
    throw new AppError('You do not have access to this project', 403);
  }
  return project;
}

module.exports = {
  isProjectMember,
  isProjectOwner,
  requireProjectAccess
};
