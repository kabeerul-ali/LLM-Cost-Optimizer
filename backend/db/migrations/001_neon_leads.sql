CREATE TABLE IF NOT EXISTS public.public_reports (
  public_report_id varchar(32) PRIMARY KEY CHECK (public_report_id ~ '^[A-Za-z0-9_-]{32}$'),
  report jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY,
  name varchar(100) NOT NULL,
  email varchar(254) NOT NULL,
  email_hash char(64) NOT NULL,
  report_fingerprint char(64) NOT NULL,
  company varchar(120) NOT NULL DEFAULT '',
  role varchar(100) NOT NULL DEFAULT '',
  monthly_spend_band varchar(20) NOT NULL DEFAULT '',
  request_meterline_call boolean NOT NULL DEFAULT false,
  price_drop_alerts boolean NOT NULL DEFAULT false,
  public_report_id varchar(32) NOT NULL UNIQUE REFERENCES public.public_reports(public_report_id),
  status varchar(30) NOT NULL DEFAULT 'captured',
  email_status varchar(30) NOT NULL DEFAULT 'pending',
  email_message_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  source varchar(50) NOT NULL DEFAULT 'cost-optimizer',
  CONSTRAINT leads_email_report_unique UNIQUE (email_hash, report_fingerprint)
);
