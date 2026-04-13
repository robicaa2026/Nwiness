
ALTER TABLE public.org_structure 
  ADD COLUMN IF NOT EXISTS manager text,
  ADD COLUMN IF NOT EXISTS legal_advisor text,
  ADD COLUMN IF NOT EXISTS finance_manager text,
  ADD COLUMN IF NOT EXISTS cto text,
  ADD COLUMN IF NOT EXISTS deputy_ceo text;
