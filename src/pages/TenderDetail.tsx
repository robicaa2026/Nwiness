import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tender, LookupValue, TenderAttachment, OrgUnit, SystemUser } from '@/types';
import { useOrgStructure } from '@/hooks/useOrgStructure';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useLookupValues } from '@/hooks/useLookupValues';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { ArrowRight, Save, Upload, ChevronLeft, ChevronRight, Loader2, Sparkles, Pencil, Eye, FileDown, FileText, XCircle, CheckCircle2, Trash2, Plus } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import ReactMarkdown from 'react-markdown';
import html2pdf from 'html2pdf.js';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const statusFlow = ['new', 'drb1', 'drb2', 'drb3', 'done'];
const statusLabels: Record<string, string> = { new: 'חדש', drb1: 'DRB1', drb2: 'DRB2', drb3: 'DRB3', done: 'גמר טיפול', cancelled: 'בוטל' };

const TenderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isNew = id === 'new';

  const [form, setForm] = useState<Partial<Tender>>({ status: 'new' });
  const [files, setFiles] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<TenderAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, 'pending' | 'uploading' | 'done' | 'error'>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [showAdvanceDialog, setShowAdvanceDialog] = useState(false);
  const [activeTab, setActiveTab] = useState(isNew ? 'attachments' : 'general');

  // Track which files are selected for AI analysis
  const [selectedNewFiles, setSelectedNewFiles] = useState<Set<number>>(new Set());
  const [selectedExistingFiles, setSelectedExistingFiles] = useState<Set<string>>(new Set());

  // Prerequisites state
  interface Prerequisite {
    id?: string;
    tender_id?: string;
    description: string;
    clause_reference: string;
    prerequisite_type: string;
    sort_order: number;
  }
  const [prerequisites, setPrerequisites] = useState<Prerequisite[]>([]);

  // Load prerequisites
  useEffect(() => {
    if (!isNew && id) {
      supabase.from('tender_prerequisites').select('*').eq('tender_id', id).order('sort_order').then(({ data }) => {
        if (data) setPrerequisites(data as Prerequisite[]);
      });
    }
  }, [id, isNew]);

  const { data: sectors = [] } = useLookupValues('customer_sector');
  const { data: dealTypes = [] } = useLookupValues('deal_type');
  const { data: winTypes = [] } = useLookupValues('win_type');
  const { data: tenderTypes = [] } = useLookupValues('tender_type');
  const { data: divisions = [] } = useLookupValues('division');
  const { data: cloudServices = [] } = useLookupValues('cloud_services');
  const { data: cloudTypes = [] } = useLookupValues('cloud_type');
  const { data: cloudServiceTypes = [] } = useLookupValues('cloud_service_type');
  const { data: gonogoVals = [] } = useLookupValues('gonogo');
  const { data: managedByBc = [] } = useLookupValues('managed_by_bc');
  const { data: levelValues = [] } = useLookupValues('level');
  const { data: tenderCoordinators = [] } = useLookupValues('tender_coordinator');
  const { data: orgUnits = [] } = useOrgStructure();

  // Fetch system users for dropdowns
  const { data: systemUsers = [] } = useQuery({
    queryKey: ['system_users_list'],
    queryFn: async () => {
      const { data, error } = await supabase.from('system_users').select('*').eq('is_active', true).order('username');
      if (error) throw error;
      return data as SystemUser[];
    },
  });

  // Get org level for a unit
  const getOrgLevel = (unitId: string): number => {
    let level = 0;
    let current = orgUnits.find(u => u.id === unitId);
    while (current?.parent_id) {
      level++;
      current = orgUnits.find(u => u.id === current!.parent_id);
    }
    return level;
  };

  // Get parent of a unit
  const getParent = (unitId: string): OrgUnit | undefined => {
    const unit = orgUnits.find(u => u.id === unitId);
    if (unit?.parent_id) return orgUnits.find(u => u.id === unit.parent_id);
    return undefined;
  };

  // Walk up to find field value from org hierarchy
  const resolveOrgField = (unitId: string, field: string): string => {
    const unit = orgUnits.find(u => u.id === unitId);
    if (!unit) return '';
    const val = (unit as any)[field];
    if (val) return val;
    if (unit.parent_id) return resolveOrgField(unit.parent_id, field);
    return '';
  };

  // Get divisions (level 3 = חטיבה) from org structure
  const divisionUnits = orgUnits.filter(u => getOrgLevel(u.id) === 3);

  const calculateLevel = (scope: number | null): number | string => {
    if (!scope || levelValues.length === 0) return '';
    const sorted = [...levelValues]
      .filter(v => v.metadata?.level != null)
      .sort((a, b) => (a.metadata?.max_amount ?? Infinity) - (b.metadata?.max_amount ?? Infinity));
    for (const lv of sorted) {
      const max = lv.metadata?.max_amount;
      if (max == null || scope <= max) return lv.metadata.level;
    }
    return sorted[sorted.length - 1]?.metadata?.level ?? '';
  };

  const { data: tender } = useQuery({
    queryKey: ['tender', id],
    queryFn: async () => {
      if (isNew) return null;
      const { data, error } = await supabase.from('tenders').select('*').eq('id', id).single();
      if (error) throw error;
      return data as Tender;
    },
    enabled: !isNew,
  });

  useEffect(() => {
    if (tender) setForm(tender);
  }, [tender]);

  useEffect(() => {
    if (!isNew && id) {
      supabase.from('tender_attachments').select('*').eq('tender_id', id).then(({ data }) => {
        if (data) setExistingAttachments(data as TenderAttachment[]);
      });
    }
  }, [id, isNew]);

  const set = (field: string, value: any) => {
    setForm((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === 'division') {
        // Division is now an org unit ID - resolve group (parent) and manager from hierarchy
        const divUnit = orgUnits.find(u => u.id === value);
      if (divUnit) {
          // Group is the parent of the division
          const groupUnit = divUnit.parent_id ? orgUnits.find(u => u.id === divUnit.parent_id) : undefined;
          updated.business_line = groupUnit?.name || '';
          // Manager from hierarchy
          updated.division_manager = resolveOrgField(value, 'manager');
          // Auto-populate from org hierarchy
          updated.legal_advisor = resolveOrgField(value, 'legal_advisor');
          updated.finance_person = resolveOrgField(value, 'finance_manager');
          updated.line_manager = groupUnit?.manager || '';
          updated.deputy_ceo = resolveOrgField(value, 'deputy_ceo');
          updated.cto = resolveOrgField(value, 'cto');
        }
      }
      return updated;
    });
  };

  const sanitizeFileName = (name: string) => {
    const ext = name.substring(name.lastIndexOf('.'));
    const baseName = name.substring(0, name.lastIndexOf('.'));
    const safe = baseName.replace(/[^\w.-]/g, '_').replace(/_+/g, '_');
    return (safe || 'file') + ext;
  };

  const handleFileUpload = async (tenderId: string) => {
    if (files.length === 0) return;
    setUploading(true);
    const progress: Record<string, 'pending' | 'uploading' | 'done' | 'error'> = {};
    files.forEach(f => { progress[f.name] = 'pending'; });
    setUploadProgress({ ...progress });
    try {
      for (const file of files) {
        progress[file.name] = 'uploading';
        setUploadProgress({ ...progress });
        try {
          const safeName = sanitizeFileName(file.name);
          const path = `${tenderId}/${Date.now()}_${safeName}`;
          const { error: uploadError } = await supabase.storage.from('tender-attachments').upload(path, file);
          if (uploadError) throw uploadError;

          await supabase.from('tender_attachments').insert({
            tender_id: tenderId,
            file_name: file.name,
            file_path: path,
            file_type: file.type,
            file_size: file.size,
          });
          progress[file.name] = 'done';
          setUploadProgress({ ...progress });
        } catch (err) {
          progress[file.name] = 'error';
          setUploadProgress({ ...progress });
          throw err;
        }
      }
      toast.success('כל הקבצים הועלו בהצלחה');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress({}), 3000);
    }
  };

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const removeNewFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setSelectedNewFiles(prev => {
      const next = new Set<number>();
      prev.forEach(i => {
        if (i < index) next.add(i);
        else if (i > index) next.add(i - 1);
      });
      return next;
    });
  };

  const deleteExistingAttachment = async (attachment: TenderAttachment) => {
    try {
      // Delete from storage
      await supabase.storage.from('tender-attachments').remove([attachment.file_path]);
      // Delete from DB
      await supabase.from('tender_attachments').delete().eq('id', attachment.id);
      setExistingAttachments(prev => prev.filter(a => a.id !== attachment.id));
      setSelectedExistingFiles(prev => {
        const next = new Set(prev);
        next.delete(attachment.id);
        return next;
      });
      toast.success(`${attachment.file_name} נמחק`);
    } catch (err: any) {
      toast.error('שגיאה במחיקת קובץ: ' + err.message);
    }
  };

  const runAiAnalysis = async () => {
    const hasSelectedNew = selectedNewFiles.size > 0;
    const hasSelectedExisting = selectedExistingFiles.size > 0;

    if (!hasSelectedNew && !hasSelectedExisting) {
      toast.error('נא לסמן קבצים לניתוח AI');
      return;
    }

    setAiLoading(true);
    try {
      const { data: promptData } = await supabase
        .from('lookup_values')
        .select('metadata')
        .eq('category', 'ai_prompt')
        .eq('value', 'tender_analysis')
        .single();

      const meta = promptData?.metadata as Record<string, any> | null;
      const prompt = meta?.prompt || 'נתח את המכרז';

      const fileDataArray: { name: string; type: string; base64: string }[] = [];

      // Read only selected new files (local files not yet uploaded)
      const MAX_TOTAL_SIZE = 8 * 1024 * 1024;
      let totalSize = 0;
      for (const idx of selectedNewFiles) {
        const file = files[idx];
        if (file && totalSize < MAX_TOTAL_SIZE) {
          const base64 = await readFileAsBase64(file);
          totalSize += base64.length;
          fileDataArray.push({ name: file.name, type: file.type, base64 });
        }
      }

      // For existing attachments, send file paths so the edge function downloads them server-side
      const existingFilePaths: { name: string; type: string; path: string }[] = [];
      for (const att of existingAttachments) {
        if (!selectedExistingFiles.has(att.id)) continue;
        existingFilePaths.push({ name: att.file_name, type: att.file_type || 'application/pdf', path: att.file_path });
      }

      console.log(`Sending ${fileDataArray.length} local files + ${existingFilePaths.length} existing file paths for AI analysis`);

      const { data, error } = await supabase.functions.invoke('analyze-tender', {
        body: { prompt, tenderName: form.tender_name || 'מכרז חדש', files: fileDataArray, existingFiles: existingFilePaths },
        headers: { 'x-user-id': user?.id || '' },
      });

      if (error) throw error;
      if (data?.analysis) {
        set('ai_summary', data.analysis);
        console.log('AI extracted data:', JSON.stringify(data.extracted));
        if (data.extracted && Object.keys(data.extracted).length > 0) {
          const ex = data.extracted;
          // General data
          if (ex.customer_name) set('customer_name', ex.customer_name);
          if (ex.customer_sector) set('customer_sector', ex.customer_sector);
          if (ex.tender_name) set('tender_name', ex.tender_name);
          if (ex.estimated_scope) set('estimated_scope', Number(ex.estimated_scope) || null);
          if (ex.deal_type) set('deal_type', ex.deal_type);
          if (ex.duration_months) set('duration_months', Number(ex.duration_months) || null);
          if (ex.tender_type) set('tender_type', ex.tender_type);
          // Dates
          if (ex.clarification_date) set('clarification_date', ex.clarification_date);
          if (ex.submission_date) {
            set('submission_date', ex.submission_date);
            set('preparation_close_date', calcCloseDate(ex.submission_date));
          }
          // Populate prerequisites from AI
          if (ex.prerequisites && Array.isArray(ex.prerequisites)) {
            const newPrereqs: Prerequisite[] = ex.prerequisites.map((p: any, i: number) => ({
              description: p.description || '',
              clause_reference: p.clause_reference || '',
              prerequisite_type: p.type === 'מקצועי' ? 'מקצועי' : 'מינהלי',
              sort_order: i,
            }));
            setPrerequisites(prev => [...prev, ...newPrereqs]);
          }
        }

        // Auto-save new files as attachments if tender already exists
        if (!isNew && id && files.length > 0) {
          await handleFileUpload(id);
          const { data: atts } = await supabase.from('tender_attachments').select('*').eq('tender_id', id);
          if (atts) setExistingAttachments(atts as TenderAttachment[]);
          setFiles([]);
          setSelectedNewFiles(new Set());
        }

        toast.success('ניתוח AI הושלם');
      }
    } catch (err: any) {
      toast.error('שגיאה בניתוח AI: ' + err.message);
    } finally {
      setAiLoading(false);
    }
  };

  // Calculate close date: 3 days before submission, skip Friday (5) and Saturday (6)
  const calcCloseDate = (submissionDate: string): string => {
    const sub = new Date(submissionDate);
    sub.setDate(sub.getDate() - 3);
    const day = sub.getDay();
    if (day === 6) sub.setDate(sub.getDate() - 2); // Saturday → Thursday
    if (day === 5) sub.setDate(sub.getDate() - 1); // Friday → Thursday
    return sub.toISOString().split('T')[0];
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: any = { ...form };
      delete payload.id;
      delete payload.created_at;
      delete payload.updated_at;
      delete payload.level;
      delete payload._aiEditMode;

      if (isNew) {
        payload.created_by = user?.id;
        payload.opportunity_manager = payload.opportunity_manager || user?.username;
        // Set received_date to today on first save
        if (!payload.received_date) {
          payload.received_date = new Date().toISOString().split('T')[0];
        }
        // Calculate preparation_close_date as 3 days before submission_date (skip Fri/Sat)
        if (payload.submission_date && !payload.preparation_close_date) {
          payload.preparation_close_date = calcCloseDate(payload.submission_date);
        }
        const { data, error } = await supabase.from('tenders').insert(payload).select().single();
        if (error) throw error;
        await handleFileUpload(data.id);
        return data;
      } else {
        payload.updated_at = new Date().toISOString();
        const { data, error } = await supabase.from('tenders').update(payload).eq('id', id).select().single();
        if (error) throw error;
        await handleFileUpload(data.id);
        return data;
      }
    },
    onSuccess: async (data) => {
      queryClient.invalidateQueries({ queryKey: ['tenders'] });
      const { data: atts } = await supabase.from('tender_attachments').select('*').eq('tender_id', data.id);
      if (atts) {
        setExistingAttachments(atts as TenderAttachment[]);
        setSelectedExistingFiles(new Set(atts.map((a: any) => a.id)));
      }
      // Save prerequisites
      if (prerequisites.length > 0) {
        // Delete existing and re-insert
        await supabase.from('tender_prerequisites').delete().eq('tender_id', data.id);
        const rows = prerequisites.map((p, i) => ({
          tender_id: data.id,
          description: p.description,
          clause_reference: p.clause_reference || null,
          prerequisite_type: p.prerequisite_type,
          sort_order: i,
        }));
        await supabase.from('tender_prerequisites').insert(rows);
        // Reload
        const { data: prereqs } = await supabase.from('tender_prerequisites').select('*').eq('tender_id', data.id).order('sort_order');
        if (prereqs) setPrerequisites(prereqs as Prerequisite[]);
      }
      setFiles([]);
      setSelectedNewFiles(new Set());
      toast.success('המכרז נשמר בהצלחה');
      if (isNew) navigate(`/tenders/${data.id}`);
    },
    onError: (err: any) => toast.error('שגיאה בשמירה: ' + err.message),
  });

  const advanceStatus = async () => {
    const currentIdx = statusFlow.indexOf(form.status || 'new');
    if (currentIdx >= statusFlow.length - 1) return;
    setShowAdvanceDialog(true);
  };

  const confirmAdvance = async () => {
    if (form.status === 'new' && (!form.gonogo || !form.drb1_summary)) {
      toast.error('יש למלא GONOGO וסיכום DRB1 לפני קידום');
      return;
    }
    if (form.status === 'drb1' && !form.drb2_summary) {
      toast.error('יש למלא סיכום DRB2 לפני קידום');
      return;
    }
    if (form.status === 'drb2' && !form.drb3_summary) {
      toast.error('יש למלא סיכום DRB3 לפני קידום');
      return;
    }
    if (form.status === 'drb3' && !form.closing_notes) {
      toast.error('יש למלא הערת סיום טיפול לפני קידום');
      return;
    }

    const currentIdx = statusFlow.indexOf(form.status || 'new');
    const nextStatus = statusFlow[currentIdx + 1];
    const dateField = `status_${nextStatus}_date`;

    const updatePayload: any = {
      ...form,
      status: nextStatus,
      [dateField]: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    delete updatePayload.id;
    delete updatePayload.created_at;
    delete updatePayload.level;
    delete updatePayload._aiEditMode;

    const { error } = await supabase.from('tenders').update(updatePayload).eq('id', id);
    if (error) {
      toast.error('שגיאה בקידום שלב: ' + error.message);
      return;
    }

    set('status', nextStatus);
    set(dateField, updatePayload[dateField]);
    setShowAdvanceDialog(false);
    queryClient.invalidateQueries({ queryKey: ['tenders'] });
    toast.success(`שלב קודם ל${statusLabels[nextStatus]}`);
  };

  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelCode, setCancelCode] = useState('');

  const cancelTender = async () => {
    if (cancelCode !== '123456') {
      toast.error('קוד אישור שגוי');
      return;
    }
    if (!id || isNew) return;
    const { error } = await supabase.from('tenders').update({
      status: 'cancelled',
      updated_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) {
      toast.error('שגיאה בביטול מכרז: ' + error.message);
      return;
    }
    set('status', 'cancelled');
    setShowCancelDialog(false);
    setCancelCode('');
    queryClient.invalidateQueries({ queryKey: ['tenders'] });
    toast.success('המכרז בוטל');
  };

  const revertStatus = async () => {
    const currentIdx = statusFlow.indexOf(form.status || 'new');
    if (currentIdx <= 0) return;
    const prevStatus = statusFlow[currentIdx - 1];
    const { error } = await supabase.from('tenders').update({
      status: prevStatus,
      updated_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) {
      toast.error('שגיאה בחזרה לשלב קודם: ' + error.message);
      return;
    }
    set('status', prevStatus);
    queryClient.invalidateQueries({ queryKey: ['tenders'] });
  };

  const getAiHtml = () => {
    const el = document.getElementById('ai-summary-content');
    if (!el) return '';
    return `<html dir="rtl"><head><meta charset="utf-8"><style>
      body { font-family: Arial, sans-serif; direction: rtl; padding: 20px; line-height: 1.8; }
      h1 { font-size: 20px; font-weight: bold; margin: 16px 0 8px; }
      h2 { font-size: 17px; font-weight: bold; margin: 12px 0 6px; }
      h3 { font-size: 14px; font-weight: bold; margin: 8px 0 4px; }
      p { margin: 6px 0; }
      ul, ol { margin-right: 20px; }
      li { margin-bottom: 4px; }
    </style></head><body>${el.innerHTML}</body></html>`;
  };

  const exportPdf = () => {
    const el = document.getElementById('ai-summary-content');
    if (!el || !form.ai_summary) { toast.error('אין סיכום AI לייצוא'); return; }
    html2pdf().set({
      margin: 10,
      filename: `${form.tender_name || 'tender'}_ai_summary.pdf`,
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    }).from(el).save();
  };

  const exportWord = () => {
    if (!form.ai_summary) { toast.error('אין סיכום AI לייצוא'); return; }
    const html = getAiHtml();
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${form.tender_name || 'tender'}_ai_summary.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderSelect = (field: string, label: string, options: LookupValue[]) => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Select value={form[field as keyof Tender] as string || ''} onValueChange={(v) => set(field, v)}>
        <SelectTrigger><SelectValue placeholder="בחר..." /></SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const renderInput = (field: string, label: string, type = 'text', maxLength?: number) => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input
        type={type}
        value={(form[field as keyof Tender] as string) || ''}
        onChange={(e) => set(field, type === 'number' ? (e.target.value ? Number(e.target.value) : null) : e.target.value)}
        maxLength={maxLength}
      />
    </div>
  );

  const toggleNewFile = (index: number) => {
    setSelectedNewFiles(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const toggleExistingFile = (id: string) => {
    setSelectedExistingFiles(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const totalSelected = selectedNewFiles.size + selectedExistingFiles.size;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => {
            if (activeTab === 'ai') {
              setActiveTab('general');
            } else {
              navigate('/tenders');
            }
          }} className="gap-2">
            <ArrowRight className="w-4 h-4" />
            {activeTab === 'ai' ? 'חזרה למכרז' : 'חזרה'}
          </Button>
          <h1 className="text-xl font-bold">{isNew ? 'מכרז חדש' : form.tender_name || 'פרטי מכרז'}</h1>
        </div>
        <div className="flex items-center gap-2">
          {!isNew && form.status !== 'cancelled' && (
            <>
              <Button variant="outline" size="sm" onClick={revertStatus} disabled={form.status === 'new'} className="gap-1">
                <ChevronRight className="w-4 h-4" />
                שלב קודם
              </Button>
              <Button variant="outline" size="sm" onClick={advanceStatus} disabled={form.status === 'done'} className="gap-1">
                קידום שלב
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="destructive" size="sm" onClick={() => { setShowCancelDialog(true); setCancelCode(''); }} className="gap-1">
                <XCircle className="w-4 h-4" />
                ביטול מכרז
              </Button>
            </>
          )}
          {!isNew && form.status === 'cancelled' && (
            <Badge variant="destructive" className="text-sm px-3 py-1">מכרז בוטל</Badge>
          )}
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="gap-2">
            <Save className="w-4 h-4" />
            {saveMutation.isPending ? 'שומר...' : 'שמור'}
          </Button>
        </div>
      </div>

      {!isNew && (
        <div className="flex gap-1">
          {statusFlow.map((s, i) => {
            const currentIdx = statusFlow.indexOf(form.status || 'new');
            const isActive = i <= currentIdx;
            return (
              <div
                key={s}
                className={`flex-1 h-2 rounded-full transition-colors ${isActive ? 'gradient-primary' : 'bg-muted'}`}
              />
            );
          })}
        </div>
      )}

      {aiLoading && (
        <Card className="border-accent">
          <CardContent className="p-4 flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-accent" />
            <span className="text-sm">מנתח את המכרז עם AI...</span>
          </CardContent>
        </Card>
      )}

      {uploading && (
        <Card className="border-primary bg-primary/5">
          <CardContent className="p-3 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>מעלה קבצים...</span>
            </div>
            {Object.entries(uploadProgress).map(([name, status]) => (
              <div key={name} className="flex items-center gap-2 text-xs">
                {status === 'done' ? (
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                ) : status === 'uploading' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                ) : status === 'error' ? (
                  <XCircle className="w-4 h-4 text-destructive shrink-0" />
                ) : (
                  <span className="w-4 h-4 shrink-0 text-center text-muted-foreground">⏳</span>
                )}
                <span className={status === 'done' ? 'text-primary' : status === 'error' ? 'text-destructive' : 'text-muted-foreground'}>
                  {name} {status === 'uploading' ? '— מעלה...' : status === 'done' ? '— הועלה ✓' : status === 'error' ? '— שגיאה' : '— ממתין'}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="general">נתונים כלליים</TabsTrigger>
          <TabsTrigger value="team">צוות המענה</TabsTrigger>
          <TabsTrigger value="cloud">ענן</TabsTrigger>
          <TabsTrigger value="dates">מועדים</TabsTrigger>
          
          <TabsTrigger value="scores">ציונים</TabsTrigger>
          <TabsTrigger value="drb">סיכומי DRB</TabsTrigger>
          <TabsTrigger value="attachments">צרופות</TabsTrigger>
          <TabsTrigger value="prerequisites">תנאי סף</TabsTrigger>
          <TabsTrigger value="ai">ניתוח AI</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-3 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {renderInput('customer_name', 'שם הלקוח', 'text', 30)}
            {renderSelect('customer_sector', 'מגזר הלקוח', sectors)}
            {renderInput('tender_name', 'שם המכרז/הזדמנות', 'text', 200)}
            {renderInput('estimated_scope', 'היקף מוערך (אלפי ₪)', 'number')}
            <div className="space-y-1">
              <Label className="text-xs">LEVEL</Label>
              <Input value={calculateLevel(form.estimated_scope)} readOnly className="bg-muted" />
            </div>
            {renderSelect('deal_type', 'סוג העסקה', dealTypes)}
            {renderInput('duration_months', 'משך כולל (חודשים)', 'number')}
            {renderSelect('win_type', 'סוג זכייה', winTypes)}
            {renderSelect('tender_type', 'סוג מכרז', tenderTypes)}
            {renderInput('preparation_cost', 'עלות מוערכת להכנה (₪)', 'number')}
            <div className="space-y-1">
              <Label className="text-xs">הסתברות זכייה (%)</Label>
              <Input
                type="number"
                min={1}
                max={100}
                value={form.win_probability || ''}
                onChange={(e) => set('win_probability', Math.min(100, Math.max(1, Number(e.target.value))))}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="team" className="space-y-3 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">חטיבה</Label>
              <Select value={form.division || ''} onValueChange={(v) => set('division', v)}>
                <SelectTrigger><SelectValue placeholder="בחר..." /></SelectTrigger>
                <SelectContent>
                  {divisionUnits.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {renderInput('business_line', 'קבוצה', 'text', 30)}
            {renderInput('division_manager', 'מנהל חטיבה/Account Executive', 'text', 30)}
            <div className="space-y-1">
              <Label className="text-xs">מנהל ההזדמנות</Label>
              <Select value={form.opportunity_manager || ''} onValueChange={(v) => set('opportunity_manager', v)}>
                <SelectTrigger><SelectValue placeholder="בחר..." /></SelectTrigger>
                <SelectContent>
                  {systemUsers.map((u) => (
                    <SelectItem key={u.id} value={u.username}>{u.username}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">מנהל ההצעה</Label>
              <Select value={form.proposal_manager || ''} onValueChange={(v) => set('proposal_manager', v)}>
                <SelectTrigger><SelectValue placeholder="בחר..." /></SelectTrigger>
                <SelectContent>
                  {systemUsers.map((u) => (
                    <SelectItem key={u.id} value={u.username}>{u.username}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {renderInput('solution_architect', 'ארכיטקט פתרון', 'text', 30)}
            <div className="space-y-1">
              <Label className="text-xs">רכז/ת מכרזים</Label>
              <Select value={form.tender_coordinator || ''} onValueChange={(v) => set('tender_coordinator', v)}>
                <SelectTrigger><SelectValue placeholder="בחר..." /></SelectTrigger>
                <SelectContent>
                  {tenderCoordinators.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.metadata?.name || c.label} ({c.metadata?.email || ''})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {renderInput('additional_team', 'חברי צוות נוספים', 'text', 90)}
            {renderInput('other_units', 'יחידות נס אחרות המעורבות', 'text', 90)}
            {renderSelect('managed_by_bc', 'מנוהל ע"י הBC', managedByBc)}
            {renderInput('legal_advisor', 'יועץ משפטי', 'text', 30)}
            {renderInput('finance_person', 'מנהל פיננסי', 'text', 30)}
            {renderInput('line_manager', 'מנהל קבוצה', 'text', 30)}
            {renderInput('deputy_ceo', 'משנה למנכ"ל', 'text', 30)}
            {renderInput('cto', 'CTO', 'text', 30)}
          </div>
        </TabsContent>

        <TabsContent value="cloud" className="space-y-3 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {renderSelect('cloud_services', 'שירותי ענן', cloudServices)}
            {renderSelect('cloud_type', 'סוג הענן', cloudTypes)}
            {renderSelect('cloud_service_type', 'סוג שירותי הענן', cloudServiceTypes)}
          </div>
        </TabsContent>

        <TabsContent value="dates" className="space-y-3 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {renderInput('received_date', 'מועד קבלה', 'date')}
            {renderInput('clarification_date', 'מועד שאלות הבהרה', 'date')}
            {renderInput('submission_date', 'מועד הגשה', 'date')}
            {renderInput('preparation_close_date', 'מועד סגירת הכנת המכרז', 'date')}
          </div>
        </TabsContent>

        <TabsContent value="scores" className="space-y-3 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">ציון עלות (%)</Label>
              <Input type="number" min={1} max={100} value={form.cost_score || ''} onChange={(e) => set('cost_score', Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">ציון איכות (%)</Label>
              <Input type="number" min={1} max={100} value={form.quality_score || ''} onChange={(e) => set('quality_score', Number(e.target.value))} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="drb" className="space-y-3 mt-4" dir="rtl">
          <div className="grid grid-cols-1 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-bold">GONOGO</Label>
              <div className="rounded-md border border-input bg-muted/50 p-3 text-sm">{form.gonogo || '—'}</div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">סיכום DRB1</Label>
              <div className="rounded-md border border-input bg-muted/50 p-3 text-sm whitespace-pre-wrap min-h-[60px]">{form.drb1_summary || '—'}</div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">סיכום DRB2</Label>
              <div className="rounded-md border border-input bg-muted/50 p-3 text-sm whitespace-pre-wrap min-h-[60px]">{form.drb2_summary || '—'}</div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">סיכום DRB3</Label>
              <div className="rounded-md border border-input bg-muted/50 p-3 text-sm whitespace-pre-wrap min-h-[60px]">{form.drb3_summary || '—'}</div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">הערת סיום טיפול</Label>
              <div className="rounded-md border border-input bg-muted/50 p-3 text-sm whitespace-pre-wrap min-h-[60px]">{form.closing_notes || '—'}</div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="attachments" className="space-y-4 mt-4">
          {/* File upload input */}
          <div className="flex items-center gap-2">
            <Input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx"
              onChange={(e) => {
                const selected = Array.from(e.target.files || []).slice(0, 10 - files.length - existingAttachments.length);
                if (selected.length > 0) {
                  const newStartIdx = files.length;
                  setFiles(prev => [...prev, ...selected]);
                  // Auto-select new files for analysis
                  setSelectedNewFiles(prev => {
                    const next = new Set(prev);
                    selected.forEach((_, i) => next.add(newStartIdx + i));
                    return next;
                  });
                  toast.success(`${selected.length} קבצים נוספו`);
                }
              }}
              className="flex-1"
            />
            {!isNew && id && files.length > 0 && (
              <Button
                variant="default"
                size="sm"
                disabled={uploading}
                className="gap-1 shrink-0"
                onClick={async () => {
                  try {
                    await handleFileUpload(id);
                    const { data: atts } = await supabase.from('tender_attachments').select('*').eq('tender_id', id);
                    if (atts) {
                      setExistingAttachments(atts as TenderAttachment[]);
                      // Auto-select all newly uploaded files for AI analysis
                      setSelectedExistingFiles(new Set(atts.map((a: any) => a.id)));
                    }
                    setFiles([]);
                    setSelectedNewFiles(new Set());
                  } catch (err: any) {
                    toast.error('שגיאה בהעלאת קבצים');
                  }
                }}
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                העלה עכשיו
              </Button>
            )}
          </div>

          {/* New files (not yet uploaded) */}
          {files.length > 0 && (
            <Card className="border-dashed">
              <CardContent className="p-3 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  {isNew ? 'הקבצים יועלו בשמירת המכרז' : 'קבצים מוכנים להעלאה:'}
                </p>
                {files.map((f, i) => {
                  const status = uploadProgress[f.name];
                  return (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <Checkbox
                        checked={selectedNewFiles.has(i)}
                        onCheckedChange={() => toggleNewFile(i)}
                        title="סמן לניתוח AI"
                      />
                      {status === 'done' ? (
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                      ) : status === 'uploading' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                      ) : status === 'error' ? (
                        <XCircle className="w-4 h-4 text-destructive shrink-0" />
                      ) : (
                        <Upload className="w-4 h-4 text-muted-foreground shrink-0" />
                      )}
                      <span className="text-foreground flex-1">{f.name}</span>
                      <span className="text-muted-foreground">({(f.size / 1024).toFixed(0)} KB)</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                        onClick={() => removeNewFile(i)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Existing attachments */}
          {existingAttachments.length > 0 && (
            <Card>
              <CardContent className="p-3 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">קבצים קיימים:</p>
                {existingAttachments.map((a) => (
                  <div key={a.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={selectedExistingFiles.has(a.id)}
                      onCheckedChange={() => toggleExistingFile(a.id)}
                      title="סמן לניתוח AI"
                    />
                    <span className="flex-1">📎 {a.file_name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const { data } = supabase.storage.from('tender-attachments').getPublicUrl(a.file_path);
                        window.open(data.publicUrl, '_blank');
                      }}
                    >
                      פתח
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => deleteExistingAttachment(a)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* AI Analysis button in attachments tab */}
          <div className="flex items-center gap-3 pt-2">
            <Button onClick={runAiAnalysis} disabled={aiLoading || totalSelected === 0} variant="outline" className="gap-2">
              <Sparkles className="w-4 h-4" />
              {aiLoading ? 'מנתח...' : `הפעל ניתוח AI (${totalSelected} קבצים נבחרו)`}
            </Button>
            {totalSelected === 0 && (files.length > 0 || existingAttachments.length > 0) && (
              <span className="text-xs text-muted-foreground">סמן קבצים לניתוח</span>
            )}
          </div>
        </TabsContent>

        <TabsContent value="prerequisites" className="space-y-4 mt-4" dir="rtl">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">תנאי סף</h3>
            <Button
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => setPrerequisites(prev => [...prev, { description: '', clause_reference: '', prerequisite_type: 'מינהלי', sort_order: prev.length }])}
            >
              <Plus className="w-4 h-4" />
              הוסף תנאי
            </Button>
          </div>
          {prerequisites.length === 0 ? (
            <p className="text-sm text-muted-foreground">אין תנאי סף. הוסף ידנית או הפעל ניתוח AI.</p>
          ) : (
            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right w-[50%]">תאור התנאי</TableHead>
                    <TableHead className="text-right w-[25%]">סעיף במכרז</TableHead>
                    <TableHead className="text-right w-[15%]">סוג</TableHead>
                    <TableHead className="w-[10%]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prerequisites.map((p, i) => (
                    <TableRow key={p.id || `new-${i}`}>
                      <TableCell>
                        <Input
                          value={p.description}
                          onChange={(e) => {
                            const updated = [...prerequisites];
                            updated[i] = { ...updated[i], description: e.target.value };
                            setPrerequisites(updated);
                          }}
                          placeholder="תאור התנאי"
                          className="text-sm"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={p.clause_reference || ''}
                          onChange={(e) => {
                            const updated = [...prerequisites];
                            updated[i] = { ...updated[i], clause_reference: e.target.value };
                            setPrerequisites(updated);
                          }}
                          placeholder="סעיף"
                          className="text-sm"
                        />
                      </TableCell>
                      <TableCell>
                        <Select
                          value={p.prerequisite_type}
                          onValueChange={(v) => {
                            const updated = [...prerequisites];
                            updated[i] = { ...updated[i], prerequisite_type: v };
                            setPrerequisites(updated);
                          }}
                        >
                          <SelectTrigger className="text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="מינהלי">מינהלי</SelectItem>
                            <SelectItem value="מקצועי">מקצועי</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive h-8 w-8 p-0"
                          onClick={() => setPrerequisites(prev => prev.filter((_, idx) => idx !== i))}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="ai" className="space-y-3 mt-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => setActiveTab('general')} className="gap-1">
              <ArrowRight className="w-4 h-4" />
              חזרה למכרז
            </Button>
            <Button onClick={runAiAnalysis} disabled={aiLoading || totalSelected === 0} variant="outline" className="gap-2">
              <Sparkles className="w-4 h-4" />
              {aiLoading ? 'מנתח...' : 'הפעל ניתוח AI'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => set('_aiEditMode', !form['_aiEditMode' as keyof Tender])}
              className="gap-1"
            >
              {form['_aiEditMode' as keyof Tender] ? <Eye className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
              {form['_aiEditMode' as keyof Tender] ? 'תצוגה' : 'עריכה'}
            </Button>
            <div className="mr-auto flex gap-1">
              <Button variant="outline" size="sm" onClick={exportPdf} disabled={!form.ai_summary} className="gap-1">
                <FileDown className="w-4 h-4" />
                PDF
              </Button>
              <Button variant="outline" size="sm" onClick={exportWord} disabled={!form.ai_summary} className="gap-1">
                <FileText className="w-4 h-4" />
                Word
              </Button>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-bold">סיכום AI</Label>
            {form['_aiEditMode' as keyof Tender] ? (
              <Textarea dir="rtl" rows={15} value={form.ai_summary || ''} onChange={(e) => set('ai_summary', e.target.value)} className="text-sm" />
            ) : (
              <div id="ai-summary-content" dir="rtl" className="rounded-md border border-input bg-background p-4 prose prose-sm max-w-none
                [&_h1]:text-lg [&_h1]:font-bold [&_h1]:mb-2 [&_h1]:mt-4 [&_h1]:text-foreground
                [&_h2]:text-base [&_h2]:font-bold [&_h2]:mb-2 [&_h2]:mt-3 [&_h2]:text-foreground
                [&_h3]:text-sm [&_h3]:font-bold [&_h3]:mb-1 [&_h3]:mt-2 [&_h3]:text-foreground
                [&_p]:text-sm [&_p]:mb-2 [&_p]:text-foreground [&_p]:leading-relaxed
                [&_ul]:text-sm [&_ul]:mr-4 [&_ul]:list-disc [&_ul]:text-foreground
                [&_ol]:text-sm [&_ol]:mr-4 [&_ol]:list-decimal [&_ol]:text-foreground
                [&_li]:mb-1 [&_li]:text-foreground
                [&_strong]:font-bold [&_strong]:text-primary
                min-h-[200px]">
                {form.ai_summary ? (
                  <ReactMarkdown>{form.ai_summary}</ReactMarkdown>
                ) : (
                  <p className="text-muted-foreground italic">אין סיכום AI עדיין. הפעל ניתוח כדי ליצור סיכום.</p>
                )}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={showAdvanceDialog} onOpenChange={setShowAdvanceDialog}>
        <DialogContent dir="rtl" className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>קידום שלב: {statusLabels[form.status || 'new']} → {statusLabels[statusFlow[statusFlow.indexOf(form.status || 'new') + 1] || '']}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {form.status === 'new' && (
              <>
                {renderSelect('gonogo', 'GONOGO', gonogoVals)}
                <div className="space-y-1">
                  <Label className="text-xs font-bold">סיכום DRB1</Label>
                  <Textarea dir="rtl" rows={5} value={form.drb1_summary || ''} onChange={(e) => set('drb1_summary', e.target.value)} />
                </div>
              </>
            )}
            {form.status === 'drb1' && (
              <div className="space-y-1">
                <Label className="text-xs font-bold">סיכום DRB2</Label>
                <Textarea dir="rtl" rows={5} value={form.drb2_summary || ''} onChange={(e) => set('drb2_summary', e.target.value)} />
              </div>
            )}
            {form.status === 'drb2' && (
              <div className="space-y-1">
                <Label className="text-xs font-bold">סיכום DRB3</Label>
                <Textarea dir="rtl" rows={5} value={form.drb3_summary || ''} onChange={(e) => set('drb3_summary', e.target.value)} />
              </div>
            )}
            {form.status === 'drb3' && (
              <div className="space-y-1">
                <Label className="text-xs font-bold">הערת סיום טיפול</Label>
                <Textarea dir="rtl" rows={5} value={form.closing_notes || ''} onChange={(e) => set('closing_notes', e.target.value)} />
              </div>
            )}
          </div>
          <DialogFooter className="flex gap-2 sm:justify-start">
            <Button onClick={confirmAdvance} className="gap-1">
              <ChevronLeft className="w-4 h-4" />
              קדם שלב
            </Button>
            <Button variant="outline" onClick={() => setShowAdvanceDialog(false)}>ביטול</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent dir="rtl" className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>אישור ביטול מכרז</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">הזן קוד אישור לביטול המכרז:</p>
            <Input
              value={cancelCode}
              onChange={(e) => setCancelCode(e.target.value)}
              placeholder="קוד אישור"
              className="text-center"
            />
          </div>
          <DialogFooter>
            <Button variant="destructive" onClick={cancelTender}>אשר ביטול</Button>
            <Button variant="outline" onClick={() => setShowCancelDialog(false)}>חזרה</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TenderDetail;
