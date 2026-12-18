import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { pickAllowed, escapeRegex } from '../middleware/validate.js';
import { computeServiceReadiness } from '../utils/readiness.js';

const SERVICE_FIELDS = ['name', 'ownerTeam', 'environment', 'criticality', 'repoUrl', 'description'];

export const listServices = asyncHandler(async (req, res) => {
  const { environment, search } = req.query;
  const filter = {};
  if (environment) filter.environment = environment;
  if (search) {
    const safeSearch = escapeRegex(search);
    filter.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { ownerTeam: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const [services, incidents] = await Promise.all([
    Service.find(filter).sort({ createdAt: -1 }).lean(),
    Incident.find({ status: { $ne: 'Resolved' } }).select('service severity status').lean(),
  ]);

  const byService = new Map();
  for (const inc of incidents) {
    const key = String(inc.service);
    if (!byService.has(key)) byService.set(key, []);
    byService.get(key).push(inc);
  }

  const enriched = services.map((svc) => ({
    ...svc,
    ...computeServiceReadiness(byService.get(String(svc._id)) || []),
  }));

  res.json({ services: enriched });
});

export const createService = asyncHandler(async (req, res) => {
  const payload = pickAllowed(req.body, SERVICE_FIELDS);
  const service = await Service.create(payload);
  res.status(201).json({
    service: {
      ...service.toObject(),
      ...computeServiceReadiness([]),
    },
  });
});

export const updateService = asyncHandler(async (req, res) => {
  const updates = pickAllowed(req.body, SERVICE_FIELDS);
  const service = await Service.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).lean();

  if (!service) {
    throw new AppError('Service not found', 404);
  }

  const openIncidents = await Incident.find({
    service: service._id,
    status: { $ne: 'Resolved' },
  })
    .select('severity status')
    .lean();

  res.json({
    service: {
      ...service,
      ...computeServiceReadiness(openIncidents),
    },
  });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found', 404);
  }

  const activeCount = await Incident.countDocuments({
    service: service._id,
    status: { $ne: 'Resolved' },
  });

  if (activeCount > 0 && req.query.force !== 'true') {
    throw new AppError(
      `Cannot delete service "${service.name}" while ${activeCount} active incident(s) exist. Resolve them first or pass ?force=true.`,
      409
    );
  }

  await Promise.all([
    Incident.deleteMany({ service: service._id }),
    service.deleteOne(),
  ]);

  res.json({ message: 'Service and associated incidents deleted' });
});
