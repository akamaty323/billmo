import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';
import { Env, Variables } from './types';
import { errorHandler, notFoundHandler } from './middleware/error';
import { apiKeyAuth, verifyLineSignature, authenticateLineUser } from './middleware/auth';

// Handlers
import { handleLineWebhook } from './handlers/line';
import {
  createInvoice,
  listInvoices,
  getInvoice,
  updateInvoice,
  deleteInvoice,
} from './handlers/invoices';
import {
  createClient,
  listClients,
  getClient,
  updateClient,
  deleteClient,
  getClientStats,
} from './handlers/clients';

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

// Middleware
app.use('*', logger());
app.use('*', prettyJSON());
app.use(
  '*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Line-User-Id'],
  })
);

// Health check
app.get('/', (c) => {
  return c.json({
    name: 'Billmo API',
    version: '1.0.0',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// LINE Bot Webhook
app.post('/webhook/line', verifyLineSignature, handleLineWebhook);

// Invoice API Routes (protected with API key or LINE user auth)
const invoiceRoutes = new Hono<{ Bindings: Env; Variables: Variables }>();

// You can use either apiKeyAuth or authenticateLineUser depending on your needs
// For now, using apiKeyAuth for standard API access
invoiceRoutes.use('*', apiKeyAuth);

invoiceRoutes.post('/', createInvoice);
invoiceRoutes.get('/', listInvoices);
invoiceRoutes.get('/:id', getInvoice);
invoiceRoutes.put('/:id', updateInvoice);
invoiceRoutes.delete('/:id', deleteInvoice);

app.route('/api/invoices', invoiceRoutes);

// Client API Routes (protected with API key or LINE user auth)
const clientRoutes = new Hono<{ Bindings: Env; Variables: Variables }>();

clientRoutes.use('*', apiKeyAuth);

clientRoutes.post('/', createClient);
clientRoutes.get('/', listClients);
clientRoutes.get('/:id', getClient);
clientRoutes.put('/:id', updateClient);
clientRoutes.delete('/:id', deleteClient);
clientRoutes.get('/:id/stats', getClientStats);

app.route('/api/clients', clientRoutes);

// Error handling
app.onError(errorHandler);
app.notFound(notFoundHandler);

export default app;
