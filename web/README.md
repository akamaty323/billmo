# Billmo Web Dashboard

請求書管理サービス Billmo の Web ダッシュボードです。

## 技術スタック

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Database**: Supabase
- **Icons**: Lucide React

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

`.env.local.example` をコピーして `.env.local` を作成し、Supabase の URL とキーを設定します。

```bash
cp .env.local.example .env.local
```

### 3. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

## プロジェクト構成

```
web/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── page.tsx             # ランディングページ
│   │   └── dashboard/           # ダッシュボード
│   │       ├── layout.tsx       # ダッシュボードレイアウト
│   │       ├── page.tsx         # ダッシュボードホーム
│   │       ├── invoices/        # 請求書管理
│   │       ├── clients/         # 取引先管理
│   │       └── settings/        # 設定
│   ├── components/              # React コンポーネント
│   │   ├── ui/                  # shadcn/ui コンポーネント
│   │   ├── sidebar.tsx          # サイドバー
│   │   ├── stats-cards.tsx      # 統計カード
│   │   ├── invoice-table.tsx    # 請求書テーブル
│   │   └── client-table.tsx     # 取引先テーブル
│   └── lib/                     # ユーティリティ
│       ├── supabase.ts          # Supabase クライアント
│       ├── types.ts             # TypeScript 型定義
│       └── utils.ts             # ヘルパー関数
├── public/                      # 静的ファイル
└── package.json
```

## 主な機能

- **ランディングページ**: サービス紹介とCTA
- **ダッシュボード**: 請求書の統計と最近の請求書一覧
- **請求書管理**: 請求書の作成・編集・削除
- **取引先管理**: 取引先情報の登録・編集
- **設定**: 事業者情報、振込先情報、請求書設定

## ページ一覧

- `/` - ランディングページ
- `/dashboard` - ダッシュボード
- `/dashboard/invoices` - 請求書管理
- `/dashboard/clients` - 取引先管理
- `/dashboard/settings` - 設定

## デザインシステム

- **Primary Color**: #3B82F6 (Blue 600)
- **Font**: システムフォント
- **UI Framework**: shadcn/ui
- **言語**: 日本語

## 今後の実装予定

- [ ] 認証機能（Supabase Auth）
- [ ] 請求書作成フォーム
- [ ] 請求書PDF生成
- [ ] メール送信機能
- [ ] 売上レポート
- [ ] モバイル対応の最適化

## ビルド

```bash
npm run build
```

## デプロイ

Vercel へのデプロイを推奨します。環境変数を Vercel プロジェクト設定で追加してください。

詳細は [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) を参照してください。
