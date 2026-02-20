'use client'

import { StatsCards } from '@/components/stats-cards'
import { InvoiceTable } from '@/components/invoice-table'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

// Mock data for demonstration
const mockStats = {
  totalInvoices: 24,
  totalAmount: 3450000,
  pendingAmount: 1250000,
  paidAmount: 2200000,
}

const mockInvoices = [
  {
    id: '1',
    created_at: '2026-02-01T00:00:00Z',
    updated_at: '2026-02-01T00:00:00Z',
    business_id: 'business-1',
    client_id: 'client-1',
    invoice_number: 'INV-2026-001',
    issue_date: '2026-02-01',
    due_date: '2026-02-28',
    subtotal: 450000,
    tax: 45000,
    total: 495000,
    status: 'sent' as const,
    notes: null,
    payment_date: null,
    client: {
      id: 'client-1',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      business_id: 'business-1',
      name: '株式会社サンプル',
      registration_number: 'T1234567890123',
      postal_code: '100-0001',
      address: '東京都千代田区千代田1-1',
      phone: '03-1234-5678',
      email: 'contact@sample.co.jp',
      payment_terms: 30,
      notes: null,
    },
  },
  {
    id: '2',
    created_at: '2026-02-05T00:00:00Z',
    updated_at: '2026-02-05T00:00:00Z',
    business_id: 'business-1',
    client_id: 'client-2',
    invoice_number: 'INV-2026-002',
    issue_date: '2026-02-05',
    due_date: '2026-03-05',
    subtotal: 280000,
    tax: 28000,
    total: 308000,
    status: 'paid' as const,
    notes: null,
    payment_date: '2026-02-28',
    client: {
      id: 'client-2',
      created_at: '2026-01-05T00:00:00Z',
      updated_at: '2026-01-05T00:00:00Z',
      business_id: 'business-1',
      name: 'テスト商事株式会社',
      registration_number: 'T9876543210987',
      postal_code: '150-0001',
      address: '東京都渋谷区神宮前1-1',
      phone: '03-9876-5432',
      email: 'info@test-corp.co.jp',
      payment_terms: 30,
      notes: null,
    },
  },
  {
    id: '3',
    created_at: '2026-02-10T00:00:00Z',
    updated_at: '2026-02-10T00:00:00Z',
    business_id: 'business-1',
    client_id: 'client-3',
    invoice_number: 'INV-2026-003',
    issue_date: '2026-02-10',
    due_date: '2026-02-20',
    subtotal: 150000,
    tax: 15000,
    total: 165000,
    status: 'overdue' as const,
    notes: null,
    payment_date: null,
    client: {
      id: 'client-3',
      created_at: '2026-01-10T00:00:00Z',
      updated_at: '2026-01-10T00:00:00Z',
      business_id: 'business-1',
      name: '合同会社デモ',
      registration_number: null,
      postal_code: '107-0052',
      address: '東京都港区赤坂1-1-1',
      phone: '03-5555-1234',
      email: 'demo@demo-llc.jp',
      payment_terms: 10,
      notes: null,
    },
  },
]

export default function DashboardPage() {
  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">ダッシュボード</h1>
        <p className="text-gray-600 mt-2">請求書の管理と分析</p>
      </div>

      {/* Stats */}
      <div className="mb-8">
        <StatsCards stats={mockStats} />
      </div>

      {/* Recent Invoices */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">最近の請求書</h2>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            新規請求書
          </Button>
        </div>
        <InvoiceTable invoices={mockInvoices} />
      </div>
    </div>
  )
}
