export const ALLOWED_TRANSITIONS = {
  Open: ['Investigating', 'Mitigated', 'Resolved'],
  Investigating: ['Mitigated', 'Resolved', 'Open'],
  Mitigated: ['Resolved', 'Investigating'],
  Resolved: ['Investigating'], // Allow reopening if issue recurs
};

/**
 * Validate whether an incident can move from currentStatus to nextStatus.
 * Resolving an incident requires a concrete resolutionNote for auditability.
 */
export function validateStatusTransition(currentStatus, nextStatus, resolutionNote = '') {
  if (!nextStatus || currentStatus === nextStatus) {
    return { valid: true };
  }

  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      valid: false,
      message: `Cannot transition incident directly from ${currentStatus} to ${nextStatus}`,
    };
  }

  if (nextStatus === 'Resolved' && !String(resolutionNote).trim()) {
    return {
      valid: false,
      message: 'A resolution note is required before marking an incident as Resolved',
    };
  }

  return { valid: true };
}

/**
 * Compute release readiness for a service given its associated incidents.
 * - BLOCKED: any Open or Investigating P1/P2 incident
 * - CAUTION: any active P3/P4 incident or any Mitigated incident awaiting final verification
 * - READY: no active/unverified incidents
 */
export function computeServiceReadiness(incidents = []) {
  const active = incidents.filter((inc) => inc.status !== 'Resolved');

  const blocking = active.filter(
    (inc) => ['Open', 'Investigating'].includes(inc.status) && ['P1', 'P2'].includes(inc.severity)
  );

  if (blocking.length > 0) {
    return {
      readiness: 'BLOCKED',
      activeIncidents: active.length,
      blockingCount: blocking.length,
      reason: `${blocking.length} active P1/P2 incident(s) blocking release`,
    };
  }

  if (active.length > 0) {
    return {
      readiness: 'CAUTION',
      activeIncidents: active.length,
      blockingCount: 0,
      reason: `${active.length} non-blocking or mitigated incident(s) open`,
    };
  }

  return {
    readiness: 'READY',
    activeIncidents: 0,
    blockingCount: 0,
    reason: 'No active incidents',
  };
}
