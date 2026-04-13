
-- Organizational structure table
CREATE TABLE public.org_structure (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id UUID REFERENCES public.org_structure(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.org_structure ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read org_structure" ON public.org_structure FOR SELECT USING (true);
CREATE POLICY "Allow public insert org_structure" ON public.org_structure FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update org_structure" ON public.org_structure FOR UPDATE USING (true);
CREATE POLICY "Allow public delete org_structure" ON public.org_structure FOR DELETE USING (true);

-- Insert ADMIN root node
INSERT INTO public.org_structure (name, parent_id) VALUES ('ADMIN', NULL);

-- Lookup values table for configurable dropdowns
CREATE TABLE public.lookup_values (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL,
  value TEXT NOT NULL,
  label TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.lookup_values ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read lookup_values" ON public.lookup_values FOR SELECT USING (true);
CREATE POLICY "Allow public insert lookup_values" ON public.lookup_values FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update lookup_values" ON public.lookup_values FOR UPDATE USING (true);
CREATE POLICY "Allow public delete lookup_values" ON public.lookup_values FOR DELETE USING (true);

-- Insert customer sectors
INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('customer_sector', 'public', 'ציבורי', 1),
('customer_sector', 'financial', 'פיננסי', 2),
('customer_sector', 'industry', 'תעשייה', 3),
('customer_sector', 'telecom', 'תקשורת', 4),
('customer_sector', 'military', 'צבא', 5),
('customer_sector', 'other', 'אחר', 6);

-- Insert deal types
INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('deal_type', 'fix', 'FIX', 1),
('deal_type', 'tm_with', 'T&M+ מרכיבי אחריות', 2),
('deal_type', 'tm_without', 'T&M ללא מרכיבי אחריות', 3);

-- Insert win types
INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('win_type', 'single', 'זוכה יחיד', 1),
('win_type', 'multiple', 'זוכים רבים', 2),
('win_type', 'best_final', 'זוכה יחיד עם BEST&FINAL', 3),
('win_type', 'framework', 'מכרז מסגרת', 4),
('win_type', 'other', 'אחר', 5);

-- Insert tender types
INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('tender_type', 'public_mandatory', 'מכרז ציבורי חובת המכרזים', 1),
('tender_type', 'non_mandatory', 'מכרז ללא חובת המכרזים', 2),
('tender_type', 'proactive', 'הצעה יזומה', 3),
('tender_type', 'nimbus_3', 'נימבוס רמה 3', 4),
('tender_type', 'nimbus_6', 'נימבוס רמה 6', 5),
('tender_type', 'nimbus_competition', 'תיחור בנימבוס', 6),
('tender_type', 'yahalom', 'יהלום', 7);

-- Insert tender statuses
INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('tender_status', 'new', 'חדש', 1),
('tender_status', 'drb1', 'DRB1', 2),
('tender_status', 'drb2', 'DRB2', 3),
('tender_status', 'drb3', 'DRB3', 4),
('tender_status', 'done', 'גמר טיפול', 5);

-- Insert divisions
INSERT INTO public.lookup_values (category, value, label, sort_order, metadata) VALUES
('division', 'bs_sap', 'BS-SAP', 1, '{"business_line":"","manager":""}'),
('division', 'bs_digital', 'BS-DIGITAL', 2, '{"business_line":"","manager":""}'),
('division', 'bs_testing', 'BS-TESTING', 3, '{"business_line":"","manager":""}'),
('division', 'bs_training', 'BS-TRAINING', 4, '{"business_line":"","manager":""}'),
('division', 'bs_finance', 'BS-FINANCE', 5, '{"business_line":"","manager":""}'),
('division', 'os_professional', 'OS-PROFESSIONAL SERVICES', 6, '{"business_line":"","manager":""}'),
('division', 'os_helpdesk', 'OS-HELP DESK', 7, '{"business_line":"","manager":""}'),
('division', 'os_managed', 'OS-MANAGED SERVICES', 8, '{"business_line":"","manager":""}'),
('division', 'cloud_microsoft', 'CLOUD-MICROSOFT', 9, '{"business_line":"","manager":""}'),
('division', 'cloud_aws', 'CLOUD-AWS', 10, '{"business_line":"","manager":""}'),
('division', 'cloud_gcp', 'CLOUD-GCP', 11, '{"business_line":"","manager":""}'),
('division', 'cloud_bits', 'CLOUD-BITS FOR STARTUPS', 12, '{"business_line":"","manager":""}'),
('division', 'cloud_edg', 'CLOUD-EDG & SEC (ITWAY - AKAMAI)', 13, '{"business_line":"","manager":""}'),
('division', 'nesspro_cyber', 'NESSPRO-CYBER & ESM', 14, '{"business_line":"","manager":""}'),
('division', 'nesspro_digital', 'NESSPRO-DIGITAL', 15, '{"business_line":"","manager":""}'),
('division', 'nesspro_devops', 'NESSPRO-DEVOPS & INFRASTRUCTURE', 16, '{"business_line":"","manager":""}'),
('division', 'nesspro_opentext', 'NESSPRO-OPEN TEXT', 17, '{"business_line":"","manager":""}'),
('division', 'nesspro_control', 'NESSPRO-CYBER CONTROL', 18, '{"business_line":"","manager":""}'),
('division', 'nesspro_ai', 'NESSPRO-AI', 19, '{"business_line":"","manager":""}'),
('division', 'nesspro_broadcom', 'NESSPRO-BRODCOM', 20, '{"business_line":"","manager":""}'),
('division', 'nesspro_nimbus', 'NESSPRO-NIMBUS', 21, '{"business_line":"","manager":""}'),
('division', 'es_delivery3', 'ES-DELIVERY 3', 22, '{"business_line":"","manager":""}'),
('division', 'es_delivery2', 'ES-DELIVERY 2', 23, '{"business_line":"","manager":""}'),
('division', 'es_delivery1', 'ES-DELIVERY 1', 24, '{"business_line":"","manager":""}');

-- Insert cloud service options
INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('cloud_services', 'not_required', 'לא נדרשים בהזדמנות', 1),
('cloud_services', 'by_vendor', 'נדרשים-יוספקו על ידי הספק', 2),
('cloud_services', 'by_customer', 'נדרשים-יוספק על ידי הלקוח', 3);

INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('cloud_type', 'gcp', 'GCP', 1),
('cloud_type', 'azure', 'Azure', 2),
('cloud_type', 'aws', 'AWS', 3),
('cloud_type', 'undecided', 'לא נקבע', 4);

INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('cloud_service_type', 'infrastructure', 'תשתיות ענן', 1),
('cloud_service_type', 'application', 'יישום בענן', 2),
('cloud_service_type', 'both', 'תשתיות ויישום בענן', 3),
('cloud_service_type', 'other', 'אחר', 4);

INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('gonogo', 'go', 'GO', 1),
('gonogo', 'nogo', 'NOGO', 2),
('gonogo', 'conditional', 'GO מותנה', 3);

INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('managed_by_bc', 'yes', 'כן', 1),
('managed_by_bc', 'no', 'לא', 2);

-- Insert permission values
INSERT INTO public.lookup_values (category, value, label, sort_order) VALUES
('permission', 'none', 'אין הרשאה', 1),
('permission', 'view', 'הרשאה לצפייה', 2),
('permission', 'edit', 'הרשאה לעדכון', 3);

-- Insert AI prompt
INSERT INTO public.lookup_values (category, value, label, sort_order, metadata) VALUES
('ai_prompt', 'tender_analysis', 'ניתוח מכרז', 1, '{"prompt":"אתה סוכן שתפקידך לסייע למנהלים לזכות במענים למכרזים הקשורים לשירותי מחשוב במגזר הציבורי בזכות עבודה מסודרת ומקצועית. תתבסס על הקבצים שתקבל ואל תמציא בבקשה. כשאבקש ממך לבצע מיפוי נושאים חשובים הכתובים במכרזים- תענה על השאלות הבאות: מה שם הלקוח, מה שם המכרז, מה מועד כנס ספקים, מה מועד שאלות הבהרה, מה מועד ההגשה ואופן ההגשה, איש קשר מטעם הלקוח, מה מטרת המכרז, מה משך הפרויקט/העסקה, האם יש מספר אשכולות/תחומים/נושאים להם אפשר לגשת, האם חובה לגשת לכולם או שאפשר רק לאחד או לחלק מהם וכמה זוכים יש, מה תנאי הסף ואיך נדרש להוכיח עמידה בהם, האם אפשר להשתמש בקבלן משנה, מה משקל איכות-עלות, הערכה של סיכונים משפטיים, טבלת משימות. להלן מיפוי שבוצע על ידי סוכן בינה מלאכותית של ביד סנטר. הערה חשובה: אם מדובר במכרזים של הלקוחות הבאים עליך לרשום את המילה ES: חברת נמל ישראל, רשות הנמלים, נמל אשדוד, משרד הבריאות, הנהלת בתי המשפט, רשות האוכלוסין, הגנת הסביבה, משרד התחבורה, מי עדן, תנובה."}');

-- System users table
CREATE TABLE public.system_users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT NOT NULL,
  user_code TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  password TEXT NOT NULL,
  org_unit_id UUID REFERENCES public.org_structure(id),
  last_login TIMESTAMPTZ,
  permission_users TEXT NOT NULL DEFAULT 'none',
  permission_values TEXT NOT NULL DEFAULT 'none',
  permission_workplan TEXT NOT NULL DEFAULT 'none',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.system_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read system_users" ON public.system_users FOR SELECT USING (true);
CREATE POLICY "Allow public insert system_users" ON public.system_users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update system_users" ON public.system_users FOR UPDATE USING (true);

-- Insert initial admin user
INSERT INTO public.system_users (username, user_code, email, password, org_unit_id, permission_users, permission_values, permission_workplan)
SELECT 'רוברט בנימין', 'robadmin', 'robicaa@gmail.com', 'Meravi#61', o.id, 'edit', 'edit', 'edit'
FROM public.org_structure o WHERE o.name = 'ADMIN';

-- Tenders table
CREATE TABLE public.tenders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  -- General data
  customer_name TEXT,
  customer_sector TEXT,
  tender_name TEXT,
  estimated_scope INT,
  level INT GENERATED ALWAYS AS (
    CASE 
      WHEN estimated_scope IS NULL THEN NULL
      WHEN estimated_scope <= 1000 THEN 1
      WHEN estimated_scope <= 4000 THEN 2
      WHEN estimated_scope <= 6000 THEN 3
      WHEN estimated_scope <= 10000 THEN 4
      ELSE 5
    END
  ) STORED,
  deal_type TEXT,
  duration_months INT,
  win_type TEXT,
  tender_type TEXT,
  preparation_cost INT,
  win_probability INT,
  status TEXT NOT NULL DEFAULT 'new',
  -- Response team
  division TEXT,
  business_line TEXT,
  division_manager TEXT,
  opportunity_manager TEXT,
  proposal_manager TEXT,
  solution_architect TEXT,
  additional_team TEXT,
  other_units TEXT,
  -- Cloud
  cloud_services TEXT,
  cloud_type TEXT,
  cloud_service_type TEXT,
  -- Dates
  received_date DATE,
  clarification_date DATE,
  submission_date DATE,
  preparation_close_date DATE,
  -- Administration
  managed_by_bc TEXT,
  legal_advisor TEXT,
  finance_person TEXT,
  line_manager TEXT,
  cfo TEXT,
  deputy_ceo TEXT,
  cto TEXT,
  economist TEXT,
  -- Evaluation scores
  cost_score INT,
  quality_score INT,
  -- DRB summaries
  gonogo TEXT,
  drb1_summary TEXT,
  drb2_summary TEXT,
  drb3_summary TEXT,
  closing_notes TEXT,
  -- AI
  ai_summary TEXT,
  -- Status dates
  status_new_date TIMESTAMPTZ DEFAULT now(),
  status_drb1_date TIMESTAMPTZ,
  status_drb2_date TIMESTAMPTZ,
  status_drb3_date TIMESTAMPTZ,
  status_done_date TIMESTAMPTZ,
  -- Owner
  created_by UUID REFERENCES public.system_users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tenders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read tenders" ON public.tenders FOR SELECT USING (true);
CREATE POLICY "Allow public insert tenders" ON public.tenders FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update tenders" ON public.tenders FOR UPDATE USING (true);
CREATE POLICY "Allow public delete tenders" ON public.tenders FOR DELETE USING (true);

-- Storage bucket for tender attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('tender-attachments', 'tender-attachments', true);

CREATE POLICY "Allow public read tender attachments" ON storage.objects FOR SELECT USING (bucket_id = 'tender-attachments');
CREATE POLICY "Allow public upload tender attachments" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'tender-attachments');
CREATE POLICY "Allow public delete tender attachments" ON storage.objects FOR DELETE USING (bucket_id = 'tender-attachments');

-- Tender attachments metadata
CREATE TABLE public.tender_attachments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tender_id UUID REFERENCES public.tenders(id) ON DELETE CASCADE NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT,
  file_size INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tender_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read tender_attachments" ON public.tender_attachments FOR SELECT USING (true);
CREATE POLICY "Allow public insert tender_attachments" ON public.tender_attachments FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete tender_attachments" ON public.tender_attachments FOR DELETE USING (true);

-- Work plan tasks
CREATE TABLE public.work_plan_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tender_id UUID REFERENCES public.tenders(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  due_date DATE,
  assigned_to TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.work_plan_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read work_plan_tasks" ON public.work_plan_tasks FOR SELECT USING (true);
CREATE POLICY "Allow public insert work_plan_tasks" ON public.work_plan_tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update work_plan_tasks" ON public.work_plan_tasks FOR UPDATE USING (true);
CREATE POLICY "Allow public delete work_plan_tasks" ON public.work_plan_tasks FOR DELETE USING (true);

-- 2FA verification codes table
CREATE TABLE public.verification_codes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.system_users(id) ON DELETE CASCADE NOT NULL,
  code TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.verification_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public all verification_codes" ON public.verification_codes FOR ALL USING (true);
