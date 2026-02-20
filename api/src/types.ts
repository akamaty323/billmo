import { z } from 'zod';

// Environment variables type
export interface Env {
  LINE_CHANNEL_SECRET: string;
  LINE_CHANNEL_ACCESS_TOKEN: string;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  ANTHROPIC_API_KEY: string;
  API_SECRET_KEY: string;
}

// LINE Webhook Event Types
export interface LineWebhookEvent {
  type: string;
  timestamp: number;
  source: {
    type: 'user' | 'group' | 'room';
    userId?: string;
    groupId?: string;
    roomId?: string;
  };
  replyToken?: string;
  message?: {
    id: string;
    type: 'text' | 'image' | 'video' | 'audio' | 'file' | 'location' | 'sticker';
    text?: string;
    fileName?: string;
    fileSize?: number;
  };
  postback?: {
    data: string;
    params?: Record<string, any>;
  };
}

export interface LineWebhookBody {
  destination: string;
  events: LineWebhookEvent[];
}

// Invoice Types
export const InvoiceStatus = z.enum([
  'draft',
  'sent',
  'paid',
  'overdue',
  'cancelled',
]);

export type InvoiceStatusType = z.infer<typeof InvoiceStatus>;

export const InvoiceItemSchema = z.object({
  id: z.string().optional(),
  description: z.string(),
  quantity: z.number().positive(),
  unit_price: z.number().positive(),
  tax_rate: z.number().min(0).max(1).default(0.1), // Default 10% tax
  amount: z.number(),
});

export type InvoiceItem = z.infer<typeof InvoiceItemSchema>;

export const CreateInvoiceSchema = z.object({
  client_id: z.string().uuid(),
  invoice_number: z.string().optional(),
  issue_date: z.string().datetime().optional(),
  due_date: z.string().datetime(),
  items: z.array(InvoiceItemSchema).min(1),
  notes: z.string().optional(),
  subtotal: z.number(),
  tax_amount: z.number(),
  total_amount: z.number(),
  status: InvoiceStatus.default('draft'),
});

export type CreateInvoiceInput = z.infer<typeof CreateInvoiceSchema>;

export interface Invoice {
  id: string;
  user_id: string;
  client_id: string;
  invoice_number: string;
  issue_date: string;
  due_date: string;
  items: InvoiceItem[];
  notes?: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  status: InvoiceStatusType;
  pdf_url?: string;
  created_at: string;
  updated_at: string;
}

export const UpdateInvoiceSchema = z.object({
  client_id: z.string().uuid().optional(),
  due_date: z.string().datetime().optional(),
  items: z.array(InvoiceItemSchema).optional(),
  notes: z.string().optional(),
  subtotal: z.number().optional(),
  tax_amount: z.number().optional(),
  total_amount: z.number().optional(),
  status: InvoiceStatus.optional(),
});

export type UpdateInvoiceInput = z.infer<typeof UpdateInvoiceSchema>;

// Client Types
export const CreateClientSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  company_name: z.string().optional(),
  address: z.string().optional(),
  postal_code: z.string().optional(),
  tax_id: z.string().optional(),
  notes: z.string().optional(),
});

export type CreateClientInput = z.infer<typeof CreateClientSchema>;

export interface Client {
  id: string;
  user_id: string;
  name: string;
  email?: string;
  phone?: string;
  company_name?: string;
  address?: string;
  postal_code?: string;
  tax_id?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export const UpdateClientSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  company_name: z.string().optional(),
  address: z.string().optional(),
  postal_code: z.string().optional(),
  tax_id: z.string().optional(),
  notes: z.string().optional(),
});

export type UpdateClientInput = z.infer<typeof UpdateClientSchema>;

// User Types
export interface User {
  id: string;
  line_user_id: string;
  display_name?: string;
  email?: string;
  created_at: string;
  updated_at: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

// Error Types
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Hono Context Variables
export interface Variables {
  userId: string;
  user?: User;
  lineWebhookBody?: LineWebhookBody;
}
