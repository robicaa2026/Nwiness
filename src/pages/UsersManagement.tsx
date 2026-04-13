import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { SystemUser } from '@/types';
import { useOrgStructure } from '@/hooks/useOrgStructure';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Edit2, Save, X } from 'lucide-react';

const permissionOptions = [
  { value: 'none', label: 'אין הרשאה' },
  { value: 'view', label: 'הרשאה לצפייה' },
  { value: 'edit', label: 'הרשאה לעדכון' },
];

const UsersManagement = () => {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { data: orgUnits = [] } = useOrgStructure();
  const canEdit = currentUser?.permission_users === 'edit';

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<SystemUser> | null>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['system_users'],
    queryFn: async () => {
      const { data, error } = await supabase.from('system_users').select('*').eq('is_active', true).order('username');
      if (error) throw error;
      return data as SystemUser[];
    },
  });

  const emptyUser: Partial<SystemUser> = {
    username: '', user_code: '', email: '', password: '', org_unit_id: null,
    permission_users: 'none', permission_values: 'none', permission_workplan: 'none',
  };

  // Helper: determine if an org unit is a "group" (level 2 in the hierarchy)
  const getOrgLevel = (unitId: string): number => {
    let level = 0;
    let current = orgUnits.find(u => u.id === unitId);
    while (current?.parent_id) {
      level++;
      current = orgUnits.find(u => u.id === current!.parent_id);
    }
    return level;
  };

  const saveMutation = useMutation({
    mutationFn: async (u: Partial<SystemUser>) => {
      if (!u.username || !u.user_code || !u.email || !u.password) throw new Error('נא למלא את כל השדות');
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(u.email!)) throw new Error('כתובת אימייל לא תקינה');

      // Validate: only 0 or 1 users per group-level org unit
      if (u.org_unit_id) {
        const unitLevel = getOrgLevel(u.org_unit_id);
        if (unitLevel === 2) { // "קבוצה" level
          const existingUser = users.find(
            usr => usr.org_unit_id === u.org_unit_id && usr.id !== u.id
          );
          if (existingUser) {
            throw new Error(`כבר קיים משתמש (${existingUser.username}) ביחידה ארגונית זו ברמת קבוצה`);
          }
        }
      }

      if (u.id) {
        const { error } = await supabase.from('system_users').update(u).eq('id', u.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('system_users').insert(u as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['system_users'] });
      toast.success('נשמר בהצלחה');
      setDialogOpen(false);
      setEditingUser(null);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const openEdit = (u: SystemUser) => {
    setEditingUser({ ...u });
    setDialogOpen(true);
  };

  const openNew = () => {
    setEditingUser({ ...emptyUser });
    setDialogOpen(true);
  };

  const setField = (field: string, value: any) => {
    setEditingUser((prev) => prev ? { ...prev, [field]: value } : null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">ניהול משתמשים</h1>
        {canEdit && (
          <Button className="gap-2" onClick={openNew}>
            <Plus className="w-4 h-4" />
            משתמש חדש
          </Button>
        )}
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">טוען...</p>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50">
                <th className="text-right p-3 font-medium text-muted-foreground">שם משתמש</th>
                <th className="text-right p-3 font-medium text-muted-foreground">קוד</th>
                <th className="text-right p-3 font-medium text-muted-foreground">אימייל</th>
                <th className="text-right p-3 font-medium text-muted-foreground">יחידה ארגונית</th>
                <th className="text-right p-3 font-medium text-muted-foreground">משתמשים</th>
                <th className="text-right p-3 font-medium text-muted-foreground">ערכים</th>
                <th className="text-right p-3 font-medium text-muted-foreground">ת. עבודה</th>
                <th className="text-right p-3 font-medium text-muted-foreground">כניסה אחרונה</th>
                {canEdit && <th className="text-right p-3 font-medium text-muted-foreground">פעולות</th>}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const orgName = orgUnits.find((o) => o.id === u.org_unit_id)?.name || '—';
                const permLabel = (v: string) => permissionOptions.find((p) => p.value === v)?.label || v;
                return (
                  <tr key={u.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-medium">{u.username}</td>
                    <td className="p-3">{u.user_code}</td>
                    <td className="p-3">{u.email}</td>
                    <td className="p-3">{orgName}</td>
                    <td className="p-3 text-xs">{permLabel(u.permission_users)}</td>
                    <td className="p-3 text-xs">{permLabel(u.permission_values)}</td>
                    <td className="p-3 text-xs">{permLabel(u.permission_workplan)}</td>
                    <td className="p-3 text-xs">{u.last_login ? new Date(u.last_login).toLocaleString('he-IL') : '—'}</td>
                    {canEdit && (
                      <td className="p-3">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(u)}>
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
        <DialogContent dir="rtl" className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingUser?.id ? 'עריכת משתמש' : 'משתמש חדש'}</DialogTitle>
          </DialogHeader>
          {editingUser && (
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">שם משתמש</Label>
                  <Input value={editingUser.username || ''} onChange={(e) => setField('username', e.target.value)} maxLength={30} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">קוד משתמש</Label>
                  <Input value={editingUser.user_code || ''} onChange={(e) => setField('user_code', e.target.value)} maxLength={8} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">אימייל</Label>
                  <Input type="email" value={editingUser.email || ''} onChange={(e) => setField('email', e.target.value)} maxLength={40} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">סיסמא</Label>
                  <Input value={editingUser.password || ''} onChange={(e) => setField('password', e.target.value)} maxLength={12} />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">מבנה ארגוני</Label>
                <Select value={editingUser.org_unit_id || ''} onValueChange={(v) => setField('org_unit_id', v)}>
                  <SelectTrigger><SelectValue placeholder="בחר..." /></SelectTrigger>
                  <SelectContent>
                    {orgUnits.map((o) => (
                      <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">ניהול משתמשים</Label>
                  <Select value={editingUser.permission_users || 'none'} onValueChange={(v) => setField('permission_users', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {permissionOptions.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">ניהול ערכים</Label>
                  <Select value={editingUser.permission_values || 'none'} onValueChange={(v) => setField('permission_values', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {permissionOptions.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">תוכנית עבודה</Label>
                  <Select value={editingUser.permission_workplan || 'none'} onValueChange={(v) => setField('permission_workplan', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {permissionOptions.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={() => saveMutation.mutate(editingUser)} disabled={saveMutation.isPending} className="w-full gap-2">
                <Save className="w-4 h-4" />
                {saveMutation.isPending ? 'שומר...' : 'שמור'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UsersManagement;
