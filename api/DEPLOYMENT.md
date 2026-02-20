# Billmo API - Deployment Guide

## Prerequisites

1. Cloudflare Workers account
2. Wrangler CLI installed (`npm install -g wrangler`)
3. Supabase project created
4. LINE Bot account with Messaging API
5. Anthropic API key

## Setup Steps

### 1. Database Setup

Run the schema.sql file in your Supabase project:

```bash
# In Supabase SQL Editor, run:
psql -h your-db-host -U your-db-user -d your-db-name -f schema.sql
```

Or copy the contents of `schema.sql` and run it in the Supabase SQL Editor.

### 2. Configure Environment Variables

Set all required secrets using Wrangler:

```bash
# LINE Bot credentials
wrangler secret put LINE_CHANNEL_SECRET
# Paste your LINE channel secret when prompted

wrangler secret put LINE_CHANNEL_ACCESS_TOKEN
# Paste your LINE channel access token when prompted

# Supabase credentials
wrangler secret put SUPABASE_URL
# Enter: https://your-project.supabase.co

wrangler secret put SUPABASE_ANON_KEY
# Paste your Supabase anon key

wrangler secret put SUPABASE_SERVICE_ROLE_KEY
# Paste your Supabase service role key

# Anthropic API key
wrangler secret put ANTHROPIC_API_KEY
# Paste your Anthropic API key

# API authentication
wrangler secret put API_SECRET_KEY
# Generate a strong random key (e.g., openssl rand -hex 32)
```

### 3. Deploy to Cloudflare Workers

```bash
# Deploy to production
npm run deploy

# Or deploy with custom worker name
wrangler deploy --name billmo-api-prod
```

After deployment, you'll get a URL like:
```
https://billmo-api.your-subdomain.workers.dev
```

### 4. Configure LINE Bot Webhook

1. Go to LINE Developers Console
2. Select your channel
3. In Messaging API settings, set Webhook URL to:
   ```
   https://billmo-api.your-subdomain.workers.dev/webhook/line
   ```
4. Enable "Use webhook"
5. Verify the webhook

### 5. Test the Deployment

Test health endpoint:
```bash
curl https://billmo-api.your-subdomain.workers.dev/health
```

Should return:
```json
{
  "status": "ok",
  "timestamp": "2025-02-21T..."
}
```

## Local Development

### Setup for Local Development

Create a `.dev.vars` file for local development:

```bash
cp .env.example .dev.vars
# Edit .dev.vars and add your actual credentials
```

### Run Locally

```bash
npm run dev
```

This starts the development server at `http://localhost:8787`

### Testing Locally with LINE

Use ngrok to expose local server:

```bash
# Install ngrok
brew install ngrok  # macOS
# or download from https://ngrok.com

# Start ngrok
ngrok http 8787

# Use the ngrok URL in LINE webhook settings
https://your-random-id.ngrok.io/webhook/line
```

## Environment-Specific Deployments

### Production
```bash
wrangler deploy --env production
```

### Staging
```bash
wrangler deploy --env staging
```

To configure different environments, update `wrangler.toml`:

```toml
[env.staging]
name = "billmo-api-staging"
vars = { ENVIRONMENT = "staging" }

[env.production]
name = "billmo-api-production"
vars = { ENVIRONMENT = "production" }
```

## Monitoring

### View Logs
```bash
wrangler tail
```

### View Metrics
Visit Cloudflare Dashboard:
1. Go to Workers & Pages
2. Select your worker
3. View Analytics tab

## Troubleshooting

### Issue: 401 Unauthorized on LINE webhook

**Solution**: Verify LINE signature verification is working
- Check LINE_CHANNEL_SECRET is correct
- Verify the signature header `x-line-signature` is present

### Issue: Database connection errors

**Solution**: Check Supabase credentials
- Verify SUPABASE_URL is correct
- Check SUPABASE_SERVICE_ROLE_KEY has proper permissions
- Ensure RLS policies allow service role access

### Issue: Claude API errors

**Solution**: Verify Anthropic API key
- Check ANTHROPIC_API_KEY is valid
- Ensure you have credits in your Anthropic account
- Check API rate limits

## Security Checklist

- [ ] All secrets configured via `wrangler secret put` (never committed to git)
- [ ] API_SECRET_KEY is a strong random value
- [ ] Supabase RLS policies are enabled
- [ ] LINE signature verification is working
- [ ] CORS is properly configured for your frontend domains

## Performance Optimization

### Enable Caching (Optional)

Add KV namespace for caching:

```bash
# Create KV namespace
wrangler kv:namespace create "CACHE"

# Update wrangler.toml with the ID
[[kv_namespaces]]
binding = "CACHE"
id = "your-kv-namespace-id"
```

### Monitor Cold Starts

Workers have minimal cold start time, but you can:
- Keep critical paths minimal
- Use streaming responses for large data
- Cache frequently accessed data in KV

## Rollback

If you need to rollback:

```bash
# List deployments
wrangler deployments list

# Rollback to previous version
wrangler rollback
```

## Cost Estimation

Cloudflare Workers Free Tier:
- 100,000 requests/day
- Up to 10ms CPU time per request

Paid Plan:
- $5/month for 10M requests
- Additional requests: $0.50 per million

Monitor usage in Cloudflare Dashboard.

## Support

For issues:
1. Check logs: `wrangler tail`
2. Review Cloudflare Workers docs
3. Check LINE Messaging API status
4. Verify Supabase status
