import mongoose from 'mongoose';

export const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];
export const INCIDENT_STATUSES = ['Open', 'Investigating', 'Mitigated', 'Resolved'];

const timelineEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      required: true,
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Target service is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [4, 'Incident title must be at least 4 characters'],
      maxlength: [140, 'Incident title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    severity: {
      type: String,
      enum: {
        values: SEVERITIES,
        message: 'Severity must be P1, P2, P3, or P4',
      },
      required: [true, 'Severity is required'],
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Status must be Open, Investigating, Mitigated, or Resolved',
      },
      default: 'Open',
      index: true,
    },
    reportedBy: {
      type: String,
      trim: true,
      default: 'On-Call Engineer',
      maxlength: [60, 'Reporter name cannot exceed 60 characters'],
    },
    resolutionNote: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Resolution note cannot exceed 500 characters'],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const Incident = mongoose.model('Incident', incidentSchema);
