import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tender } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye } from 'lucide-react';

const statusFlow = ['new', 'drb1', 'drb2', 'drb3', 'done'];

const statusLabels: Record<string, string> = {
  new: 'חדש',
  drb1: 'DRB1',
  drb2: 'DRB2',
  drb3: 'DRB3',
  done: 'גמר טיפול',
  cancelled: 'בוטל',
};

const statusColors: Record<string, string> = {
  new: 'bg-accent text-accent-foreground',
  drb1: 'bg-primary text-primary-foreground',
  drb2: 'bg-primary/80 text-primary-foreground',
  drb3: 'bg-primary/60 text-primary-foreground',
  done: 'bg-green-600 text-white',
  cancelled: 'bg-destructive text-destructive-foreground',
};

const TendersList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  // Fetch org structure to determine user's subtree
  const { data: orgUnits = [] } = useQuery({
    queryKey: ['org_structure_all'],
    queryFn: async () => {
      const { data, error } = await supabase.from('org_structure').select('*');
      if (error) throw error;
      return data;
    },
  });

  // Fetch all system users to map created_by to org_unit
  const { data: systemUsers = [] } = useQuery({
    queryKey: ['system_users_all'],
    queryFn: async () => {
      const { data, error } = await supabase.from('system_users').select('id, org_unit_id');
      if (error) throw error;
      return data;
    },
  });

  const { data: tenders = [], isLoading } = useQuery({
    queryKey: ['tenders_list'],
    queryFn: async () => {
      const { data, error } = await supabase.from('tenders').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as Tender[];
    },
  });

  // Get all descendant org unit IDs for the current user
  const getDescendantIds = (parentId: string): string[] => {
    const children = orgUnits.filter(u => u.parent_id === parentId);
    const ids: string[] = [parentId];
    for (const child of children) {
      ids.push(...getDescendantIds(child.id));
    }
    return ids;
  };

  // Check if user's org unit is ADMIN (root node with no parent)
  const userOrgUnit = orgUnits.find(u => u.id === user?.org_unit_id);
  const isAdmin = userOrgUnit?.parent_id === null;

  // Filter tenders by org tree
  const allowedUserIds = (() => {
    if (!user?.org_unit_id || isAdmin) return null; // null = show all
    const allowedOrgIds = new Set(getDescendantIds(user.org_unit_id));
    return new Set(systemUsers.filter(u => u.org_unit_id && allowedOrgIds.has(u.org_unit_id)).map(u => u.id));
  })();

  const orgFilteredTenders = allowedUserIds
    ? tenders.filter(t => t.created_by && allowedUserIds.has(t.created_by))
    : tenders;

  const filtered = orgFilteredTenders.filter((t) => {
    if (t.status === 'cancelled') return false;
    const q = search.toLowerCase();
    return (
      !q ||
      t.tender_name?.toLowerCase().includes(q) ||
      t.customer_name?.toLowerCase().includes(q)
    );
  });

  const getDaysToSubmission = (date: string | null) => {
    if (!date) return null;
    return Math.ceil((new Date(date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">מכרזים</h1>
        <Button onClick={() => navigate('/tenders/new')} className="gap-2">
          <Plus className="w-4 h-4" />
          מכרז חדש
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="חיפוש לפי שם מכרז או לקוח..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pr-10"
        />
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">טוען...</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            {tenders.length === 0 ? 'אין מכרזים עדיין. לחץ על "מכרז חדש" כדי להתחיל.' : 'לא נמצאו תוצאות'}
          </CardContent>
        </Card>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50">
                <th className="text-right p-3 font-medium text-muted-foreground">שם המכרז</th>
                <th className="text-right p-3 font-medium text-muted-foreground">לקוח</th>
                <th className="text-right p-3 font-medium text-muted-foreground">שלב</th>
                <th className="text-right p-3 font-medium text-muted-foreground">שאלות הבהרה</th>
                <th className="text-right p-3 font-medium text-muted-foreground">תאריך הגשה</th>
                <th className="text-right p-3 font-medium text-muted-foreground">ימים להגשה</th>
                <th className="text-right p-3 font-medium text-muted-foreground">פעולות</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const daysLeft = getDaysToSubmission(t.submission_date);
                const isOverdue = daysLeft !== null && daysLeft < 0;
                const isCancelled = t.status === 'cancelled';
                const stageIdx = statusFlow.indexOf(t.status);
                return (
                  <tr key={t.id} className={`border-t hover:bg-muted/30 transition-colors ${isCancelled ? 'opacity-60' : ''}`}>
                    <td className="p-3 font-medium">{t.tender_name || '—'}</td>
                    <td className="p-3">{t.customer_name || '—'}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <Badge className={statusColors[t.status] || ''} variant="secondary">
                          {statusLabels[t.status] || t.status}
                        </Badge>
                        {!isCancelled && (
                          <div className="flex gap-0.5 items-center min-w-[60px]">
                            {statusFlow.map((s, i) => (
                              <div
                                key={s}
                                className={`flex-1 h-1.5 rounded-full ${i <= stageIdx ? 'bg-primary' : 'bg-muted'}`}
                                title={statusLabels[s]}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-3">{t.clarification_date || '—'}</td>
                    <td className={`p-3 ${isOverdue ? 'text-destructive font-bold' : ''}`}>
                      {t.submission_date || '—'}
                    </td>
                    <td className={`p-3 ${isOverdue ? 'text-destructive font-bold' : daysLeft !== null && daysLeft <= 7 ? 'text-warning font-medium' : ''}`}>
                      {daysLeft !== null ? (isOverdue ? `חלף (${Math.abs(daysLeft)} ימים)` : `${daysLeft} ימים`) : '—'}
                    </td>
                    <td className="p-3">
                      <Button variant="ghost" size="sm" onClick={() => navigate(`/tenders/${t.id}`)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TendersList;
