/**
 * Health Check Routes
 *
 * Provides endpoints for monitoring server health:
 * - /health      : Lightweight liveness probe (for load balancers)
 * - /health/ready: Detailed readiness probe (checks dependencies)
 */

import express from 'express';
import supabase from '../config/supabase.js';
import os from 'os';

const router = express.Router();

/**
 * GET /health
 * Lightweight liveness probe for load balancers
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /health/ready
 * Detailed readiness probe with dependency checks
 */
router.get('/ready', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    checks: {},
  };

  let httpStatus = 200;

  // Check Supabase connection
  try {
    const start = Date.now();
    const { error } = await supabase.from('users').select('id', { head: true, count: 'exact' }).limit(1);
    const latency = Date.now() - start;

    if (!error) {
      health.checks.database = {
        status: 'healthy',
        latency: `${latency}ms`,
      };
    } else {
      health.checks.database = {
        status: 'unhealthy',
        error: error.message,
      };
      health.status = 'degraded';
      httpStatus = 503;
    }
  } catch (err) {
    health.checks.database = {
      status: 'unhealthy',
      error: err.message,
    };
    health.status = 'degraded';
    httpStatus = 503;
  }

  // Memory usage
  const memUsage = process.memoryUsage();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();

  health.checks.memory = {
    heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`,
    heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`,
    rss: `${Math.round(memUsage.rss / 1024 / 1024)}MB`,
    systemFree: `${Math.round(freeMem / 1024 / 1024)}MB`,
    systemTotal: `${Math.round(totalMem / 1024 / 1024)}MB`,
  };

  // System info
  health.system = {
    platform: process.platform,
    nodeVersion: process.version,
    cpuCores: os.cpus().length,
    loadAvg: os.loadavg().map((l) => l.toFixed(2)),
  };

  // Environment info
  health.environment = {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: process.env.PORT || 4000,
  };

  res.status(httpStatus).json(health);
});

export default router;
