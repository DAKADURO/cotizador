import { Router, Request, Response } from 'express';

const router = Router();

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'AIRpipe B2B Quotation System API',
    version: '1.0.0',
    description: 'Enterprise B2B quotation system for AIRpipe distributors. Manages products, customers, quotes, purchase orders, projects, and more.',
    contact: {
      name: 'AIRpipe México',
      url: 'https://www.airpipe.com.mx',
      email: 'contacto@airpipe.com.mx',
    },
  },
  servers: [
    {
      url: '/api',
      description: 'API Server',
    },
  ],
  tags: [
    { name: 'Auth', description: 'Authentication & session management' },
    { name: 'Distributors', description: 'Distributor (user) management' },
    { name: 'Customers', description: 'Customer CRUD operations' },
    { name: 'Products', description: 'Product catalog management' },
    { name: 'Categories', description: 'Product category management' },
    { name: 'Quotes', description: 'Quote creation and management' },
    { name: 'Orders', description: 'Purchase order management' },
    { name: 'Projects', description: 'Project/lead registration' },
    { name: 'Calendar', description: 'Calendar event management' },
    { name: 'Chat', description: 'AI assistant chat' },
    { name: 'RAG', description: 'Retrieval-Augmented Generation' },
    { name: 'Campaigns', description: 'Email campaign management' },
    { name: 'Admin', description: 'Admin-only operations' },
    { name: 'Health', description: 'Health check endpoints' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Detailed health check',
        responses: { 200: { description: 'Health status with uptime, memory, and version info' } },
      },
    },
    '/health/live': {
      get: {
        tags: ['Health'],
        summary: 'Liveness probe',
        responses: { 200: { description: 'Server is alive' } },
      },
    },
    '/health/ready': {
      get: {
        tags: ['Health'],
        summary: 'Readiness probe (includes DB check)',
        responses: {
          200: { description: 'Server is ready to handle requests' },
          503: { description: 'Server is not ready' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'User login',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  rememberMe: { type: 'boolean' },
                },
                required: ['email', 'password'],
              },
            },
          },
        },
        responses: {
          200: { description: 'Login successful or 2FA required' },
          401: { description: 'Invalid credentials' },
          429: { description: 'Too many attempts' },
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register new distributor',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  companyName: { type: 'string' },
                  contactName: { type: 'string' },
                  phone: { type: 'string' },
                },
                required: ['email', 'password', 'companyName'],
              },
            },
          },
        },
        responses: {
          201: { description: 'Registration successful, pending approval' },
          400: { description: 'Validation error' },
          409: { description: 'Email already registered' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout current session',
        security: [{ cookieAuth: [] }],
        responses: { 200: { description: 'Logged out successfully' } },
      },
    },
    '/auth/session': {
      get: {
        tags: ['Auth'],
        summary: 'Get current session info',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'Session details with user info' },
          401: { description: 'Not authenticated' },
        },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request password reset',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { email: { type: 'string', format: 'email' } },
                required: ['email'],
              },
            },
          },
        },
        responses: { 200: { description: 'Reset email sent (always returns success for security)' } },
      },
    },
    '/quotes': {
      get: {
        tags: ['Quotes'],
        summary: 'List quotes for current distributor',
        security: [{ cookieAuth: [] }],
        responses: { 200: { description: 'Array of quotes' } },
      },
      post: {
        tags: ['Quotes'],
        summary: 'Create new quote',
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  customerId: { type: 'string', format: 'uuid' },
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        productId: { type: 'string' },
                        quantity: { type: 'integer', minimum: 1 },
                        marginPercent: { type: 'number' },
                      },
                    },
                    minItems: 1,
                    maxItems: 100,
                  },
                  notes: { type: 'string', maxLength: 2000 },
                  includeIva: { type: 'boolean' },
                },
                required: ['customerId', 'items'],
              },
            },
          },
        },
        responses: {
          201: { description: 'Quote created successfully' },
          400: { description: 'Validation error' },
        },
      },
    },
    '/products': {
      get: {
        tags: ['Products'],
        summary: 'List all active products',
        security: [{ cookieAuth: [] }],
        responses: { 200: { description: 'Array of products' } },
      },
    },
    '/customers': {
      get: {
        tags: ['Customers'],
        summary: 'List customers for current distributor',
        security: [{ cookieAuth: [] }],
        responses: { 200: { description: 'Array of customers' } },
      },
      post: {
        tags: ['Customers'],
        summary: 'Create new customer',
        security: [{ cookieAuth: [] }],
        responses: { 201: { description: 'Customer created' } },
      },
    },
    '/projects': {
      get: {
        tags: ['Projects'],
        summary: 'List projects for current distributor',
        security: [{ cookieAuth: [] }],
        responses: { 200: { description: 'Array of projects' } },
      },
      post: {
        tags: ['Projects'],
        summary: 'Register new project/lead',
        security: [{ cookieAuth: [] }],
        responses: { 201: { description: 'Project registered with 90-day protection' } },
      },
    },
    '/admin/metrics': {
      get: {
        tags: ['Admin'],
        summary: 'Get system metrics and monitoring data',
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: 'period',
            in: 'query',
            schema: { type: 'integer', default: 60 },
            description: 'Period in minutes (max 1440)',
          },
        ],
        responses: {
          200: { description: 'System metrics including request stats, errors, and system health' },
          403: { description: 'Requires superadmin role' },
        },
      },
    },
    '/admin/backups': {
      post: {
        tags: ['Admin'],
        summary: 'Create system backup',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'Backup created (encrypted if ENCRYPTION_KEY is set)' },
          403: { description: 'Requires superadmin role' },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'session',
        description: 'Session cookie set after login',
      },
    },
  },
};

router.get('/openapi.json', (_req: Request, res: Response) => {
  res.json(openApiSpec);
});

router.get('/docs', (_req: Request, res: Response) => {
  res.send(`<!DOCTYPE html>
<html>
<head>
  <title>AIRpipe API Documentation</title>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({
      url: '/api/openapi.json',
      dom_id: '#swagger-ui',
      deepLinking: true,
      presets: [SwaggerUIBundle.presets.apis],
    });
  </script>
</body>
</html>`);
});

export default router;
