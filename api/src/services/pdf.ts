/**
 * PDF Generation Service for Billmo Invoices
 *
 * Note: For Cloudflare Workers, we use a simplified HTML-to-PDF approach
 * or can integrate with external PDF services like PDFShift or similar.
 *
 * This implementation creates a well-formatted HTML invoice that can be
 * converted to PDF using a headless browser service or printed from the web UI.
 */

export interface InvoiceData {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;

  // Seller (user) info
  seller: {
    businessName: string;
    representativeName: string;
    postalCode?: string;
    address?: string;
    phone?: string;
    invoiceRegistrationNumber?: string; // T + 13 digits
    bankName?: string;
    bankBranch?: string;
    accountType?: string;
    accountNumber?: string;
    accountHolder?: string;
  };

  // Buyer (client) info
  buyer: {
    name: string;
    postalCode?: string;
    address?: string;
  };

  // Items
  items: {
    description: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    taxRate: number;
    amount: number;
  }[];

  // Totals
  subtotal: number;
  taxAmount: number;
  totalAmount: number;

  notes?: string;
}

export class PDFService {
  /**
   * Generate HTML invoice that can be converted to PDF
   */
  generateInvoiceHTML(data: InvoiceData): string {
    const styles = `
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif; font-size: 12px; line-height: 1.6; color: #333; }
        .invoice { max-width: 800px; margin: 0 auto; padding: 40px; }
        .header { display: flex; justify-content: space-between; margin-bottom: 40px; }
        .title { font-size: 28px; font-weight: bold; color: #1a1a1a; }
        .invoice-number { font-size: 14px; color: #666; margin-top: 8px; }
        .parties { display: flex; justify-content: space-between; margin-bottom: 40px; }
        .party { width: 45%; }
        .party-label { font-size: 11px; color: #666; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 1px; }
        .party-name { font-size: 18px; font-weight: bold; margin-bottom: 8px; }
        .party-details { font-size: 12px; color: #555; }
        .dates { display: flex; gap: 40px; margin-bottom: 40px; }
        .date-item { }
        .date-label { font-size: 11px; color: #666; }
        .date-value { font-size: 14px; font-weight: 500; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        th { background: #f5f5f5; padding: 12px; text-align: left; font-weight: 600; border-bottom: 2px solid #ddd; }
        td { padding: 12px; border-bottom: 1px solid #eee; }
        .text-right { text-align: right; }
        .totals { width: 300px; margin-left: auto; }
        .total-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
        .total-row.final { font-size: 18px; font-weight: bold; border-bottom: 2px solid #333; border-top: 2px solid #333; padding: 16px 0; }
        .bank-info { background: #f9f9f9; padding: 20px; border-radius: 8px; margin-top: 40px; }
        .bank-title { font-weight: bold; margin-bottom: 12px; }
        .bank-details { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .registration-number { font-size: 11px; color: #666; margin-top: 20px; }
        .notes { margin-top: 30px; padding: 20px; background: #fffbeb; border-left: 4px solid #f59e0b; }
        .notes-title { font-weight: bold; margin-bottom: 8px; }
      </style>
    `;

    const formatNumber = (n: number) => n.toLocaleString('ja-JP');
    const formatDate = (d: string) => {
      const date = new Date(d);
      return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
    };

    const itemsHTML = data.items.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${this.escapeHtml(item.description)}</td>
        <td class="text-right">${item.quantity}</td>
        <td>${item.unit}</td>
        <td class="text-right">¥${formatNumber(item.unitPrice)}</td>
        <td class="text-right">${item.taxRate}%</td>
        <td class="text-right">¥${formatNumber(item.amount)}</td>
      </tr>
    `).join('');

    const bankInfoHTML = data.seller.bankName ? `
      <div class="bank-info">
        <div class="bank-title">お振込先</div>
        <div class="bank-details">
          <div>金融機関: ${this.escapeHtml(data.seller.bankName)}</div>
          <div>支店: ${this.escapeHtml(data.seller.bankBranch || '')}</div>
          <div>口座種別: ${this.escapeHtml(data.seller.accountType || '普通')}</div>
          <div>口座番号: ${this.escapeHtml(data.seller.accountNumber || '')}</div>
          <div>口座名義: ${this.escapeHtml(data.seller.accountHolder || '')}</div>
        </div>
      </div>
    ` : '';

    const registrationHTML = data.seller.invoiceRegistrationNumber ? `
      <div class="registration-number">
        適格請求書発行事業者登録番号: ${this.escapeHtml(data.seller.invoiceRegistrationNumber)}
      </div>
    ` : '';

    const notesHTML = data.notes ? `
      <div class="notes">
        <div class="notes-title">備考</div>
        <div>${this.escapeHtml(data.notes)}</div>
      </div>
    ` : '';

    return `
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>請求書 ${data.invoiceNumber}</title>
  ${styles}
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div>
        <div class="title">請求書</div>
        <div class="invoice-number">No. ${this.escapeHtml(data.invoiceNumber)}</div>
      </div>
    </div>

    <div class="parties">
      <div class="party">
        <div class="party-label">請求先</div>
        <div class="party-name">${this.escapeHtml(data.buyer.name)} 御中</div>
        <div class="party-details">
          ${data.buyer.postalCode ? `〒${this.escapeHtml(data.buyer.postalCode)}<br>` : ''}
          ${data.buyer.address ? this.escapeHtml(data.buyer.address) : ''}
        </div>
      </div>
      <div class="party">
        <div class="party-label">請求元</div>
        <div class="party-name">${this.escapeHtml(data.seller.businessName)}</div>
        <div class="party-details">
          ${data.seller.representativeName}<br>
          ${data.seller.postalCode ? `〒${this.escapeHtml(data.seller.postalCode)}<br>` : ''}
          ${data.seller.address ? `${this.escapeHtml(data.seller.address)}<br>` : ''}
          ${data.seller.phone ? `TEL: ${this.escapeHtml(data.seller.phone)}` : ''}
        </div>
        ${registrationHTML}
      </div>
    </div>

    <div class="dates">
      <div class="date-item">
        <div class="date-label">発行日</div>
        <div class="date-value">${formatDate(data.issueDate)}</div>
      </div>
      <div class="date-item">
        <div class="date-label">お支払期限</div>
        <div class="date-value">${formatDate(data.dueDate)}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width: 40px;">No.</th>
          <th>品目・サービス</th>
          <th style="width: 60px;" class="text-right">数量</th>
          <th style="width: 50px;">単位</th>
          <th style="width: 100px;" class="text-right">単価</th>
          <th style="width: 60px;" class="text-right">税率</th>
          <th style="width: 120px;" class="text-right">金額</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
      </tbody>
    </table>

    <div class="totals">
      <div class="total-row">
        <span>小計（税抜）</span>
        <span>¥${formatNumber(data.subtotal)}</span>
      </div>
      <div class="total-row">
        <span>消費税</span>
        <span>¥${formatNumber(data.taxAmount)}</span>
      </div>
      <div class="total-row final">
        <span>合計</span>
        <span>¥${formatNumber(data.totalAmount)}</span>
      </div>
    </div>

    ${bankInfoHTML}
    ${notesHTML}
  </div>
</body>
</html>
    `;
  }

  /**
   * Generate invoice number in format INV-YYYY-NNNN
   */
  generateInvoiceNumber(sequence: number): string {
    const year = new Date().getFullYear();
    const paddedSequence = String(sequence).padStart(4, '0');
    return `INV-${year}-${paddedSequence}`;
  }

  /**
   * Calculate invoice totals
   */
  calculateTotals(items: { unitPrice: number; quantity: number; taxRate: number }[]): {
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
  } {
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    // Group by tax rate and calculate
    const taxByRate = items.reduce((acc, item) => {
      const amount = item.unitPrice * item.quantity;
      const rate = item.taxRate / 100;
      acc[item.taxRate] = (acc[item.taxRate] || 0) + Math.floor(amount * rate);
      return acc;
    }, {} as Record<number, number>);

    const taxAmount = Object.values(taxByRate).reduce((sum, tax) => sum + tax, 0);
    const totalAmount = subtotal + taxAmount;

    return { subtotal, taxAmount, totalAmount };
  }

  private escapeHtml(text: string): string {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
  }
}
