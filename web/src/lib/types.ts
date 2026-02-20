// Database types
export type Database = {
  public: {
    Tables: {
      businesses: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          user_id: string
          name: string
          registration_number: string | null
          postal_code: string | null
          address: string | null
          phone: string | null
          email: string | null
          bank_name: string | null
          bank_branch: string | null
          bank_account_type: string | null
          bank_account_number: string | null
          bank_account_name: string | null
        }
        Insert: Omit<Database['public']['Tables']['businesses']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['businesses']['Insert']>
      }
      clients: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          business_id: string
          name: string
          registration_number: string | null
          postal_code: string | null
          address: string | null
          phone: string | null
          email: string | null
          payment_terms: number
          notes: string | null
        }
        Insert: Omit<Database['public']['Tables']['clients']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['clients']['Insert']>
      }
      invoices: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          business_id: string
          client_id: string
          invoice_number: string
          issue_date: string
          due_date: string
          subtotal: number
          tax: number
          total: number
          status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
          notes: string | null
          payment_date: string | null
        }
        Insert: Omit<Database['public']['Tables']['invoices']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['invoices']['Insert']>
      }
      invoice_items: {
        Row: {
          id: string
          created_at: string
          invoice_id: string
          description: string
          quantity: number
          unit_price: number
          tax_rate: number
          amount: number
          sort_order: number
        }
        Insert: Omit<Database['public']['Tables']['invoice_items']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['invoice_items']['Insert']>
      }
    }
  }
}

// App types
export type Business = Database['public']['Tables']['businesses']['Row']
export type Client = Database['public']['Tables']['clients']['Row']
export type Invoice = Database['public']['Tables']['invoices']['Row']
export type InvoiceItem = Database['public']['Tables']['invoice_items']['Row']

export type InvoiceWithClient = Invoice & {
  client: Client
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'

export const InvoiceStatusLabels: Record<InvoiceStatus, string> = {
  draft: '下書き',
  sent: '送付済み',
  paid: '入金済み',
  overdue: '期限切れ',
  cancelled: 'キャンセル',
}

export const InvoiceStatusColors: Record<InvoiceStatus, string> = {
  draft: 'bg-gray-100 text-gray-800',
  sent: 'bg-blue-100 text-blue-800',
  paid: 'bg-green-100 text-green-800',
  overdue: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-800',
}
