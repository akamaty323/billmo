# Billmo（ビルモ）

> 言うだけで、届く。

LINEで請求書作成・送付・入金管理を完全自動化するAIアシスタント

---

## 概要

| 項目 | 内容 |
|------|------|
| サービス名 | Billmo（ビルモ） |
| ターゲット | フリーランス・小規模事業者 |
| コンセプト | 「請求書送って」の一言で完結 |
| 対応チャネル | LINE（Phase 1）、Slack（Phase 2） |

---

## 主要機能

### MVP（Phase 1）
- [ ] LINE Botで請求書作成
- [ ] 自然言語で取引先・金額指定
- [ ] インボイス制度対応PDF生成
- [ ] メール送付
- [ ] Web管理画面

### Phase 2
- [ ] 入金ステータス管理
- [ ] リマインダー通知
- [ ] Slack対応
- [ ] 「先月と同じ」機能

### Phase 3
- [ ] 銀行API連携（自動入金消込）
- [ ] 会計ソフト連携（freee）
- [ ] 定期請求

---

## 技術スタック

| レイヤー | 技術 |
|----------|------|
| API | Hono + Cloudflare Workers |
| DB | Supabase (PostgreSQL) |
| AI/NLP | Claude Haiku |
| PDF | react-pdf/renderer |
| メール | Resend |
| Web | Next.js 14 + shadcn/ui |
| 認証 | Supabase Auth (LINE OAuth) |

---

## 収益モデル

| プラン | 月額 | 内容 |
|--------|------|------|
| Free | ¥0 | 月3件まで |
| Starter | ¥500 | 月10件 |
| Pro | ¥1,500 | 無制限 + 銀行連携 |

---

## 競合優位性

1. **完全会話型**: 「ABC商事に10万円送って」で完結
2. **LINE特化**: 日本のフリーランスが最も使うツール
3. **低コスト運用**: 月$10で1000ユーザー対応可能

---

## マイルストーン

| 期間 | 目標 |
|------|------|
| Week 1-3 | MVP完成 |
| Month 2 | 100人テストユーザー |
| Month 3 | 有料化開始 |
| Month 6 | 500有料ユーザー、MRR 50万円 |
| Month 12 | 1000有料ユーザー、MRR 150万円 |

---

## リンク

- ドメイン候補: billmo.app / billmo.jp / getbillmo.com
- GitHub: (TBD)
- LINE Developers: (TBD)
