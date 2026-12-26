import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useApp } from '@/components/AppProvider';
import type { DashboardSummary } from '@/services/dashboardService';

/** Reads the totals again every time the home page is opened. */
export function useDashboard() {
  const { services } = useApp();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setSummary(await services.dashboard.getSummary(new Date()));
      setFailed(false);
    } catch (error) {
      console.error('Could not load the dashboard', error);
      setFailed(true);
    }
  }, [services]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { summary, failed, reload: load };
}
