CREATE TABLE IF NOT EXISTS deals (
    id              SERIAL PRIMARY KEY,

    -- Bedrijf
    company         VARCHAR(255) NOT NULL,
    location        VARCHAR(255),
    region          VARCHAR(100),
    sector          VARCHAR(255),
    sector_detail   VARCHAR(255),
    company_size    VARCHAR(50),
    website         VARCHAR(500),

    -- Contact
    contact_name    VARCHAR(255),
    contact_function VARCHAR(255),
    contact_email   VARCHAR(255),
    contact_phone   VARCHAR(50),
    other_contacts  TEXT,

    -- Acquisitie-context
    ai_opportunity  TEXT,
    vacancy_signal  TEXT,
    pitch_line      TEXT,

    -- Pipeline
    status          VARCHAR(50) NOT NULL DEFAULT 'lead',
    priority        INTEGER DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
    expected_revenue DECIMAL(10,2),
    probability     INTEGER CHECK (probability BETWEEN 0 AND 100),
    source          VARCHAR(100),

    -- Follow-up
    follow_up_date  DATE,
    notes           TEXT,

    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activities (
    id          SERIAL PRIMARY KEY,
    deal_id     INTEGER NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    type        VARCHAR(50) NOT NULL,
    subject     VARCHAR(500),
    content     TEXT,
    date        TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deals_status ON deals(status);
CREATE INDEX IF NOT EXISTS idx_deals_region ON deals(region);
CREATE INDEX IF NOT EXISTS idx_deals_follow_up ON deals(follow_up_date);
CREATE INDEX IF NOT EXISTS idx_activities_deal_id ON activities(deal_id);
CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(date);
