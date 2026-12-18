import mongoose from 'mongoose';

export const ENVIRONMENTS = ['production', 'staging', 'development'];
export const CRITICALITIES = ['tier-1', 'tier-2', 'tier-3'];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [80, 'Service name cannot exceed 80 characters'],
    },
    ownerTeam: {
      type: String,
      required: [true, 'Owner team is required'],
      trim: true,
      maxlength: [60, 'Owner team cannot exceed 60 characters'],
    },
    environment: {
      type: String,
      enum: {
        values: ENVIRONMENTS,
        message: 'Environment must be production, staging, or development',
      },
      default: 'production',
    },
    criticality: {
      type: String,
      enum: {
        values: CRITICALITIES,
        message: 'Criticality must be tier-1, tier-2, or tier-3',
      },
      default: 'tier-1',
    },
    repoUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => !value || /^https?:\/\/.+/.test(value),
        message: 'Repository URL must start with http:// or https://',
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate service names within the same environment
serviceSchema.index({ name: 1, environment: 1 }, { unique: true });

export const Service = mongoose.model('Service', serviceSchema);
