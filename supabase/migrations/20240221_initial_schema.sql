-- Billmo Invoice Automation LINE Bot Database Schema
-- Created: 2026-02-21

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For fuzzy text search

-- ============================================================================
-- TABLES
-- ============================================================================

-- 1. Users (Business owners using the service)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE,
    line_user_id TEXT UNIQUE NOT NULL,
    business_name TEXT NOT NULL,
    representative_name TEXT NOT NULL,
    postal_code TEXT,
    address TEXT,
    phone TEXT,
    invoice_registration_number TEXT, -- T + 13 digits for Japanese qualified invoice system
    bank_name TEXT,
    bank_branch TEXT,
    account_type TEXT CHECK (account_type IN ('普通', '当座')),
    account_number TEXT,
    account_holder TEXT,
    plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'starter', 'pro')),
    monthly_invoice_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Clients (Customer/client companies)
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT,
    postal_code TEXT,
    address TEXT,
    default_payment_terms INTEGER DEFAULT 30, -- Days until payment due
    aliases TEXT[], -- For NLP recognition like "ABC", "ABC商事"
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Invoices
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    invoice_number TEXT NOT NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'overdue')),
    pdf_url TEXT,
    sent_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, invoice_number)
);

-- 4. Invoice Items
CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity DECIMAL(10,2) DEFAULT 1 CHECK (quantity > 0),
    unit TEXT DEFAULT '式',
    unit_price DECIMAL(12,2) NOT NULL CHECK (unit_price >= 0),
    tax_rate DECIMAL(5,2) DEFAULT 10.0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
    amount DECIMAL(12,2) NOT NULL CHECK (amount >= 0),
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Conversation History (for LINE Bot context)
CREATE TABLE conversation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    line_message_id TEXT,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    intent TEXT CHECK (intent IN ('create_invoice', 'check_status', 'send_invoice', 'register_client', 'update_profile', 'unknown')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Users indexes
CREATE INDEX idx_users_line_user_id ON users(line_user_id);
CREATE INDEX idx_users_email ON users(email);

-- Clients indexes
CREATE INDEX idx_clients_user_id ON clients(user_id);
CREATE INDEX idx_clients_name_trgm ON clients USING gin(name gin_trgm_ops); -- Fuzzy search
CREATE INDEX idx_clients_aliases ON clients USING gin(aliases); -- Array search

-- Invoices indexes
CREATE INDEX idx_invoices_user_id ON invoices(user_id);
CREATE INDEX idx_invoices_client_id ON invoices(client_id);
CREATE INDEX idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_issue_date ON invoices(issue_date DESC);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
CREATE INDEX idx_invoices_user_status ON invoices(user_id, status); -- Compound index for common queries

-- Invoice items indexes
CREATE INDEX idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX idx_invoice_items_sort_order ON invoice_items(invoice_id, sort_order);

-- Conversation history indexes
CREATE INDEX idx_conversation_user_id ON conversation_history(user_id);
CREATE INDEX idx_conversation_created_at ON conversation_history(created_at DESC);
CREATE INDEX idx_conversation_user_created ON conversation_history(user_id, created_at DESC);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to generate invoice numbers (INV-YYYY-NNNN format)
CREATE OR REPLACE FUNCTION generate_invoice_number(p_user_id UUID)
RETURNS TEXT AS $$
DECLARE
    v_year TEXT;
    v_sequence INTEGER;
    v_invoice_number TEXT;
BEGIN
    v_year := TO_CHAR(CURRENT_DATE, 'YYYY');

    -- Get the next sequence number for this user and year
    SELECT COALESCE(MAX(
        CASE
            WHEN invoice_number ~ ('^INV-' || v_year || '-[0-9]+$')
            THEN CAST(SUBSTRING(invoice_number FROM '\d+$') AS INTEGER)
            ELSE 0
        END
    ), 0) + 1
    INTO v_sequence
    FROM invoices
    WHERE user_id = p_user_id
    AND invoice_number LIKE 'INV-' || v_year || '-%';

    -- Format as INV-YYYY-NNNN (zero-padded 4 digits)
    v_invoice_number := 'INV-' || v_year || '-' || LPAD(v_sequence::TEXT, 4, '0');

    RETURN v_invoice_number;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate invoice totals
CREATE OR REPLACE FUNCTION calculate_invoice_totals(p_invoice_id UUID)
RETURNS VOID AS $$
DECLARE
    v_subtotal DECIMAL(12,2);
    v_tax_amount DECIMAL(12,2);
    v_total_amount DECIMAL(12,2);
BEGIN
    -- Calculate subtotal and tax from items
    SELECT
        COALESCE(SUM(amount), 0),
        COALESCE(SUM(amount * tax_rate / 100), 0)
    INTO v_subtotal, v_tax_amount
    FROM invoice_items
    WHERE invoice_id = p_invoice_id;

    v_total_amount := v_subtotal + v_tax_amount;

    -- Update invoice
    UPDATE invoices
    SET
        subtotal = v_subtotal,
        tax_amount = v_tax_amount,
        total_amount = v_total_amount,
        updated_at = NOW()
    WHERE id = p_invoice_id;
END;
$$ LANGUAGE plpgsql;

-- Function to check and update overdue invoices
CREATE OR REPLACE FUNCTION update_overdue_invoices()
RETURNS INTEGER AS $$
DECLARE
    v_updated_count INTEGER;
BEGIN
    UPDATE invoices
    SET status = 'overdue'
    WHERE status = 'sent'
    AND due_date < CURRENT_DATE
    AND paid_at IS NULL;

    GET DIAGNOSTICS v_updated_count = ROW_COUNT;

    RETURN v_updated_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Updated_at triggers
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at
    BEFORE UPDATE ON clients
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at
    BEFORE UPDATE ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Auto-calculate invoice totals when items change
CREATE OR REPLACE FUNCTION trigger_recalculate_invoice_totals()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'DELETE') THEN
        PERFORM calculate_invoice_totals(OLD.invoice_id);
    ELSE
        PERFORM calculate_invoice_totals(NEW.invoice_id);
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER recalculate_invoice_totals
    AFTER INSERT OR UPDATE OR DELETE ON invoice_items
    FOR EACH ROW
    EXECUTE FUNCTION trigger_recalculate_invoice_totals();

-- Auto-generate invoice number if not provided
CREATE OR REPLACE FUNCTION trigger_generate_invoice_number()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
        NEW.invoice_number := generate_invoice_number(NEW.user_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER generate_invoice_number_trigger
    BEFORE INSERT ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION trigger_generate_invoice_number();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_history ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own profile"
    ON users FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON users FOR UPDATE
    USING (auth.uid() = id);

-- Clients policies
CREATE POLICY "Users can view own clients"
    ON clients FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own clients"
    ON clients FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own clients"
    ON clients FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own clients"
    ON clients FOR DELETE
    USING (auth.uid() = user_id);

-- Invoices policies
CREATE POLICY "Users can view own invoices"
    ON invoices FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own invoices"
    ON invoices FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own invoices"
    ON invoices FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own invoices"
    ON invoices FOR DELETE
    USING (auth.uid() = user_id);

-- Invoice items policies
CREATE POLICY "Users can view own invoice items"
    ON invoice_items FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM invoices
            WHERE invoices.id = invoice_items.invoice_id
            AND invoices.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert own invoice items"
    ON invoice_items FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM invoices
            WHERE invoices.id = invoice_items.invoice_id
            AND invoices.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own invoice items"
    ON invoice_items FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM invoices
            WHERE invoices.id = invoice_items.invoice_id
            AND invoices.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete own invoice items"
    ON invoice_items FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM invoices
            WHERE invoices.id = invoice_items.invoice_id
            AND invoices.user_id = auth.uid()
        )
    );

-- Conversation history policies
CREATE POLICY "Users can view own conversation history"
    ON conversation_history FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own conversation history"
    ON conversation_history FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Service role policy (for backend operations)
CREATE POLICY "Service role has full access to all tables"
    ON users FOR ALL
    USING (auth.jwt()->>'role' = 'service_role');

CREATE POLICY "Service role has full access to clients"
    ON clients FOR ALL
    USING (auth.jwt()->>'role' = 'service_role');

CREATE POLICY "Service role has full access to invoices"
    ON invoices FOR ALL
    USING (auth.jwt()->>'role' = 'service_role');

CREATE POLICY "Service role has full access to invoice items"
    ON invoice_items FOR ALL
    USING (auth.jwt()->>'role' = 'service_role');

CREATE POLICY "Service role has full access to conversation history"
    ON conversation_history FOR ALL
    USING (auth.jwt()->>'role' = 'service_role');

-- ============================================================================
-- HELPER VIEWS
-- ============================================================================

-- View for invoice summary with client info
CREATE OR REPLACE VIEW invoice_summary AS
SELECT
    i.id,
    i.user_id,
    i.invoice_number,
    i.issue_date,
    i.due_date,
    i.total_amount,
    i.status,
    i.sent_at,
    i.paid_at,
    c.name AS client_name,
    c.email AS client_email,
    CASE
        WHEN i.status = 'paid' THEN 'paid'
        WHEN i.status = 'sent' AND i.due_date < CURRENT_DATE THEN 'overdue'
        ELSE i.status
    END AS computed_status
FROM invoices i
JOIN clients c ON i.client_id = c.id;

-- View for monthly invoice statistics
CREATE OR REPLACE VIEW monthly_invoice_stats AS
SELECT
    user_id,
    DATE_TRUNC('month', issue_date) AS month,
    COUNT(*) AS invoice_count,
    SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_count,
    SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) AS sent_count,
    SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) AS overdue_count,
    SUM(total_amount) AS total_amount,
    SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) AS paid_amount,
    SUM(CASE WHEN status IN ('sent', 'overdue') THEN total_amount ELSE 0 END) AS outstanding_amount
FROM invoices
GROUP BY user_id, DATE_TRUNC('month', issue_date);

-- ============================================================================
-- INITIAL DATA / SEED (Optional)
-- ============================================================================

-- You can add seed data here if needed
-- Example:
-- INSERT INTO users (line_user_id, business_name, representative_name)
-- VALUES ('test_line_user', 'テスト商事株式会社', '山田太郎');

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE users IS 'Business owners using Billmo service';
COMMENT ON TABLE clients IS 'Customer/client companies of business owners';
COMMENT ON TABLE invoices IS 'Generated invoices';
COMMENT ON TABLE invoice_items IS 'Line items for each invoice';
COMMENT ON TABLE conversation_history IS 'LINE Bot conversation context for NLP';

COMMENT ON COLUMN users.invoice_registration_number IS 'Japanese qualified invoice registration number (T + 13 digits)';
COMMENT ON COLUMN users.monthly_invoice_count IS 'Number of invoices created this month (for plan limits)';
COMMENT ON COLUMN clients.aliases IS 'Alternative names for NLP recognition';
COMMENT ON COLUMN invoices.invoice_number IS 'Auto-generated format: INV-YYYY-NNNN';
COMMENT ON COLUMN invoice_items.unit IS 'Unit of measurement (式, 時間, 個, etc.)';
