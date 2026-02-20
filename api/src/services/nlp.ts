import Anthropic from '@anthropic-ai/sdk';

// Intent types for invoice bot
export type Intent =
  | 'create_invoice'
  | 'check_status'
  | 'send_invoice'
  | 'register_client'
  | 'copy_previous'
  | 'list_invoices'
  | 'help'
  | 'unknown';

// Extracted invoice data from natural language
export interface ExtractedInvoiceData {
  clientName?: string;
  items: {
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate?: number;
  }[];
  totalAmount?: number;
  dueDate?: string;
  notes?: string;
}

// Extracted client data
export interface ExtractedClientData {
  name: string;
  email?: string;
  aliases?: string[];
}

// NLP response
export interface NLPResponse {
  intent: Intent;
  confidence: number;
  invoiceData?: ExtractedInvoiceData;
  clientData?: ExtractedClientData;
  message: string;
  requiresConfirmation: boolean;
}

// Tool definitions for Claude
const tools: Anthropic.Tool[] = [
  {
    name: 'create_invoice',
    description: '請求書を作成します。取引先名、金額、明細などの情報を抽出します。',
    input_schema: {
      type: 'object' as const,
      properties: {
        client_name: {
          type: 'string',
          description: '取引先の名前（例: ABC商事、田中さん）',
        },
        items: {
          type: 'array',
          description: '請求明細の配列',
          items: {
            type: 'object',
            properties: {
              description: { type: 'string', description: '品目・サービス名' },
              quantity: { type: 'number', description: '数量' },
              unit_price: { type: 'number', description: '単価（税抜）' },
              tax_rate: { type: 'number', description: '税率（デフォルト10）' },
            },
            required: ['description', 'unit_price'],
          },
        },
        total_amount: {
          type: 'number',
          description: '合計金額（税抜）。明細がない場合に使用',
        },
        due_date: {
          type: 'string',
          description: '支払期限（YYYY-MM-DD形式）',
        },
        notes: {
          type: 'string',
          description: '備考',
        },
      },
      required: ['client_name'],
    },
  },
  {
    name: 'register_client',
    description: '新しい取引先を登録します。',
    input_schema: {
      type: 'object' as const,
      properties: {
        name: {
          type: 'string',
          description: '取引先の正式名称',
        },
        email: {
          type: 'string',
          description: '取引先のメールアドレス',
        },
        aliases: {
          type: 'array',
          items: { type: 'string' },
          description: '略称や別名（例: ABC, エービーシー）',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'check_status',
    description: '請求書のステータスを確認します。',
    input_schema: {
      type: 'object' as const,
      properties: {
        client_name: {
          type: 'string',
          description: '取引先名（指定がある場合）',
        },
        invoice_number: {
          type: 'string',
          description: '請求書番号（指定がある場合）',
        },
        status_filter: {
          type: 'string',
          enum: ['all', 'unpaid', 'overdue'],
          description: 'ステータスフィルター',
        },
      },
    },
  },
  {
    name: 'send_invoice',
    description: '請求書を送付します。',
    input_schema: {
      type: 'object' as const,
      properties: {
        invoice_id: {
          type: 'string',
          description: '請求書ID',
        },
        client_name: {
          type: 'string',
          description: '取引先名（IDがない場合）',
        },
      },
    },
  },
];

export class NLPService {
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async parseMessage(
    message: string,
    context?: { recentClients?: string[]; recentInvoices?: string[] }
  ): Promise<NLPResponse> {
    const systemPrompt = `あなたはBillmo（ビルモ）という請求書作成LINEボットのAIアシスタントです。
ユーザーからのメッセージを解析し、適切なツールを呼び出してください。

# ルール
- 日本語で応答してください
- 金額が「10万」「5万円」のように指定された場合、税抜金額として解釈してください
- 取引先名は略称でも認識してください
- 日付が「月末」「来月15日」などの場合、具体的な日付に変換してください
- 不明な情報がある場合は、確認メッセージを返してください

${context?.recentClients ? `# 登録済み取引先\n${context.recentClients.join(', ')}` : ''}

# 会話例
- 「ABC商事に10万送って」→ create_invoice（client_name: ABC商事, total_amount: 100000）
- 「今月の請求どうなってる？」→ check_status（status_filter: unpaid）
- 「田中工業を登録して」→ register_client（name: 田中工業）`;

    try {
      const response = await this.client.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1024,
        system: systemPrompt,
        tools,
        messages: [{ role: 'user', content: message }],
      });

      // Parse the response
      let intent: Intent = 'unknown';
      let invoiceData: ExtractedInvoiceData | undefined;
      let clientData: ExtractedClientData | undefined;
      let responseMessage = '';
      let requiresConfirmation = false;

      for (const block of response.content) {
        if (block.type === 'tool_use') {
          const toolName = block.name;
          const input = block.input as Record<string, unknown>;

          switch (toolName) {
            case 'create_invoice':
              intent = 'create_invoice';
              invoiceData = this.parseInvoiceInput(input);
              requiresConfirmation = true;
              responseMessage = this.formatInvoiceConfirmation(invoiceData);
              break;

            case 'register_client':
              intent = 'register_client';
              clientData = {
                name: input.name as string,
                email: input.email as string | undefined,
                aliases: input.aliases as string[] | undefined,
              };
              requiresConfirmation = true;
              responseMessage = `${clientData.name}様を取引先として登録しますか？`;
              break;

            case 'check_status':
              intent = 'check_status';
              responseMessage = '請求書のステータスを確認します。';
              break;

            case 'send_invoice':
              intent = 'send_invoice';
              requiresConfirmation = true;
              responseMessage = '請求書を送付しますか？';
              break;
          }
        } else if (block.type === 'text') {
          if (!responseMessage) {
            responseMessage = block.text;
          }
        }
      }

      // If no tool was called, check for help or unknown intent
      if (intent === 'unknown') {
        if (message.includes('ヘルプ') || message.includes('使い方') || message.includes('help')) {
          intent = 'help';
          responseMessage = this.getHelpMessage();
        } else {
          responseMessage = 'すみません、よく分かりませんでした。「ヘルプ」と送ると使い方を確認できます。';
        }
      }

      return {
        intent,
        confidence: response.stop_reason === 'tool_use' ? 0.9 : 0.6,
        invoiceData,
        clientData,
        message: responseMessage,
        requiresConfirmation,
      };
    } catch (error) {
      console.error('NLP error:', error);
      return {
        intent: 'unknown',
        confidence: 0,
        message: 'エラーが発生しました。もう一度お試しください。',
        requiresConfirmation: false,
      };
    }
  }

  private parseInvoiceInput(input: Record<string, unknown>): ExtractedInvoiceData {
    const items = (input.items as Array<Record<string, unknown>> | undefined) || [];

    return {
      clientName: input.client_name as string | undefined,
      items: items.map((item) => ({
        description: (item.description as string) || '業務委託費',
        quantity: (item.quantity as number) || 1,
        unitPrice: item.unit_price as number,
        taxRate: (item.tax_rate as number) || 10,
      })),
      totalAmount: input.total_amount as number | undefined,
      dueDate: input.due_date as string | undefined,
      notes: input.notes as string | undefined,
    };
  }

  private formatInvoiceConfirmation(data: ExtractedInvoiceData): string {
    const taxRate = 0.1;
    let subtotal = data.totalAmount || 0;

    if (data.items.length > 0) {
      subtotal = data.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    }

    const tax = Math.floor(subtotal * taxRate);
    const total = subtotal + tax;

    const dueDate = data.dueDate || this.getDefaultDueDate();

    return `${data.clientName}様への請求書ですね。

■ 請求内容
・金額: ¥${subtotal.toLocaleString()}（税込¥${total.toLocaleString()}）
・支払期限: ${dueDate}

よろしければ「作成」と送ってください。`;
  }

  private getDefaultDueDate(): string {
    const date = new Date();
    date.setMonth(date.getMonth() + 1);
    date.setDate(Math.min(date.getDate(), 28)); // Avoid month overflow
    return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
  }

  private getHelpMessage(): string {
    return `Billmoの使い方

📝 請求書作成
「ABC商事に10万送って」
「田中さんに5万円の請求書」

📊 ステータス確認
「今月の請求どうなってる？」
「未払いの請求書は？」

👤 取引先登録
「ABC商事を登録して」

📤 請求書送付
「さっきの請求書を送って」

お気軽にお試しください！`;
  }
}
