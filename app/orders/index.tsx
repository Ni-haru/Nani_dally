import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { Chips } from '@/components/Chips';
import { OrderRow } from '@/components/OrderRow';
import { ListScreen } from '@/components/Screen';
import type { OrderStatus } from '@/features/orders/types';
import { useLoad } from '@/hooks/useLoad';

const groups = {
  all: undefined,
  active: ['pending', 'in_progress'],
  ready: ['ready'],
  done: ['delivered', 'cancelled'],
} as const satisfies Record<string, readonly OrderStatus[] | undefined>;

export default function OrdersScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const { show } = useLocalSearchParams<{ show?: string }>();
  const [group, setGroup] = useState<keyof typeof groups>(
    show === 'active' || show === 'ready' ? show : 'all',
  );
  const [search, setSearch] = useState('');
  const orders = useLoad(
    useCallback(
      () => services.orders.list({ statuses: groups[group], search }),
      [services, group, search],
    ),
  );
  return (
    <ListScreen
      title={t('orders.title')}
      showBack
      state={orders}
      search={{ value: search, onChange: setSearch, placeholder: t('orders.search') }}
      filtered={group !== 'all'}
      add={{ label: t('orders.add'), href: '/orders/edit' }}
      empty={{ icon: 'clipboard-list', title: t('orders.emptyTitle'), text: t('orders.emptyText') }}
      renderItem={(order) => <OrderRow order={order} />}
      top={
        <Chips
          label={t('orders.status')}
          value={group}
          onChange={setGroup}
          options={[
            { value: 'all', label: t('common.all') },
            { value: 'active', label: t('orders.active') },
            { value: 'ready', label: t('status.ready') },
            { value: 'done', label: t('orders.done') },
          ]}
        />
      }
    />
  );
}
