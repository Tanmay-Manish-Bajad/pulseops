import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { pickAllowed, escapeRegex, assertValidObjectId } from '../middleware/validate.js';
import { validateStatusTransition } from '../utils/readiness.js';

export const listIncidents = asyncHandler(async (req, res) => {
  const { status, severity, serviceId, search } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (serviceId) {
    assertValidObjectId(serviceId, 'serviceId');
    filter.service = serviceId;
  }
  if (search) {
    const safeSearch = escapeRegex(search);
    filter.$or = [
      { title: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } },
      { reportedBy: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const incidents = await Incident.find(filter)
    .populate('service', 'name environment ownerTeam criticality')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ incidents });
});

export const createIncident = asyncHandler(async (req, res) => {
  const payload = pickAllowed(req.body, [
    'service',
    'title',
    'description',
    'severity',
    'reportedBy',
  ]);

  const targetService = await Service.findById(payload.service).lean();
  if (!targetService) {
    throw new AppError('Referenced service does not exist', 404);
  }

  const incident = await Incident.create({
    ...payload,
    status: 'Open',
    timeline: [
      {
        status: 'Open',
        note: `Incident reported (${payload.severity || 'unset'}) on ${targetService.name}`,
      },
    ],
  });

  await incident.populate('service', 'name environment ownerTeam criticality');
  res.status(201).json({ incident });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  const updates = pickAllowed(req.body, [
    'title',
    'description',
    'severity',
    'status',
    'resolutionNote',
  ]);

  const nextStatus = updates.status || incident.status;
  const effectiveNote =
    updates.resolutionNote !== undefined ? updates.resolutionNote : incident.resolutionNote;

  const transition = validateStatusTransition(incident.status, nextStatus, effectiveNote);
  if (!transition.valid) {
    throw new AppError(transition.message, 400);
  }

  const statusChanged = Boolean(updates.status && updates.status !== incident.status);
  Object.assign(incident, updates);

  if (statusChanged) {
    incident.resolvedAt = nextStatus === 'Resolved' ? new Date() : null;
    incident.timeline.push({
      status: nextStatus,
      note:
        nextStatus === 'Resolved'
          ? `Resolved: ${effectiveNote.trim()}`
          : req.body.timelineNote?.trim() || `Status changed to ${nextStatus}`,
    });
  }

  await incident.save();
  await incident.populate('service', 'name environment ownerTeam criticality');
  res.json({ incident });
});

export const addIncidentNote = asyncHandler(async (req, res) => {
  const note = String(req.body.note || '').trim();
  if (!note) {
    throw new AppError('Timeline note cannot be empty', 400);
  }

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  incident.timeline.push({
    status: incident.status,
    note,
  });
  await incident.save();
  await incident.populate('service', 'name environment ownerTeam criticality');
  res.status(201).json({ incident });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }
  res.json({ message: 'Incident deleted' });
});
