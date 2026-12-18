import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { Service } from './models/Service.js';
import { Incident } from './models/Incident.js';

async function seed() {
  await connectDB(process.env.MONGODB_URI);

  await Promise.all([Service.deleteMany({}), Incident.deleteMany({})]);

  const services = await Service.insertMany([
    {
      name: 'auth-gateway',
      ownerTeam: 'Platform Security',
      environment: 'production',
      criticality: 'tier-1',
      repoUrl: 'https://github.com/example/auth-gateway',
      description: 'OAuth2 token exchange and session verification service.',
    },
    {
      name: 'billing-worker',
      ownerTeam: 'Payments Core',
      environment: 'production',
      criticality: 'tier-1',
      repoUrl: 'https://github.com/example/billing-worker',
      description: 'Asynchronous invoice generation and webhook processor.',
    },
    {
      name: 'graph-indexer',
      ownerTeam: 'Developer Experience',
      environment: 'staging',
      criticality: 'tier-2',
      repoUrl: 'https://github.com/example/graph-indexer',
      description: 'Repository AST parser and cross-repo dependency indexer.',
    },
  ]);

  await Incident.insertMany([
    {
      service: services[0]._id,
      title: 'Token refresh latency spike above 2.5s in ap-south-1',
      description: 'Redis connection pool saturation observed during peak login burst.',
      severity: 'P1',
      status: 'Investigating',
      reportedBy: 'Tanmay Bajad',
      timeline: [
        { status: 'Open', note: 'PagerDuty alert triggered on p99 latency > 2500ms' },
        { status: 'Investigating', note: 'Scaling Redis pool max connections from 20 to 60' },
      ],
    },
    {
      service: services[2]._id,
      title: 'Large monorepo indexing skips symlinked packages',
      description: 'Graph builder logs warning when workspace contains pnpm symlinks.',
      severity: 'P3',
      status: 'Mitigated',
      reportedBy: 'QA Automation',
      timeline: [
        { status: 'Open', note: 'Reproduced on staging fixture repo' },
        { status: 'Mitigated', note: 'Enabled realpath resolution flag on staging' },
      ],
    },
    {
      service: services[1]._id,
      title: 'Webhook retry backoff missing jitter',
      description: 'Concurrent retries hit Stripe rate limits during brief outage.',
      severity: 'P2',
      status: 'Resolved',
      reportedBy: 'SRE On-Call',
      resolutionNote: 'Added exponential backoff with full jitter in PR #142',
      resolvedAt: new Date(),
      timeline: [
        { status: 'Open', note: '429 responses logged in billing-worker' },
        { status: 'Resolved', note: 'Verified jitter fix in production canary' },
      ],
    },
  ]);

  console.log('Seeded 3 services and 3 incidents into PulseOps database.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
