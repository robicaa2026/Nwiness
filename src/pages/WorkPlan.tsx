import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { WorkPlanTask } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Edit2, Save, CheckCircle, Clock, AlertCircle } from 'lucide-react';

const statusOptions = [
  { value: 'open', label: 'פתוח', color: 'bg-destructive text-destructive-foreground' },
  { value: 'in_progress', label: 'בעבודה', color: 'bg-warning text-warning-foreground' },
  { value: 'done', label: 'הושלם', color: 'bg-green-600 text-white' },
];

const WorkPlanPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canEdit = user?.permission_workplan === 'edit';
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Partial<WorkPlanTask> | null>(null);
  const [filterTender, setFilterTender] = useState<string>('all');

  const { data: tenders = [] } = useQuery({
    queryKey: ['tenders_for_workplan'],
    queryFn: async () => {
      const { data, error } = await supabase.from('tenders').select('id, tender_name').order('tender_name');
      if (error) throw error;
      return data;
    },
  });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['work_plan_tasks', filterTender],
    queryFn: async () => {
      let query = supabase.from('work_plan_tasks').select('*').order('due_date');
      if (filterTender !== 'all') query = query.eq('tender_id', filterTender);
      const { data, error } = await query;
      if (error) throw error;
      return data as WorkPlanTask[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (t: Partial<WorkPlanTask>) => {
      if (!t.title || !t.tender_id) throw new Error('נא למלא שם משימה ומכרז');
      if (t.id) {
        const { error } = await supabase.from('work_plan_tasks').update(t as any).eq('id', t.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('work_plan_tasks').insert(t as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work_plan_tasks'] });
      toast.success('נשמר');
      setDialogOpen(false);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from('work_plan_tasks').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work_plan_tasks'] });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">תוכנית עבודה</h1>
        {canEdit && (
          <Button className="gap-2" onClick={() => { setEditingTask({ title: '', status: 'open' }); setDialogOpen(true); }}>
            <Plus className="w-4 h-4" />
            משימה חדשה
          </Button>
        )}
      </div>

      <div className="max-w-xs">
        <Select value={filterTender} onValueChange={setFilterTender}>
          <SelectTrigger><SelectValue placeholder="סנן לפי מכרז" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">כל המכרזים</SelectItem>
            {tenders.map((t) => (
              <SelectItem key={t.id} value={t.id}>{t.tender_name || 'ללא שם'}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">טוען...</p>
      ) : tasks.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">אין משימות</CardContent></Card>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50">
                <th className="text-right p-3 font-medium text-muted-foreground">משימה</th>
                <th className="text-right p-3 font-medium text-muted-foreground">מכרז</th>
                <th className="text-right p-3 font-medium text-muted-foreground">סטטוס</th>
                <th className="text-right p-3 font-medium text-muted-foreground">תאריך יעד</th>
                <th className="text-right p-3 font-medium text-muted-foreground">אחראי</th>
                {canEdit && <th className="text-right p-3 font-medium text-muted-foreground">פעולות</th>}
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const tender = tenders.find((td) => td.id === t.tender_id);
                const statusOpt = statusOptions.find((s) => s.value === t.status);
                const isOverdue = t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done';
                return (
                  <tr key={t.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-medium">{t.title}</td>
                    <td className="p-3 text-xs">{tender?.tender_name || '—'}</td>
                    <td className="p-3">
                      {canEdit ? (
                        <Select value={t.status} onValueChange={(v) => updateStatus.mutate({ id: t.id, status: v })}>
                          <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {statusOptions.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge className={statusOpt?.color}>{statusOpt?.label}</Badge>
                      )}
                    </td>
                    <td className={`p-3 text-xs ${isOverdue ? 'text-destructive font-bold' : ''}`}>
                      {t.due_date || '—'}
                    </td>
                    <td className="p-3 text-xs">{t.assigned_to || '—'}</td>
                    {canEdit && (
                      <td className="p-3">
                        <Button variant="ghost" size="sm" onClick={() => { setEditingTask({ ...t }); setDialogOpen(true); }}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingTask?.id ? 'עריכת משימה' : 'משימה חדשה'}</DialogTitle>
          </DialogHeader>
          {editingTask && (
            <div className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label className="text-xs">שם המשימה</Label>
                <Input value={editingTask.title || ''} onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">מכרז</Label>
                <Select value={editingTask.tender_id || ''} onValueChange={(v) => setEditingTask({ ...editingTask, tender_id: v })}>
                  <SelectTrigger><SelectValue placeholder="בחר מכרז" /></SelectTrigger>
                  <SelectContent>
                    {tenders.map((t) => <SelectItem key={t.id} value={t.id}>{t.tender_name || 'ללא שם'}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">תאריך יעד</Label>
                <Input type="date" value={editingTask.due_date || ''} onChange={(e) => setEditingTask({ ...editingTask, due_date: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">אחראי</Label>
                <Input value={editingTask.assigned_to || ''} onChange={(e) => setEditingTask({ ...editingTask, assigned_to: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">תיאור</Label>
                <Input value={editingTask.description || ''} onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })} />
              </div>
              <Button onClick={() => saveMutation.mutate(editingTask)} disabled={saveMutation.isPending} className="w-full gap-2">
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

export default WorkPlanPage;
