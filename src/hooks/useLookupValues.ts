import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { LookupValue } from '@/types';

export const useLookupValues = (category: string) => {
  return useQuery({
    queryKey: ['lookup_values', category],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lookup_values')
        .select('*')
        .eq('category', category)
        .eq('is_active', true)
        .order('sort_order');
      if (error) throw error;
      return data as LookupValue[];
    },
  });
};

export const useAllLookupCategories = () => {
  return useQuery({
    queryKey: ['lookup_categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lookup_values')
        .select('category')
        .order('category');
      if (error) throw error;
      const categories = [...new Set(data.map((d: any) => d.category))];
      return categories;
    },
  });
};
