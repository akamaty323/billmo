# Billmo API

Hono-based API backend for Billmo - LINE Bot invoice automation service running on Cloudflare Workers.

## Features

- LINE Bot webhook integration
- Invoice management (create, read, update, delete)
- Client management
- Claude AI integration for conversational invoice creation
- Supabase backend
- TypeScript support
- API key and LINE signature authentication

## Tech Stack

- **Framework**: Hono
- **Runtime**: Cloudflare Workers
- **Database**: Supabase
- **AI**: Claude (Anthropic)
- **Messaging**: LINE Messaging API
- **Language**: TypeScript

## Project Structure

```
api/
├── src/
│   ├── handlers/
│   │   ├── line.ts          # LINE webhook event handlers
│   │   ├── invoices.ts      # Invoice CRUD operations
│   │   └── clients.ts       # Client CRUD operations
│   ├── middleware/
│   │   ├── auth.ts          # Authentication middleware
│   │   └── error.ts         # Error handling middleware
│   ├── lib/
│   │   └── supabase.ts      # Supabase client setup
│   ├── types.ts             # TypeScript type definitions
│   └── index.ts             # Main application entry point
├── wrangler.toml            # Cloudflare Workers configuration
├── tsconfig.json            # TypeScript configuration
└── package.json             # Dependencies and scripts
```

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Set up your environment variables using Wrangler secrets:

```bash
# LINE Bot credentials
wrangler secret put LINE_CHANNEL_SECRET
wrangler secret put LINE_CHANNEL_ACCESS_TOKEN

# Supabase credentials
wrangler secret put SUPABASE_URL
wrangler secret put SUPABASE_ANON_KEY
wrangler secret put SUPABASE_SERVICE_ROLE_KEY

# Anthropic API key
wrangler secret put ANTHROPIC_API_KEY

# API authentication
wrangler secret put API_SECRET_KEY
```

For local development, create a `.dev.vars` file:

```bash
cp .env.example .dev.vars
# Edit .dev.vars with your actual credentials
```

### 3. Database Schema

Ensure your Supabase database has the following tables:

**users**
- id (uuid, primary key)
- line_user_id (text, unique)
- display_name (text, nullable)
- email (text, nullable)
- active (boolean, default true)
- created_at (timestamp)
- updated_at (timestamp)

**clients**
- id (uuid, primary key)
- user_id (uuid, foreign key to users)
- name (text)
- email (text, nullable)
- phone (text, nullable)
- company_name (text, nullable)
- address (text, nullable)
- postal_code (text, nullable)
- tax_id (text, nullable)
- notes (text, nullable)
- created_at (timestamp)
- updated_at (timestamp)

**invoices**
- id (uuid, primary key)
- user_id (uuid, foreign key to users)
- client_id (uuid, foreign key to clients)
- invoice_number (text, unique)
- issue_date (timestamp)
- due_date (timestamp)
- items (jsonb)
- notes (text, nullable)
- subtotal (numeric)
- tax_amount (numeric)
- total_amount (numeric)
- status (text) - 'draft', 'sent', 'paid', 'overdue', 'cancelled'
- pdf_url (text, nullable)
- created_at (timestamp)
- updated_at (timestamp)

**conversations** (optional, for chat history)
- id (uuid, primary key)
- user_id (uuid, foreign key to users)
- user_message (text)
- ai_response (text)
- created_at (timestamp)

## Development

### Run locally

```bash
npm run dev
```

This starts the Wrangler development server at `http://localhost:8787`

### Generate TypeScript types from Wrangler

```bash
npm run cf-typegen
```

## Deployment

Deploy to Cloudflare Workers:

```bash
npm run deploy
```

## API Endpoints

### Health Check
- `GET /` - API information
- `GET /health` - Health check

### LINE Webhook
- `POST /webhook/line` - LINE Bot webhook (signature verified)

### Invoice Management
All invoice endpoints require API key authentication via `Authorization: Bearer <API_SECRET_KEY>` header.

- `POST /api/invoices` - Create invoice
- `GET /api/invoices` - List invoices (supports pagination, filtering)
- `GET /api/invoices/:id` - Get invoice details
- `PUT /api/invoices/:id` - Update invoice
- `DELETE /api/invoices/:id` - Delete (cancel) invoice

Query parameters for listing:
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `status` - Filter by status
- `client_id` - Filter by client
- `sort_by` - Sort field (default: created_at)
- `sort_order` - Sort order: asc/desc (default: desc)

### Client Management
All client endpoints require API key authentication via `Authorization: Bearer <API_SECRET_KEY>` header.

- `POST /api/clients` - Create client
- `GET /api/clients` - List clients (supports pagination, search)
- `GET /api/clients/:id` - Get client details
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client
- `GET /api/clients/:id/stats` - Get client statistics

Query parameters for listing:
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `search` - Search by name, company, or email
- `sort_by` - Sort field (default: name)
- `sort_order` - Sort order: asc/desc (default: asc)

## Authentication

### API Key Authentication
For API endpoints, include the API key in the Authorization header:

```
Authorization: Bearer <API_SECRET_KEY>
```

### LINE Signature Verification
LINE webhook endpoint automatically verifies the signature from LINE servers.

### LINE User Authentication
For endpoints that should be accessed by LINE users, use:

```
X-Line-User-Id: <LINE_USER_ID>
```

## Error Handling

All errors return a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {}
  }
}
```

Common error codes:
- `VALIDATION_ERROR` - Invalid request data
- `UNAUTHORIZED` - Authentication failed
- `NOT_FOUND` - Resource not found
- `CLIENT_EXISTS` - Client with same name exists
- `CLIENT_HAS_INVOICES` - Cannot delete client with invoices
- `INVOICE_NOT_FOUND` - Invoice not found
- `CLIENT_NOT_FOUND` - Client not found
- `DATABASE_ERROR` - Database operation failed
- `INTERNAL_SERVER_ERROR` - Unexpected server error

## LINE Bot Features

The LINE Bot supports:

- Natural language invoice creation with Claude AI
- Conversation context tracking
- Welcome messages for new users
- Postback actions for quick operations
- Image handling (future: OCR for receipt scanning)

## License

ISC
