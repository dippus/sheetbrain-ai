import { NextResponse } from 'next/server';
import { listPersistedWorkbooks } from '@/lib/aws/s3';
import { getLatencyPercentiles, getPipelineTotals } from '@/lib/aws/cloudwatch';

export const dynamic = 'force-dynamic';

/**
 * Public observability endpoint for the deterministic local pipeline.
 * Bedrock model calls are disabled in the application.
 */
export async function GET() {
  const percentiles = getLatencyPercentiles();
  const totals = getPipelineTotals();
  const persistedList = listPersistedWorkbooks();

  const hasAwsCredentials = Boolean(
    process.env.AWS_ACCESS_KEY_ID || process.env.AWS_PROFILE || process.env.AWS_CONTAINER_CREDENTIALS_RELATIVE_URI
  );
  const durableCount = persistedList.filter(entry => !entry.isFallback).length;

  return NextResponse.json({
    status: 'OPERATIONAL',
    timestamp: new Date().toISOString(),
    aws: {
      assignedRegion: process.env.AWS_REGION || 'ap-southeast-2',
      observability: {
        engine: 'Amazon CloudWatch Embedded Metric Format (EMF)',
        namespace: 'SheetBrainAI/Metrics',
        dimensions: ['Operation', 'Region', 'Status'],
        metricsTracked: ['LatencyMs', 'InvocationCount', 'FallbackCount', 'ErrorCount'],
        delivery: hasAwsCredentials ? 'cloudwatch-api' : 'emf-stdout-only',
      },
      persistence: {
        layer: hasAwsCredentials ? 'Amazon S3 Object Storage' : 'In-memory (this browser session only)',
        durable: durableCount > 0,
        bucketNameRedacted: true,
        encryption: 'S3 default at-rest encryption (SSE-S3); SSE-KMS not configured',
        persistedObjectsCount: persistedList.length,
      },
    },
    ai: {
      provider: 'deterministic-local',
      cloudModelCallsEnabled: false,
    },
    pipeline: {
      totalInvocations: totals.invocations,
      fallbackInvocations: totals.fallbacks,
      errorInvocations: totals.errors,
    },
    performanceMetrics: {
      ...percentiles,
      memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      uptimeSeconds: Math.round(process.uptime()),
    },
  });
}
