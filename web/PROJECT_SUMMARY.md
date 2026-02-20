# Billmo Web Dashboard - プロジェクト概要

## プロジェクト情報

- **作成日**: 2026-02-21
- **プロジェクト名**: Billmo Web Dashboard
- **フレームワーク**: Next.js 14 (App Router)
- **言語**: TypeScript
- **UI**: shadcn/ui + Tailwind CSS

## 作成されたファイル一覧

### ページコンポーネント

#### ランディングページ
- `/src/app/page.tsx` - サービス紹介ページ
  - ヒーローセクション
  - 主要機能の紹介
  - CTA（ログイン・無料登録）

#### ダッシュボード
- `/src/app/dashboard/layout.tsx` - ダッシュボード共通レイアウト（サイドバー付き）
- `/src/app/dashboard/page.tsx` - ダッシュボードホーム
  - 統計カード（請求書総数、請求総額、未入金、入金済み）
  - 最近の請求書一覧

#### 請求書管理
- `/src/app/dashboard/invoices/page.tsx` - 請求書管理ページ
  - 検索機能
  - ステータスフィルター
  - 請求書一覧テーブル
  - 新規作成ボタン

#### 取引先管理
- `/src/app/dashboard/clients/page.tsx` - 取引先管理ページ
  - 検索機能
  - 取引先一覧テーブル
  - 新規登録ボタン

#### 設定
- `/src/app/dashboard/settings/page.tsx` - 設定ページ
  - 事業者情報設定
  - 振込先情報設定
  - 請求書設定

### UIコンポーネント

#### カスタムコンポーネント
- `/src/components/sidebar.tsx` - ナビゲーションサイドバー
  - ロゴ
  - メニューリスト（ダッシュボード、請求書、取引先、設定）
  - ユーザー情報表示

- `/src/components/stats-cards.tsx` - 統計情報カード
  - 請求書総数
  - 請求総額
  - 未入金
  - 入金済み

- `/src/components/invoice-table.tsx` - 請求書テーブル
  - 請求書番号、取引先、発行日、支払期限、金額、ステータス
  - アクション（閲覧、ダウンロード、メニュー）

- `/src/components/client-table.tsx` - 取引先テーブル
  - 取引先名、登録番号、連絡先、住所、支払条件
  - アクション（メニュー）

#### shadcn/ui コンポーネント（自動生成）
- `/src/components/ui/button.tsx`
- `/src/components/ui/card.tsx`
- `/src/components/ui/input.tsx`
- `/src/components/ui/table.tsx`
- `/src/components/ui/badge.tsx`
- `/src/components/ui/dialog.tsx`
- `/src/components/ui/form.tsx`
- `/src/components/ui/select.tsx`
- `/src/components/ui/label.tsx`

### ライブラリ・ユーティリティ

- `/src/lib/supabase.ts` - Supabaseクライアント設定
- `/src/lib/types.ts` - TypeScript型定義
  - Database型（Supabaseスキーマ）
  - アプリ型（Business, Client, Invoice, InvoiceItem）
  - ステータス定義とラベル
- `/src/lib/utils.ts` - ユーティリティ関数（shadcn/ui自動生成）

### 設定ファイル

- `.env.local.example` - 環境変数テンプレート
- `README.md` - プロジェクトドキュメント

## モックデータ

各ページには動作確認用のモックデータが実装されています：

### 請求書サンプル
- INV-2026-001: 株式会社サンプル（送付済み）
- INV-2026-002: テスト商事株式会社（入金済み）
- INV-2026-003: 合同会社デモ（期限切れ）
- INV-2026-004: 株式会社サンプル（下書き）

### 取引先サンプル
- 株式会社サンプル
- テスト商事株式会社
- 合同会社デモ
- 有限会社エグザンプル
- 株式会社モックデータ

## デザイン仕様

### カラースキーム
- **プライマリ**: #3B82F6（Blue 600）
- **成功**: Green 600
- **警告**: Orange 600
- **エラー**: Red 600
- **背景**: Gray 50
- **テキスト**: Gray 900

### レイアウト
- サイドバー: 固定幅 256px（w-64）
- メインコンテンツ: 可変幅、スクロール可能
- ページ内パディング: 32px（p-8）

### レスポンシブ
- モバイル: 縦積みレイアウト
- タブレット以上: グリッドレイアウト（sm:, md:, lg:ブレークポイント）

## ステータス定義

### 請求書ステータス
- `draft`: 下書き（グレー）
- `sent`: 送付済み（ブルー）
- `paid`: 入金済み（グリーン）
- `overdue`: 期限切れ（レッド）
- `cancelled`: キャンセル（グレー）

## 次のステップ

### 実装が必要な機能
1. 認証機能（Supabase Auth）
2. 請求書作成・編集フォーム
3. 取引先登録・編集フォーム
4. 実際のSupabaseデータ連携
5. 請求書PDF生成
6. メール送信機能
7. 請求書検索・フィルタリング機能の実装
8. モバイル最適化

### データベース連携
現在はモックデータを使用しています。Supabaseとの連携には以下が必要です：

1. `.env.local` の作成と環境変数の設定
2. Server ComponentsまたはAPI Routesでのデータフェッチ実装
3. データの作成・更新・削除機能の実装

## 開発コマンド

```bash
# 開発サーバー起動
npm run dev

# ビルド
npm run build

# 本番サーバー起動
npm start

# 型チェック
npm run type-check

# リンター
npm run lint
```

## 技術的な特徴

- **App Router**: Next.js 14の最新機能を使用
- **Server Components**: デフォルトでServer Componentsを使用（一部Client Componentsも含む）
- **TypeScript**: 完全な型安全性
- **Tailwind CSS**: ユーティリティファーストのスタイリング
- **shadcn/ui**: 再利用可能なコンポーネントライブラリ
- **Lucide React**: モダンなアイコンライブラリ

## ファイル構成の特徴

- **ページ**: `app/` ディレクトリ内にNext.js App Routerの規約に従って配置
- **コンポーネント**: `components/` ディレクトリに機能別に分類
- **ライブラリ**: `lib/` ディレクトリに共通ロジックを配置
- **型定義**: 中央集約型（`lib/types.ts`）

## ビルド結果

すべてのページが正常にビルドされ、静的プリレンダリングが完了しています：

- `/` - ランディングページ
- `/dashboard` - ダッシュボード
- `/dashboard/invoices` - 請求書管理
- `/dashboard/clients` - 取引先管理
- `/dashboard/settings` - 設定

ビルド時間: 約15秒（初回）
