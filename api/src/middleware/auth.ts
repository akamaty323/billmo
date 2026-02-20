import { Context, Next } from 'hono';
import { ApiError, Env, Variables } from '../types';
import { createSupabaseClient } from '../lib/supabase';

// Verify API key for general API endpoints
export const apiKeyAuth = async (c: Context<{ Bindings: Env; Variables: Variables }>, next: Next) => {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Missing or invalid authorization header');
  }

  const apiKey = authHeader.substring(7);
  const expectedKey = c.env.API_SECRET_KEY;

  if (apiKey !== expectedKey) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid API key');
  }

  await next();
};

// Verify LINE signature for webhook endpoints
export const verifyLineSignature = async (
  c: Context<{ Bindings: Env; Variables: Variables }>,
  next: Next
) => {
  const signature = c.req.header('x-line-signature');

  if (!signature) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Missing LINE signature');
  }

  const body = await c.req.text();
  const channelSecret = c.env.LINE_CHANNEL_SECRET;

  // Verify signature using Web Crypto API (available in Cloudflare Workers)
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(channelSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(body));
  const signatureArray = Array.from(new Uint8Array(signatureBuffer));
  const signatureHex = signatureArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  const signatureBase64 = btoa(String.fromCharCode.apply(null, signatureArray as any));

  if (signature !== signatureBase64) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid LINE signature');
  }

  // Store the parsed body for later use
  c.set('lineWebhookBody', JSON.parse(body));

  await next();
};

// Extract user from LINE user ID (for authenticated API calls from LINE Bot)
export const authenticateLineUser = async (
  c: Context<{ Bindings: Env; Variables: Variables }>,
  next: Next
) => {
  const lineUserId = c.req.header('X-Line-User-Id');

  if (!lineUserId) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Missing LINE user ID');
  }

  const supabase = createSupabaseClient(c.env);

  // Get user from database
  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('line_user_id', lineUserId)
    .single();

  if (error || !user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'User not found');
  }

  c.set('userId', user.id);
  c.set('user', user);

  await next();
};

// Optional: JWT-based authentication if you want to use Supabase Auth
export const supabaseAuth = async (
  c: Context<{ Bindings: Env; Variables: Variables }>,
  next: Next
) => {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Missing or invalid authorization header');
  }

  const token = authHeader.substring(7);
  const supabase = createSupabaseClient(c.env);

  // Verify JWT token
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  c.set('userId', user.id);

  await next();
};
