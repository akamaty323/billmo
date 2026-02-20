'use client'

import { ClientTable } from '@/components/client-table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Search } from 'lucide-react'

// Mock data for demonstration
const mockClients = [
  {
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
  {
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
  {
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
  {
    id: 'client-4',
    created_at: '2026-01-15T00:00:00Z',
    updated_at: '2026-01-15T00:00:00Z',
    business_id: 'business-1',
    name: '有限会社エグザンプル',
    registration_number: 'T1111222233334',
    postal_code: '160-0023',
    address: '東京都新宿区西新宿2-2-2',
    phone: '03-1111-2222',
    email: 'info@example-ltd.co.jp',
    payment_terms: 45,
    notes: '月末締め翌々月払い',
  },
  {
    id: 'client-5',
    created_at: '2026-01-20T00:00:00Z',
    updated_at: '2026-01-20T00:00:00Z',
    business_id: 'business-1',
    name: '株式会社モックデータ',
    registration_number: 'T5555666677778',
    postal_code: '105-0011',
    address: '東京都港区芝公園4-2-8',
    phone: null,
    email: 'contact@mockdata.co.jp',
    payment_terms: 30,
    notes: null,
  },
]

export default function ClientsPage() {
  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">取引先管理</h1>
        <p className="text-gray-600 mt-2">取引先情報の登録・編集</p>
      </div>

      {/* Search and Actions */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="取引先名、登録番号で検索..."
            className="pl-9"
          />
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          新規取引先
        </Button>
      </div>

      {/* Client Table */}
      <ClientTable clients={mockClients} />
    </div>
  )
}
