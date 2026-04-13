import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { LookupValue } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Plus, Edit2, Save, Trash2 } from 'lucide-react';

const categoryLabels: Record<string, string> = {
  customer_sector: 'מגזר לקוח',
  deal_type: 'סוג עסקה',
  win_type: 'סוג זכייה',
  tender_type: 'סוג מכרז',
  tender_status: 'סטטוס מכרז',
  division: 'חטיבות',
  cloud_services: 'שירותי ענן',
  cloud_type: 'סוג ענן',
  cloud_service_type: 'סוג שירותי ענן',
  level: 'רמות (LEVEL)',
  tender_coordinator: 'רכז/ת מכרזים',
  gonogo: 'GONOGO',
  managed_by_bc: 'מנוהל ע"י BC',
  permission: 'הרשאות',
  ai_prompt: 'AI Prompt',
};

const ValuesManagement = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canEdit = user?.permission_values === 'edit';
  const [selectedCategory, setSelectedCategory] = useState('customer_sector');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingValue, setEditingValue] = useState<Partial<LookupValue> | null>(null);

  const { data: values = [], isLoading } = useQuery({
    queryKey: ['lookup_values_all', selectedCategory],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lookup_values')
        .select('*')
        .eq('category', selectedCategory)
        .order('sort_order');
      if (error) throw error;
      return data as LookupValue[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (v: Partial<LookupValue>) => {
      if (v.id) {
        const { error } = await supabase.from('lookup_values').update(v).eq('id', v.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('lookup_values').insert({
          value: v.value || '',
          label: v.label || '',
          category: selectedCategory,
          sort_order: values.length + 1,
          is_active: v.is_active ?? true,
          metadata: v.metadata as any,
        } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lookup_values_all'] });
      toast.success('נשמר');
      setDialogOpen(false);
      setEditingValue(null);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from('lookup_values').update({ is_active }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lookup_values_all'] });
      toast.success('עודכן');
    },
  });

  const openEdit = (v: LookupValue) => {
    setEditingValue({ ...v });
    setDialogOpen(true);
  };

  const openNew = () => {
    setEditingValue({ value: '', label: '', is_active: true, metadata: {} });
    setDialogOpen(true);
  };

  const isDivision = selectedCategory === 'division';
  const isPrompt = selectedCategory === 'ai_prompt';
  const isLevel = selectedCategory === 'level';
  const isCoordinator = selectedCategory === 'tender_coordinator';

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">ניהול ערכים</h1>

      <div className="flex gap-4 items-start">
        <Card className="w-56 flex-shrink-0">
          <CardContent className="p-2">
            {Object.entries(categoryLabels).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setSelectedCategory(key)}
                className={`w-full text-right text-sm px-3 py-2 rounded transition-colors ${
                  selectedCategory === key ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </CardContent>
        </Card>

        <div className="flex-1 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{categoryLabels[selectedCategory]}</h2>
            {canEdit && (
              <Button size="sm" className="gap-2" onClick={openNew}>
                <Plus className="w-4 h-4" />
                הוסף ערך
              </Button>
            )}
          </div>

          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50">
                  <th className="text-right p-3 font-medium text-muted-foreground">ערך</th>
                  <th className="text-right p-3 font-medium text-muted-foreground">תווית</th>
                   {isDivision && (
                    <>
                      <th className="text-right p-3 font-medium text-muted-foreground">קו עסקים</th>
                      <th className="text-right p-3 font-medium text-muted-foreground">מנהל</th>
                    </>
                  )}
                  {isLevel && (
                    <>
                      <th className="text-right p-3 font-medium text-muted-foreground">Level</th>
                      <th className="text-right p-3 font-medium text-muted-foreground">עד סכום (אלפי ₪)</th>
                    </>
                  )}
                  {isCoordinator && (
                    <>
                      <th className="text-right p-3 font-medium text-muted-foreground">שם רכז</th>
                      <th className="text-right p-3 font-medium text-muted-foreground">EMAIL</th>
                    </>
                  )}
                  <th className="text-right p-3 font-medium text-muted-foreground">פעיל</th>
                  {canEdit && <th className="text-right p-3 font-medium text-muted-foreground">פעולות</th>}
                </tr>
              </thead>
              <tbody>
                {values.map((v) => (
                  <tr key={v.id} className="border-t hover:bg-muted/30">
                    <td className="p-3">{v.value}</td>
                    <td className="p-3">{v.label}</td>
                    {isDivision && (
                      <>
                        <td className="p-3 text-xs">{v.metadata?.business_line || '—'}</td>
                        <td className="p-3 text-xs">{v.metadata?.manager || '—'}</td>
                      </>
                    )}
                    {isLevel && (
                      <>
                        <td className="p-3 text-xs">{v.metadata?.level ?? '—'}</td>
                        <td className="p-3 text-xs">{v.metadata?.max_amount != null ? v.metadata.max_amount.toLocaleString() : 'ללא הגבלה'}</td>
                      </>
                    )}
                    {isCoordinator && (
                      <>
                        <td className="p-3 text-xs">{v.metadata?.name || '—'}</td>
                        <td className="p-3 text-xs">{v.metadata?.email || '—'}</td>
                      </>
                    )}
                    <td className="p-3">
                      <span className={`text-xs ${v.is_active ? 'text-green-600' : 'text-destructive'}`}>
                        {v.is_active ? 'פעיל' : 'לא פעיל'}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="p-3 flex gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(v)}>
                          <Edit2 className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => toggleActive.mutate({ id: v.id, is_active: !v.is_active })}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingValue?.id ? 'עריכת ערך' : 'ערך חדש'}</DialogTitle>
          </DialogHeader>
          {editingValue && (
            <div className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label className="text-xs">ערך (מזהה)</Label>
                <Input value={editingValue.value || ''} onChange={(e) => setEditingValue({ ...editingValue, value: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">תווית (שם תצוגה)</Label>
                <Input value={editingValue.label || ''} onChange={(e) => setEditingValue({ ...editingValue, label: e.target.value })} />
              </div>
              {isDivision && (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">קו עסקים</Label>
                    <Input
                      value={editingValue.metadata?.business_line || ''}
                      onChange={(e) => setEditingValue({
                        ...editingValue,
                        metadata: { ...editingValue.metadata, business_line: e.target.value },
                      })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">שם מנהל חטיבה</Label>
                    <Input
                      value={editingValue.metadata?.manager || ''}
                      onChange={(e) => setEditingValue({
                        ...editingValue,
                        metadata: { ...editingValue.metadata, manager: e.target.value },
                      })}
                    />
                  </div>
                </>
              )}
              {isPrompt && (
                <div className="space-y-1">
                  <Label className="text-xs">Prompt</Label>
                  <Textarea
                    rows={10}
                    value={editingValue.metadata?.prompt || ''}
                    onChange={(e) => setEditingValue({
                      ...editingValue,
                      metadata: { ...editingValue.metadata, prompt: e.target.value },
                    })}
                    className="font-mono text-xs"
                  />
                </div>
              )}
              {isLevel && (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">Level</Label>
                    <Input
                      type="number"
                      value={editingValue.metadata?.level ?? ''}
                      onChange={(e) => setEditingValue({
                        ...editingValue,
                        metadata: { ...editingValue.metadata, level: Number(e.target.value) },
                      })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">עד סכום (אלפי ₪) - השאר ריק לללא הגבלה</Label>
                    <Input
                      type="number"
                      value={editingValue.metadata?.max_amount ?? ''}
                      onChange={(e) => setEditingValue({
                        ...editingValue,
                        metadata: { ...editingValue.metadata, max_amount: e.target.value ? Number(e.target.value) : null },
                      })}
                    />
                  </div>
                </>
              )}
              {isCoordinator && (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">שם רכז</Label>
                    <Input
                      value={editingValue.metadata?.name || ''}
                      onChange={(e) => setEditingValue({
                        ...editingValue,
                        metadata: { ...editingValue.metadata, name: e.target.value },
                      })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">EMAIL</Label>
                    <Input
                      type="email"
                      value={editingValue.metadata?.email || ''}
                      onChange={(e) => setEditingValue({
                        ...editingValue,
                        metadata: { ...editingValue.metadata, email: e.target.value },
                      })}
                    />
                  </div>
                </>
              )}
              <Button onClick={() => saveMutation.mutate(editingValue)} disabled={saveMutation.isPending} className="w-full gap-2">
                <Save className="w-4 h-4" />
                שמור
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ValuesManagement;
