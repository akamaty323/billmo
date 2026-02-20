import { Context } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import {
  Env,
  Variables,
  ApiResponse,
  PaginatedResponse,
  CreateInvoiceSchema,
  UpdateInvoiceSchema,
  Invoice,
  ApiError,
} from '../types';
import { createSupabaseClient } from '../lib/supabase';

// Create invoice
export async function createInvoice(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const body = await c.req.json();

  // Validate input
  const validatedData = CreateInvoiceSchema.parse(body);

  const supabase = createSupabaseClient(c.env, true);

  // Verify client belongs to user
  const { data: client, error: clientError } = await supabase
    .from('clients')
    .select('id')
    .eq('id', validatedData.client_id)
    .eq('user_id', userId)
    .single();

  if (clientError || !client) {
    throw new ApiError(404, 'CLIENT_NOT_FOUND', 'Client not found or does not belong to user');
  }

  // Generate invoice number if not provided
  const invoiceNumber =
    validatedData.invoice_number || (await generateInvoiceNumber(userId, supabase));

  // Create invoice
  const { data: invoice, error } = await supabase
    .from('invoices')
    .insert({
      user_id: userId,
      client_id: validatedData.client_id,
      invoice_number: invoiceNumber,
      issue_date: validatedData.issue_date || new Date().toISOString(),
      due_date: validatedData.due_date,
      items: validatedData.items,
      notes: validatedData.notes,
      subtotal: validatedData.subtotal,
      tax_amount: validatedData.tax_amount,
      total_amount: validatedData.total_amount,
      status: validatedData.status,
    })
    .select()
    .single();

  if (error) {
    throw new ApiError(500, 'DATABASE_ERROR', 'Failed to create invoice', error);
  }

  const response: ApiResponse<Invoice> = {
    success: true,
    data: invoice,
  };

  return c.json(response, 201);
}

// List invoices
export async function listInvoices(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const supabase = createSupabaseClient(c.env);

  // Query parameters
  const page = parseInt(c.req.query('page') || '1');
  const limit = Math.min(parseInt(c.req.query('limit') || '20'), 100);
  const status = c.req.query('status');
  const clientId = c.req.query('client_id');
  const sortBy = c.req.query('sort_by') || 'created_at';
  const sortOrder = c.req.query('sort_order') || 'desc';

  const offset = (page - 1) * limit;

  // Build query
  let query = supabase.from('invoices').select('*', { count: 'exact' }).eq('user_id', userId);

  if (status) {
    query = query.eq('status', status);
  }

  if (clientId) {
    query = query.eq('client_id', clientId);
  }

  // Apply sorting
  query = query.order(sortBy, { ascending: sortOrder === 'asc' });

  // Apply pagination
  query = query.range(offset, offset + limit - 1);

  const { data: invoices, error, count } = await query;

  if (error) {
    throw new ApiError(500, 'DATABASE_ERROR', 'Failed to fetch invoices', error);
  }

  const totalPages = Math.ceil((count || 0) / limit);

  const response: PaginatedResponse<Invoice> = {
    success: true,
    data: invoices || [],
    pagination: {
      page,
      limit,
      total: count || 0,
      total_pages: totalPages,
    },
  };

  return c.json(response);
}

// Get invoice by ID
export async function getInvoice(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const invoiceId = c.req.param('id');

  const supabase = createSupabaseClient(c.env);

  const { data: invoice, error } = await supabase
    .from('invoices')
    .select(
      `
      *,
      client:clients(*)
    `
    )
    .eq('id', invoiceId)
    .eq('user_id', userId)
    .single();

  if (error || !invoice) {
    throw new ApiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found');
  }

  const response: ApiResponse<Invoice> = {
    success: true,
    data: invoice,
  };

  return c.json(response);
}

// Update invoice
export async function updateInvoice(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const invoiceId = c.req.param('id');
  const body = await c.req.json();

  // Validate input
  const validatedData = UpdateInvoiceSchema.parse(body);

  const supabase = createSupabaseClient(c.env, true);

  // Verify invoice belongs to user
  const { data: existingInvoice, error: fetchError } = await supabase
    .from('invoices')
    .select('id, status')
    .eq('id', invoiceId)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existingInvoice) {
    throw new ApiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found');
  }

  // Don't allow updating paid invoices
  if (existingInvoice.status === 'paid' && validatedData.status !== 'paid') {
    throw new ApiError(400, 'INVALID_OPERATION', 'Cannot modify paid invoices');
  }

  // If changing client, verify new client belongs to user
  if (validatedData.client_id) {
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .select('id')
      .eq('id', validatedData.client_id)
      .eq('user_id', userId)
      .single();

    if (clientError || !client) {
      throw new ApiError(404, 'CLIENT_NOT_FOUND', 'Client not found or does not belong to user');
    }
  }

  // Update invoice
  const { data: invoice, error } = await supabase
    .from('invoices')
    .update({
      ...validatedData,
      updated_at: new Date().toISOString(),
    })
    .eq('id', invoiceId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    throw new ApiError(500, 'DATABASE_ERROR', 'Failed to update invoice', error);
  }

  const response: ApiResponse<Invoice> = {
    success: true,
    data: invoice,
  };

  return c.json(response);
}

// Delete invoice
export async function deleteInvoice(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const userId = c.get('userId');
  const invoiceId = c.req.param('id');

  const supabase = createSupabaseClient(c.env, true);

  // Verify invoice belongs to user
  const { data: existingInvoice, error: fetchError } = await supabase
    .from('invoices')
    .select('id, status')
    .eq('id', invoiceId)
    .eq('user_id', userId)
    .single();

  if (fetchError || !existingInvoice) {
    throw new ApiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found');
  }

  // Don't allow deleting paid invoices
  if (existingInvoice.status === 'paid') {
    throw new ApiError(400, 'INVALID_OPERATION', 'Cannot delete paid invoices');
  }

  // Soft delete (update status to cancelled)
  const { error } = await supabase
    .from('invoices')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', invoiceId)
    .eq('user_id', userId);

  if (error) {
    throw new ApiError(500, 'DATABASE_ERROR', 'Failed to delete invoice', error);
  }

  const response: ApiResponse = {
    success: true,
    data: { message: 'Invoice cancelled successfully' },
  };

  return c.json(response);
}

// Helper: Generate invoice number
async function generateInvoiceNumber(userId: string, supabase: any): Promise<string> {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');

  // Get count of invoices for this user in current month
  const { count } = await supabase
    .from('invoices')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', `${year}-${month}-01`)
    .lt('created_at', `${year}-${parseInt(month) + 1}-01`);

  const sequence = String((count || 0) + 1).padStart(4, '0');

  return `INV-${year}${month}-${sequence}`;
}
