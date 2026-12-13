const Activity = require('../models/Activity');

async function logActivity({ project, task = null, user, action, details }) {
  try {
    await Activity.create({
      project,
      task,
      user,
      action,
      details
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('[ActivityLog]', err.message);
    }
  }
}

module.exports = { logActivity };
