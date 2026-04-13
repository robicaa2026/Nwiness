import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tender } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Clock, AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();

  const { data: orgUnits = [] } = useQuery({
    queryKey: ['org_structure_all'],
    queryFn: async () => {
      const { data, error } = await supabase.from('org_structure').select('*');
      if (error) throw error;
      return data;
    },
  });

  const { data: systemUsers = [] } = useQuery({
    queryKey: ['system_users_all'],
    queryFn: async () => {
      const { data, error } = await supabase.from('system_users').select('id, org_unit_id');
      if (error) throw error;
      return data;
    },
  });

  const { data: allTenders = [] } = useQuery({
    queryKey: ['tenders_dashboard'],
    queryFn: async () => {
      const { data, error } = await supabase.from('tenders').select('*');
      if (error) throw error;
      return data as Tender[];
    },
  });

  // Get all descendant org unit IDs
  const getDescendantIds = (parentId: string): string[] => {
    const children = orgUnits.filter(u => u.parent_id === parentId);
    const ids: string[] = [parentId];
    for (const child of children) {
      ids.push(...getDescendantIds(child.id));
    }
    return ids;
  };

  const userOrgUnit = orgUnits.find(u => u.id === user?.org_unit_id);
  const isAdmin = userOrgUnit?.parent_id === null;

  const allowedUserIds = (() => {
    if (!user?.org_unit_id || isAdmin) return null;
    const allowedOrgIds = new Set(getDescendantIds(user.org_unit_id));
    return new Set(systemUsers.filter(u => u.org_unit_id && allowedOrgIds.has(u.org_unit_id)).map(u => u.id));
  })();

  const tenders = (allowedUserIds
    ? allTenders.filter(t => t.created_by && allowedUserIds.has(t.created_by))
    : allTenders
  ).filter(t => t.status !== 'cancelled');

  const stats = {
    total: tenders.length,
    new: tenders.filter((t) => t.status === 'new').length,
    inProgress: tenders.filter((t) => ['drb1', 'drb2', 'drb3'].includes(t.status)).length,
    done: tenders.filter((t) => t.status === 'done').length,
    overdue: tenders.filter((t) => t.submission_date && new Date(t.submission_date) < new Date() && t.status !== 'done').length,
  };

  const totalScope = tenders.reduce((sum, t) => sum + (t.estimated_scope || 0), 0);

  const statCards = [
    { label: 'סה"כ מכרזים', value: stats.total, icon: FileText, color: 'text-accent' },
    { label: 'חדשים', value: stats.new, icon: Clock, color: 'text-accent' },
    { label: 'בתהליך', value: stats.inProgress, icon: TrendingUp, color: 'text-warning' },
    { label: 'הושלמו', value: stats.done, icon: CheckCircle, color: 'text-success' },
    { label: 'חריגים בתאריך', value: stats.overdue, icon: AlertTriangle, color: 'text-destructive' },
  ];

  const statusLabels: Record<string, string> = {
    new: 'חדש',
    drb1: 'DRB1',
    drb2: 'DRB2',
    drb3: 'DRB3',
    done: 'גמר טיפול',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">לוח בקרה</h1>
        <p className="text-muted-foreground">שלום {user?.username}, הנה סיכום המכרזים שלך</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => (
          <Card key={card.label} className="border shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`p-2.5 rounded-xl bg-muted ${card.color}`}>
                <card.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{card.value}</p>
                <p className="text-xs text-muted-foreground">{card.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Status distribution - moved up */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">התפלגות לפי סטטוס</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 h-8 rounded-lg overflow-hidden">
            {Object.entries(statusLabels).map(([key, label]) => {
              const count = tenders.filter((t) => t.status === key).length;
              const pct = stats.total > 0 ? (count / stats.total) * 100 : 0;
              if (pct === 0) return null;
              const colors: Record<string, string> = {
                new: 'bg-accent',
                drb1: 'bg-primary',
                drb2: 'bg-primary/80',
                drb3: 'bg-primary/60',
                done: 'bg-green-500',
              };
              return (
                <div
                  key={key}
                  className={`${colors[key]} flex items-center justify-center text-xs text-white font-medium`}
                  style={{ width: `${pct}%` }}
                  title={`${label}: ${count}`}
                >
                  {pct > 10 && label}
                </div>
              );
            })}
          </div>
          <div className="flex gap-4 mt-3 flex-wrap">
            {Object.entries(statusLabels).map(([key, label]) => {
              const count = tenders.filter((t) => t.status === key).length;
              return (
                <span key={key} className="text-xs text-muted-foreground">
                  {label}: {count}
                </span>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">היקף כולל מוערך</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gradient">{totalScope.toLocaleString('he-IL')} אלפי ₪</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">מכרזים קרובים להגשה</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {tenders
              .filter((t) => t.submission_date && new Date(t.submission_date) >= new Date() && t.status !== 'done')
              .sort((a, b) => new Date(a.submission_date!).getTime() - new Date(b.submission_date!).getTime())
              .slice(0, 5)
              .map((t) => {
                const daysLeft = Math.ceil(
                  (new Date(t.submission_date!).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                );
                return (
                  <div key={t.id} className="flex justify-between items-center text-sm py-1 border-b last:border-0">
                    <span className="font-medium">{t.tender_name || 'ללא שם'}</span>
                    <span className={daysLeft <= 7 ? 'text-destructive font-bold' : 'text-muted-foreground'}>
                      {daysLeft} ימים
                    </span>
                  </div>
                );
              })}
            {tenders.filter((t) => t.submission_date && new Date(t.submission_date) >= new Date() && t.status !== 'done').length === 0 && (
              <p className="text-muted-foreground text-sm">אין מכרזים קרובים להגשה</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
