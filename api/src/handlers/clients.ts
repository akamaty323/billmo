import { Context } from 'hono';
import { z } from 'zod';
import {
  Env,
  Variables,
  ApiResponse,
  PaginatedResponse,
  CreateClientSchema,
  UpdateClientSchema,
  Client,
  ApiError,
} from '../types';
import { createSupabaseClient } from '../lib/supabase';

// Create client
export async function createClient(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const body = await c.req.json();

  // Validate input
  const validatedData = CreateClientSchema.parse(body);

  const supabase = createSupabaseClient(c.env, true);

  // Check if client with same name already exists for this user
  const { data: existingClient } = await supabase
    .from('clients')
    .select('id')
    .eq('user_id', userId)
    .eq('name', validatedData.name)
    .maybeSingle();

  if (existingClient) {
    throw new ApiError(400, 'CLIENT_EXISTS', 'A client with this name already exists');
  }

  // Create client
  const { data: client, error } = await supabase
    .from('clients')
    .insert({
      user_id: userId,
      ...validatedData,
    })
    .select()
    .single();

  if (error) {
    throw new ApiError(500, 'DATABASE_ERROR', 'Failed to create client', error);
  }

  const response: ApiResponse<Client> = {
    success: true,
    data: client,
  };

  return c.json(response, 201);
}

// List clients
export async function listClients(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const supabase = createSupabaseClient(c.env);

  // Query parameters
  const page = parseInt(c.req.query('page') || '1');
  const limit = Math.min(parseInt(c.req.query('limit') || '20'), 100);
  const search = c.req.query('search');
  const sortBy = c.req.query('sort_by') || 'name';
  const sortOrder = c.req.query('sort_order') || 'asc';

  const offset = (page - 1) * limit;

  // Build query
  let query = supabase.from('clients').select('*', { count: 'exact' }).eq('user_id', userId);

  // Search by name, company_name, or email
  if (search) {
    query = query.or(
      `name.ilike.%${search}%,company_name.ilike.%${search}%,email.ilike.%${search}%`
    );
  }

  // Apply sorting
  query = query.order(sortBy, { ascending: sortOrder === 'asc' });

  // Apply pagination
  query = query.range(offset, offset + limit - 1);

  const { data: clients, error, count } = await query;

  if (error) {
    throw new ApiError(500, 'DATABASE_ERROR', 'Failed to fetch clients', error);
  }

  const totalPages = Math.ceil((count || 0) / limit);

  const response: PaginatedResponse<Client> = {
    success: true,
    data: clients || [],
    pagination: {
      page,
      limit,
      total: count || 0,
      total_pages: totalPages,
    },
  };

  return c.json(response);
}

// Get client by ID
export async function getClient(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const clientId = c.req.param('id');

  const supabase = createSupabaseClient(c.env);

  const { data: client, error } = await supabase
    .from('clients')
    .select(
      `
      *,
      invoices:invoices(count)
    `
    )
    .eq('id', clientId)
    .eq('user_id', userId)
    .single();

  if (error || !client) {
    throw new ApiError(404, 'CLIENT_NOT_FOUND', 'Client not found');
  }

  const response: ApiResponse<Client> = {
    success: true,
    data: client,
  };

  return c.json(response);
}

// Update client
export async function updateClient(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const clientId = c.req.param('id');
  const body = await c.req.json();

  // Validate input
  const validatedData = UpdateClientSchema.parse(body);

  const supabase = createSupabaseClient(c.env, true);

  // Verify client belongs to user
  const { data: existingClient, error: fetchError } = await supabase
    .from('clients')
    .select('id')
    .eq('id', clientId)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existingClient) {
    throw new ApiError(404, 'CLIENT_NOT_FOUND', 'Client not found');
  }

  // If updating name, check for duplicates
  if (validatedData.name) {
    const { data: duplicateClient } = await supabase
      .from('clients')
      .select('id')
      .eq('user_id', userId)
      .eq('name', validatedData.name)
      .neq('id', clientId)
      .maybeSingle();

    if (duplicateClient) {
      throw new ApiError(400, 'CLIENT_EXISTS', 'A client with this name already exists');
    }
  }

  // Update client
  const { data: client, error } = await supabase
    .from('clients')
    .update({
      ...validatedData,
      updated_at: new Date().toISOString(),
    })
    .eq('id', clientId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    throw new ApiError(500, 'DATABASE_ERROR', 'Failed to update client', error);
  }

  const response: ApiResponse<Client> = {
    success: true,
    data: client,
  };

  return c.json(response);
}

// Delete client
export async function deleteClient(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const clientId = c.req.param('id');

  const supabase = createSupabaseClient(c.env, true);

  // Verify client belongs to user
  const { data: existingClient, error: fetchError } = await supabase
    .from('clients')
    .select('id')
    .eq('id', clientId)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existingClient) {
    throw new ApiError(404, 'CLIENT_NOT_FOUND', 'Client not found');
  }

  // Check if client has invoices
  const { count } = await supabase
    .from('invoices')
    .select('id', { count: 'exact', head: true })
    .eq('client_id', clientId);

  if (count && count > 0) {
    throw new ApiError(
      400,
      'CLIENT_HAS_INVOICES',
      'Cannot delete client with existing invoices'
    );
  }

  // Delete client
  const { error } = await supabase.from('clients').delete().eq('id', clientId).eq('user_id', userId);

  if (error) {
    throw new ApiError(500, 'DATABASE_ERROR', 'Failed to delete client', error);
  }

  const response: ApiResponse = {
    success: true,
    data: { message: 'Client deleted successfully' },
  };

  return c.json(response);
}

// Get client statistics
export async function getClientStats(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const clientId = c.req.param('id');

  const supabase = createSupabaseClient(c.env);

  // Verify client belongs to user
  const { data: client, error: clientError } = await supabase
    .from('clients')
    .select('id, name')
    .eq('id', clientId)
    .eq('user_id', userId)
    .single();

  if (clientError || !client) {
    throw new ApiError(404, 'CLIENT_NOT_FOUND', 'Client not found');
  }

  // Get invoice statistics
  const { data: invoices } = await supabase
    .from('invoices')
    .select('status, total_amount')
    .eq('client_id', clientId);

  const stats = {
    client_id: clientId,
    client_name: client.name,
    total_invoices: invoices?.length || 0,
    total_amount: invoices?.reduce((sum, inv) => sum + inv.total_amount, 0) || 0,
    paid_invoices: invoices?.filter((inv) => inv.status === 'paid').length || 0,
    paid_amount:
      invoices
        ?.filter((inv) => inv.status === 'paid')
        .reduce((sum, inv) => sum + inv.total_amount, 0) || 0,
    pending_invoices:
      invoices?.filter((inv) => ['draft', 'sent'].includes(inv.status)).length || 0,
    pending_amount:
      invoices
        ?.filter((inv) => ['draft', 'sent'].includes(inv.status))
        .reduce((sum, inv) => sum + inv.total_amount, 0) || 0,
    overdue_invoices: invoices?.filter((inv) => inv.status === 'overdue').length || 0,
    overdue_amount:
      invoices
        ?.filter((inv) => inv.status === 'overdue')
        .reduce((sum, inv) => sum + inv.total_amount, 0) || 0,
  };

  const response: ApiResponse = {
    success: true,
    data: stats,
  };

  return c.json(response);
}
