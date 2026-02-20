'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export default function SettingsPage() {
  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">設定</h1>
        <p className="text-gray-600 mt-2">事業者情報と各種設定</p>
      </div>

      <div className="grid gap-6 max-w-4xl">
        {/* Business Information */}
        <Card>
          <CardHeader>
            <CardTitle>事業者情報</CardTitle>
            <CardDescription>
              請求書に表示される事業者情報を設定します
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="business-name">事業者名 *</Label>
                <Input
                  id="business-name"
                  placeholder="株式会社サンプル"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="registration-number">登録番号</Label>
                <Input
                  id="registration-number"
                  placeholder="T1234567890123"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="postal-code">郵便番号</Label>
                <Input
                  id="postal-code"
                  placeholder="100-0001"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="address">住所</Label>
                <Input
                  id="address"
                  placeholder="東京都千代田区千代田1-1"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">電話番号</Label>
                <Input
                  id="phone"
                  placeholder="03-1234-5678"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">メールアドレス</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="contact@example.com"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button>保存</Button>
            </div>
          </CardContent>
        </Card>

        {/* Bank Information */}
        <Card>
          <CardHeader>
            <CardTitle>振込先情報</CardTitle>
            <CardDescription>
              請求書に表示される振込先情報を設定します
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bank-name">銀行名</Label>
                <Input
                  id="bank-name"
                  placeholder="サンプル銀行"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bank-branch">支店名</Label>
                <Input
                  id="bank-branch"
                  placeholder="本店"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="account-type">口座種別</Label>
                <Select>
                  <SelectTrigger id="account-type">
                    <SelectValue placeholder="選択" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ordinary">普通</SelectItem>
                    <SelectItem value="current">当座</SelectItem>
                    <SelectItem value="savings">貯蓄</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="account-number">口座番号</Label>
                <Input
                  id="account-number"
                  placeholder="1234567"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="account-name">口座名義</Label>
                <Input
                  id="account-name"
                  placeholder="カ）サンプル"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button>保存</Button>
            </div>
          </CardContent>
        </Card>

        {/* Invoice Settings */}
        <Card>
          <CardHeader>
            <CardTitle>請求書設定</CardTitle>
            <CardDescription>
              請求書の初期設定を行います
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="invoice-prefix">請求書番号プレフィックス</Label>
                <Input
                  id="invoice-prefix"
                  placeholder="INV-"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="default-payment-terms">支払期限（日数）</Label>
                <Input
                  id="default-payment-terms"
                  type="number"
                  placeholder="30"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="default-tax-rate">消費税率（%）</Label>
              <Input
                id="default-tax-rate"
                type="number"
                placeholder="10"
                className="max-w-xs"
              />
            </div>

            <div className="flex justify-end pt-4">
              <Button>保存</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
