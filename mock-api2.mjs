import http from 'node:http';

const now = '2026-12-14T07:00:00.000Z';
const meta = (n) => ({ page: 1, limit: 50, total: n, totalPages: 1, hasNextPage: false, hasPrevPage: false });
const id = (s) => s.padEnd(24, '0').slice(0, 24);
const longEmail = 'alihak31328+avyraqa1@gmail.com';

const users = [1, 2, 3].map((i) => ({
  id: id('6b11971a7cb9d40c1f4294f' + i),
  email: i === 1 ? longEmail : `person${i}@avyra.test`,
  firstName: 'أيمن',
  lastName: 'منصور',
  role: i === 1 ? 'super_admin' : 'user',
  plan: 'studio',
  emailVerified: true,
  onboardingCompleted: true,
  suspended: false,
  createdAt: now,
  lastSeenAt: now,
  subscription: { status: 'active', currentPeriodEnd: now },
  credits: { balance: 200, held: 12 },
}));

const credits = users.map((u, i) => ({
  userId: u.id, userEmail: u.email, plan: u.plan, balance: 200 - i * 40, held: i * 12,
  period: '2026-12', resetAt: '2027-01-01T00:00:00.000Z', updatedAt: now,
  lastMovement: { kind: 'ads.render', amount: -1, createdAt: now },
}));

const quotas = users.map((u) => ({
  userId: u.id, userEmail: u.email, plan: u.plan, month: '2026-12', feature: 'advertisement.render',
  used: 42, limit: 50, remaining: 8, exhausted: false, resetAt: '2027-01-01T00:00:00.000Z', updatedAt: now,
}));

const renders = [1, 2].map((i) => ({
  id: id('6b1b38cf6f6800ad11de1c6' + i), userId: users[0].id, userEmail: users[0].email, plan: 'studio',
  status: i === 1 ? 'rendering' : 'failed', attempt: 1, maxAttempts: 3,
  progress: { percent: 40 },
  error: i === 2 ? { code: 'SCENES_PREPARATION_UNDRAWABLE', message: 'no drawable scenes' } : null,
  quotaReserved: true, createdAt: now, completedAt: null, failedAt: null,
}));

const projects = [1, 2].map((i) => ({
  id: id('6b04bed8eeddc0acf7d7671' + i),
  title: 'نجازاكي ٢ - إعلان طويل',
  owner: { id: users[0].id, email: users[0].email },
  platform: 'youtube', status: 'active', isDeleted: false, createdAt: now, updatedAt: now,
  counts: { assets: 12, renders: 3 },
}));

const audit = [1, 2, 3].map((i) => ({
  id: id('6b1f261e9efd06a0a9cf70e' + i), action: 'admin.credit_grant',
  actor: { id: users[0].id, email: users[0].email, role: 'super_admin' },
  targetId: users[1].id, projectId: null, reason: 'رصيد تعويضي عن محاولة فاشلة', outcome: 'success',
  requestId: 'req_9f2b1c', ip: '197.45.12.9', createdAt: now,
}));

const preparations = projects.map((p) => ({
  id: p.id, projectId: p.id, title: p.title, status: 'ready', lastError: '', updatedAt: now,
  resources: [{ kind: 'script', status: 'ready', attempts: 1, errorCode: '', errorMessage: '', updatedAt: now }],
}));

const aiOperations = [1, 2].map((i) => ({
  id: id('6b1f261e9efd06a0a9cf70f' + i), source: 'generation', operation: 'script.generate',
  status: 'succeeded', provider: 'openai', model: 'gpt-5.1', userId: users[0].id, projectId: projects[0].id,
  createdAt: now, startedAt: now, finishedAt: now, latencyMs: 4210, estimatedCredits: 2, settledCredits: 2,
}));

const subscriptions = users.map((u) => ({
  id: id('6b1f261e9efd06a0a9cf70d1'), userId: u.id, userEmail: u.email, plan: 'studio', status: 'active',
  currentPeriodStart: now, currentPeriodEnd: now, cancelAtPeriodEnd: false,
  stripeCustomerId: 'cus_Q1w2e3r4t5', stripeSubscriptionId: 'sub_9a8b7c6d5e', stripePriceId: 'price_1QwErTy',
  managedByStripe: true,
}));

const me = {
  id: users[0].id, email: users[0].email, firstName: 'أيمن', lastName: 'منصور', role: 'super_admin',
  plan: 'studio', emailVerified: true, onboardingCompleted: true, onboardingStep: 5,
  permissions: ['overview.read','overview.financial.read','users.read','users.security.read','users.suspend','users.restore','users.sessions.revoke','users.role.write','users.plan.write','users.delete','projects.read','projects.moderate','credits.read','credits.grant','credits.refund','credits.reconcile','quotas.read','quotas.write','renders.read','renders.write','subscriptions.read','subscriptions.write','ai.operations.read','ai.operations.cancel','ai.providers.read','ai.providers.test','health.read','audit.read','audit.financial.read','settings.read','permissions.read'],
  suspendedAt: null, createdAt: now, updatedAt: now,
};

const routes = {
  '/api/v1/admin/me': me,
  '/api/v1/admin/users': users,
  '/api/v1/admin/credits/accounts': credits,
  '/api/v1/admin/credits/transactions': [],
  '/api/v1/admin/credits/anomalies': { anomalies: [] },
  '/api/v1/admin/quotas': quotas,
  '/api/v1/admin/renders': renders,
  '/api/v1/admin/renders/stats': { queued: 1, rendering: 2, completed: 40, failed: 3, last24h: 46 },
  '/api/v1/admin/projects': projects,
  '/api/v1/admin/preparations': preparations,
  '/api/v1/admin/ai-operations': aiOperations,
  '/api/v1/admin/system-health': { status: 'ok', checkedAt: now, instance: { startedAt: now, uptimeSeconds: 86000 }, dependencies: { database: { state: 'connected' }, redis: { state: 'connected' } }, queues: { asyncEnabled: true, pending: 0, active: 0 }, performance: { endpoints: [{ route: '/api/v1/advertisements', p95Ms: 420, calls: 120 }] }, alerts: [] },
  '/api/v1/admin/audit-logs': audit,
  '/api/v1/admin/subscriptions': subscriptions,
  '/api/v1/admin/settings': { settings: { 'credits.adminGrantMax': 500, 'renders.maxDurationSeconds': 3600 }, config: { environment: 'production', aiConfigured: true, stripeConfigured: true, cloudinaryConfigured: true, sentryConfigured: false }, updatedAt: now },
  '/api/v1/admin/permissions': { permissions: [] },
  '/api/v1/admin/staff': users,
};


const state = { grants: [], stepUps: [], refused: [], epoch: 1, staleMint: false };

http.createServer((req, res) => {
  const path = (req.url || '').split('?')[0].replace(/\/$/, '');
  res.setHeader('content-type', 'application/json');
  const read = (cb) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => cb(b)); };

  if (req.method === 'GET' && path === '/__stale') {
    state.staleMint = true;
    res.end(JSON.stringify(state));
    return;
  }
  if (req.method === 'GET' && path === '/__fresh') {
    state.staleMint = false;
    res.end(JSON.stringify(state));
    return;
  }
  if (req.method === 'GET' && path === '/__expire') {
    state.epoch += 1;
    res.end(JSON.stringify({ epoch: state.epoch }));
    return;
  }
  if (req.method === 'GET' && path === '/__state') {
    res.end(JSON.stringify(state));
    return;
  }
  if (req.method === 'POST' && path === '/api/v1/admin/auth/step-up') {
    read((b) => {
      const { password } = JSON.parse(b || '{}');
      state.stepUps.push({ password });
      if (password === 'right-pass') {
        res.end(JSON.stringify({ success: true, data: { stepUp: true, token: 'st-' + (state.epoch - (state.staleMint ? 1 : 0)), expiresAt: new Date(Date.now() + 300000).toISOString() } }));
      } else {
        res.statusCode = 401;
        res.end(JSON.stringify({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'bad password' } }));
      }
    });
    return;
  }
  if (req.method === 'POST' && path === '/api/v1/admin/credits/grant') {
    read((b) => {
      const body = JSON.parse(b || '{}');
      const token = req.headers['x-admin-step-up'];
      const key = req.headers['idempotency-key'];
      if (token !== 'st-' + state.epoch) {
        state.refused.push({ body, token: token || null });
        res.statusCode = 403;
        res.end(JSON.stringify({ success: false, error: { code: 'STEP_UP_REQUIRED', message: 'A fresh step-up token is required for this action' } }));
        return;
      }
      state.grants.push({ body, token, key });
      res.end(JSON.stringify({ success: true, data: { userId: body.userId, amount: body.amount, balance: 200 + body.amount, held: 12, transactionId: 'tx-1', auditId: 'au-1', priceVersion: 'v1', recorded: true } }));
    });
    return;
  }
  if (!(path in routes)) {
    res.statusCode = 404;
    res.end(JSON.stringify({ success: false, error: { code: 'NOT_FOUND', message: 'no fixture for ' + path } }));
    return;
  }
  const payload = routes[path];
  const body = { success: true, data: payload };
  if (Array.isArray(payload)) body.meta = meta(payload.length);
  res.statusCode = 200;
  res.end(JSON.stringify(body));
}).listen(5001, () => console.log('stateful mock on 5001'));
