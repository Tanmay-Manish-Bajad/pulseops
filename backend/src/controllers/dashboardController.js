import { Service } from '../models/Service.js';
import { Incident, SEVERITIES } from '../models/Incident.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { computeServiceReadiness } from '../utils/readiness.js';

export const getDashboardSummary = asyncHandler(async (_req, res) => {
  const [services, incidents] = await Promise.all([
    Service.find().select('_id environment').lean(),
    Incident.find().select('service severity status').lean(),
  ]);

  const activeByService = new Map();
  let openIncidents = 0;
  let openCritical = 0;
  let resolvedIncidents = 0;
  const severityCounts = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));

  for (const inc of incidents) {
    if (inc.status === 'Resolved') {
      resolvedIncidents += 1;
      continue;
    }
    openIncidents += 1;
    if (['P1', 'P2'].includes(inc.severity)) {
      openCritical += 1;
    }
    if (severityCounts[inc.severity] !== undefined) {
      severityCounts[inc.severity] += 1;
    }
    const key = String(inc.service);
    if (!activeByService.has(key)) activeByService.set(key, []);
    activeByService.get(key).push(inc);
  }

  let readyServices = 0;
  let cautionServices = 0;
  let blockedServices = 0;

  for (const svc of services) {
    const { readiness } = computeServiceReadiness(activeByService.get(String(svc._id)) || []);
    if (readiness === 'BLOCKED') blockedServices += 1;
    else if (readiness === 'CAUTION') cautionServices += 1;
    else readyServices += 1;
  }

  res.json({
    summary: {
      totalServices: services.length,
      readyServices,
      cautionServices,
      blockedServices,
      totalIncidents: incidents.length,
      openIncidents,
      openCritical,
      resolvedIncidents,
      severityCounts,
    },
  });
});
