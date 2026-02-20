import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileText, DollarSign, Clock, CheckCircle } from 'lucide-react'

interface StatsCardsProps {
  stats: {
    totalInvoices: number
    totalAmount: number
    pendingAmount: number
    paidAmount: number
  }
}

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-gray-600">
            請求書総数
          </CardTitle>
          <FileText className="h-4 w-4 text-gray-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalInvoices}件</div>
          <p className="text-xs text-gray-500 mt-1">今月の請求書</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-gray-600">
            請求総額
          </CardTitle>
          <DollarSign className="h-4 w-4 text-gray-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            ¥{stats.totalAmount.toLocaleString()}
          </div>
          <p className="text-xs text-gray-500 mt-1">今月の請求総額</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-gray-600">
            未入金
          </CardTitle>
          <Clock className="h-4 w-4 text-orange-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">
            ¥{stats.pendingAmount.toLocaleString()}
          </div>
          <p className="text-xs text-gray-500 mt-1">入金待ち</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-gray-600">
            入金済み
          </CardTitle>
          <CheckCircle className="h-4 w-4 text-green-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            ¥{stats.paidAmount.toLocaleString()}
          </div>
          <p className="text-xs text-gray-500 mt-1">今月の入金額</p>
        </CardContent>
      </Card>
    </div>
  )
}
