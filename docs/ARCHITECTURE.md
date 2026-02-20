# Billmo 技術アーキテクチャ

## システム構成図

```
┌─────────────────────────────────────────────────────────────┐
│                        ユーザー層                            │
├─────────────────────────────────────────────────────────────┤
│   ┌──────────┐      ┌──────────┐      ┌──────────┐         │
│   │ LINE App │      │Slack App │      │ Web管理  │         │
│   └────┬─────┘      └────┬─────┘      └────┬─────┘         │
└────────┼─────────────────┼─────────────────┼────────────────┘
         │                 │                 │
         ▼                 ▼                 ▼
┌─────────────────────────────────────────────────────────────┐
│                     API Gateway層                            │
│              Cloudflare Workers + Hono                       │
└────────────────────────────┬────────────────────────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         ▼                   ▼                   ▼
┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│  NLP Service   │  │ Invoice Engine │  │ PDF Generator  │
│  (Claude API)  │  │   (Hono TS)    │  │  (React-PDF)   │
└────────────────┘  └────────────────┘  └────────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         ▼                   ▼                   ▼
┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│   Supabase     │  │ Cloudflare R2  │  │ Upstash Redis  │
│  (PostgreSQL)  │  │  (PDF Storage) │  │   (Cache)      │
└────────────────┘  └────────────────┘  └────────────────┘
```

---

## データモデル

### users
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email TEXT UNIQUE,
    line_user_id TEXT UNIQUE,
    business_name TEXT NOT NULL,
    representative_name TEXT NOT NULL,
    invoice_registration_number TEXT,  -- T + 13桁
    bank_name TEXT,
    bank_branch TEXT,
    account_type TEXT,
    account_number TEXT,
    account_holder TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### clients
```sql
CREATE TABLE clients (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    name TEXT NOT NULL,
    email TEXT,
    default_payment_terms INTEGER DEFAULT 30,
    aliases TEXT[],  -- 自然言語認識用
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### invoices
```sql
CREATE TABLE invoices (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    client_id UUID REFERENCES clients(id),
    invoice_number TEXT NOT NULL,
    issue_date DATE DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    subtotal_10 DECIMAL(12,2),
    subtotal_8 DECIMAL(12,2),
    tax_10 DECIMAL(12,2),
    tax_8 DECIMAL(12,2),
    total_amount DECIMAL(12,2) NOT NULL,
    status TEXT DEFAULT 'draft',
    pdf_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### invoice_items
```sql
CREATE TABLE invoice_items (
    id UUID PRIMARY KEY,
    invoice_id UUID REFERENCES invoices(id),
    description TEXT NOT NULL,
    quantity DECIMAL(10,2) DEFAULT 1,
    unit TEXT DEFAULT '式',
    unit_price DECIMAL(12,2) NOT NULL,
    tax_rate DECIMAL(5,2) DEFAULT 10.0,
    amount DECIMAL(12,2) NOT NULL
);
```

---

## NLP設計

### 意図分類
```typescript
type Intent =
  | 'create_invoice'   // 請求書作成
  | 'check_status'     // ステータス確認
  | 'send_invoice'     // 請求書送付
  | 'register_client'  // 取引先登録
  | 'copy_previous'    // 前回コピー
  | 'unknown';
```

### Claude Tool Use
```typescript
const tools = [
  {
    name: "create_invoice",
    input_schema: {
      type: "object",
      properties: {
        client_name: { type: "string" },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              description: { type: "string" },
              quantity: { type: "number" },
              unit_price: { type: "number" }
            }
          }
        },
        due_date: { type: "string" }
      }
    }
  }
];
```

---

## 会話フロー例

```
ユーザー: ABC商事に10万送って

Bot: ABC商事様への請求書ですね。

     ■ 請求内容
     ・金額: ¥100,000（税込¥110,000）
     ・支払期限: 2024/02/15

     [作成する] [金額を変更] [明細を追加]

ユーザー: 作成する

Bot: 請求書を作成しました！
     請求書番号: INV-2024-0012

     [今すぐ送付] [PDFを確認]
```

---

## コスト試算

### 〜1000ユーザー
| サービス | 月額 |
|----------|------|
| Cloudflare Workers | $0 |
| Supabase | $0 |
| Vercel | $0 |
| Resend | $0 |
| Claude API | ~$10 |
| **合計** | **~$10** |

### 〜10000ユーザー
| サービス | 月額 |
|----------|------|
| Supabase Pro | $25 |
| Vercel Pro | $20 |
| Resend Pro | $20 |
| Claude API | $50 |
| **合計** | **~$115** |
