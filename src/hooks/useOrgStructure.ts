import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { OrgUnit } from '@/types';

export const useOrgStructure = () => {
  return useQuery({
    queryKey: ['org_structure'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('org_structure')
        .select('*')
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data as OrgUnit[];
    },
  });
};

export const buildTree = (items: OrgUnit[]): OrgUnit[] => {
  const map = new Map<string, OrgUnit>();
  const roots: OrgUnit[] = [];

  items.forEach((item) => {
    map.set(item.id, { ...item, children: [] });
  });

  items.forEach((item) => {
    const node = map.get(item.id)!;
    if (item.parent_id && map.has(item.parent_id)) {
      map.get(item.parent_id)!.children!.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
};
