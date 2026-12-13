const mongoose = require('mongoose');

function generateProjectKey(name = '') {
  const words = name
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
  return (words[0] || 'PRJ').slice(0, 3).toUpperCase();
}

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [120, 'Project name cannot exceed 120 characters']
    },
    key: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [8, 'Project key cannot exceed 8 characters']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: ''
    },
    color: {
      type: String,
      default: '#4f46e5'
    },
    status: {
      type: String,
      enum: ['Planning', 'Active', 'On Hold', 'Completed'],
      default: 'Active'
    },
    dueDate: {
      type: Date,
      default: null
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

projectSchema.pre('save', function ensureKeyAndOwner(next) {
  if (!this.key) {
    this.key = generateProjectKey(this.name);
  }
  const ownerId = String(this.owner);
  const memberIds = new Set(this.members.map((m) => String(m)));
  if (!memberIds.has(ownerId)) {
    this.members.unshift(this.owner);
  }
  next();
});

module.exports = mongoose.model('Project', projectSchema);
