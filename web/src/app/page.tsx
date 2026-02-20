import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Building2, FileText, Users, BarChart } from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-6 w-6 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">Billmo</span>
          </div>
          <div className="flex gap-4">
            <Button variant="ghost" asChild>
              <Link href="/dashboard">ログイン</Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard">無料で始める</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-20">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            請求書管理を
            <span className="text-blue-600">もっとシンプルに</span>
          </h1>
          <p className="text-xl text-gray-600 mb-10">
            Billmoは、個人事業主や中小企業のための
            <br />
            シンプルで使いやすい請求書管理サービスです
          </p>
          <div className="flex gap-4 justify-center">
            <Button size="lg" asChild>
              <Link href="/dashboard">無料で始める</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#features">機能を見る</Link>
            </Button>
          </div>
        </div>

        {/* Features */}
        <div id="features" className="mt-32 grid md:grid-cols-3 gap-8">
          <div className="p-6 rounded-lg border bg-white shadow-sm">
            <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
              <FileText className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              簡単な請求書作成
            </h3>
            <p className="text-gray-600">
              直感的なインターフェースで、誰でも簡単に請求書を作成できます。
            </p>
          </div>

          <div className="p-6 rounded-lg border bg-white shadow-sm">
            <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              取引先管理
            </h3>
            <p className="text-gray-600">
              取引先情報を一元管理。請求書作成時にすぐに呼び出せます。
            </p>
          </div>

          <div className="p-6 rounded-lg border bg-white shadow-sm">
            <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
              <BarChart className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              売上分析
            </h3>
            <p className="text-gray-600">
              請求状況や入金状況を一目で確認。ビジネスの状況を把握できます。
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-32 py-8">
        <div className="container mx-auto px-4 text-center text-gray-600">
          <p>&copy; 2026 Billmo. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
