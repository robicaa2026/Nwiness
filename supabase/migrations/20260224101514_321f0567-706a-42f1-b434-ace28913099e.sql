
CREATE TABLE public.tender_prerequisites (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tender_id UUID NOT NULL REFERENCES public.tenders(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  clause_reference TEXT,
  prerequisite_type TEXT NOT NULL DEFAULT 'מינהלי',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.tender_prerequisites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read tender_prerequisites" ON public.tender_prerequisites FOR SELECT USING (true);
CREATE POLICY "Allow public insert tender_prerequisites" ON public.tender_prerequisites FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update tender_prerequisites" ON public.tender_prerequisites FOR UPDATE USING (true);
CREATE POLICY "Allow public delete tender_prerequisites" ON public.tender_prerequisites FOR DELETE USING (true);
