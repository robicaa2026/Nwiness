import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { OrgUnit } from '@/types';
import { useOrgStructure, buildTree } from '@/hooks/useOrgStructure';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, ChevronLeft, Building2, Trash2, Edit2, Save } from 'lucide-react';

const orgFields = [
  { key: 'manager', label: 'מנהל' },
  { key: 'legal_advisor', label: 'יועץ משפטי' },
  { key: 'finance_manager', label: 'מנהל פיננסי' },
  { key: 'cto', label: 'CTO' },
  { key: 'deputy_ceo', label: 'משנה למנכ"ל' },
] as const;

/** Walk up the tree to find the first non-empty value for a field */
const resolveField = (node: OrgUnit, field: string, allUnits: OrgUnit[]): string => {
  const val = (node as any)[field];
  if (val) return val;
  if (node.parent_id) {
    const parent = allUnits.find(u => u.id === node.parent_id);
    if (parent) return resolveField(parent, field, allUnits);
  }
  return '';
};

const OrgTreeNode = ({ node, level, allUnits, onAdd, onDelete, onEdit, canEdit }: {
  node: OrgUnit;
  level: number;
  allUnits: OrgUnit[];
  onAdd: (parentId: string) => void;
  onDelete: (id: string) => void;
  onEdit: (unit: OrgUnit) => void;
  canEdit: boolean;
}) => {
  const [expanded, setExpanded] = useState(true);
  const levelLabels = ['ADMIN', 'חברה', 'קבוצה', 'חטיבה', 'הזדמנות'];

  return (
    <div className="mr-0" style={{ marginRight: `${level * 20}px` }}>
      <div className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-muted/50 group">
        {node.children && node.children.length > 0 ? (
          <button onClick={() => setExpanded(!expanded)} className="text-muted-foreground">
            <ChevronLeft className={`w-4 h-4 transition-transform ${expanded ? '-rotate-90' : ''}`} />
          </button>
        ) : (
          <div className="w-4" />
        )}
        <Building2 className="w-4 h-4 text-accent flex-shrink-0" />
        <span className="text-sm font-medium">{node.name}</span>
        <span className="text-xs text-muted-foreground">({levelLabels[level] || `רמה ${level}`})</span>
        {/* Show resolved fields inline */}
        {orgFields.map(f => {
          const resolved = resolveField(node, f.key, allUnits);
          const isOwn = !!(node as any)[f.key];
          if (!resolved) return null;
          return (
            <span key={f.key} className={`text-xs ${isOwn ? 'text-foreground' : 'text-muted-foreground italic'}`}>
              {f.label}: {resolved}
            </span>
          );
        })}
        {canEdit && (
          <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => onEdit(node)}>
            <Edit2 className="w-3 h-3" />
          </Button>
        )}
        {canEdit && level < 4 && (
          <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => onAdd(node.id)}>
            <Plus className="w-3 h-3" />
          </Button>
        )}
        {canEdit && node.children?.length === 0 && level > 0 && (
          <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive" onClick={() => onDelete(node.id)}>
            <Trash2 className="w-3 h-3" />
          </Button>
        )}
      </div>
      {expanded && node.children?.map((child) => (
        <OrgTreeNode key={child.id} node={child} level={level + 1} allUnits={allUnits} onAdd={onAdd} onDelete={onDelete} onEdit={onEdit} canEdit={canEdit} />
      ))}
    </div>
  );
};

const OrgStructurePage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: units = [], isLoading } = useOrgStructure();
  const tree = buildTree(units);
  const canEdit = user?.permission_values === 'edit';

  const [dialogOpen, setDialogOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [editingUnit, setEditingUnit] = useState<OrgUnit | null>(null);
  const [editFields, setEditFields] = useState<Record<string, string>>({});

  const addMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('org_structure').insert({ name: newName, parent_id: parentId || null } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org_structure'] });
      toast.success('נוסף בהצלחה');
      setDialogOpen(false);
      setNewName('');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingUnit) return;
      const payload: any = { ...editFields };
      const { error } = await supabase.from('org_structure').update(payload).eq('id', editingUnit.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org_structure'] });
      toast.success('עודכן בהצלחה');
      setEditingUnit(null);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('org_structure').update({ is_active: false }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org_structure'] });
      toast.success('נמחק בהצלחה');
    },
  });

  const handleAdd = (pid: string) => {
    setParentId(pid);
    setDialogOpen(true);
  };

  const handleEdit = (unit: OrgUnit) => {
    setEditingUnit(unit);
    setEditFields({
      manager: unit.manager || '',
      legal_advisor: unit.legal_advisor || '',
      finance_manager: unit.finance_manager || '',
      cto: unit.cto || '',
      deputy_ceo: unit.deputy_ceo || '',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">מבנה ארגוני</h1>
        {canEdit && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" onClick={() => setParentId('')}>
                <Plus className="w-4 h-4" />
                הוסף יחידה
              </Button>
            </DialogTrigger>
            <DialogContent dir="rtl">
              <DialogHeader>
                <DialogTitle>הוספת יחידה ארגונית</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 pt-2">
                <div className="space-y-1">
                  <Label>שם היחידה</Label>
                  <Input value={newName} onChange={(e) => setNewName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>יחידת אב</Label>
                  <Select value={parentId} onValueChange={setParentId}>
                    <SelectTrigger><SelectValue placeholder="בחר יחידת אב" /></SelectTrigger>
                    <SelectContent>
                      {units.map((u) => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={() => addMutation.mutate()} disabled={!newName} className="w-full">
                  הוסף
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardContent className="p-4">
          {isLoading ? (
            <p className="text-muted-foreground">טוען...</p>
          ) : (
            tree.map((node) => (
              <OrgTreeNode
                key={node.id}
                node={node}
                level={0}
                allUnits={units}
                onAdd={handleAdd}
                onDelete={(id) => deleteMutation.mutate(id)}
                onEdit={handleEdit}
                canEdit={canEdit}
              />
            ))
          )}
        </CardContent>
      </Card>

      {/* Edit unit dialog */}
      <Dialog open={!!editingUnit} onOpenChange={(open) => { if (!open) setEditingUnit(null); }}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>עריכת {editingUnit?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            {orgFields.map(f => (
              <div key={f.key} className="space-y-1">
                <Label className="text-xs">{f.label}</Label>
                <Input
                  value={editFields[f.key] || ''}
                  onChange={(e) => setEditFields(prev => ({ ...prev, [f.key]: e.target.value }))}
                  placeholder={`ירש מרמה עליונה אם ריק`}
                />
              </div>
            ))}
            <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending} className="w-full gap-2">
              <Save className="w-4 h-4" />
              שמור
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrgStructurePage;
