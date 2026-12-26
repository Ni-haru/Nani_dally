import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { Chips } from '@/components/Chips';
import { CreationCard } from '@/components/CreationCard';
import { Row } from '@/components/Row';
import { ListScreen } from '@/components/Screen';
import { creationStatuses, type CreationStatus } from '@/features/creations/types';
import { useLoad } from '@/hooks/useLoad';

const links = [
  { icon: 'calculator', title: 'pricing.title', href: '/calculator' },
  { icon: 'layers', title: 'materials.title', href: '/materials' },
  { icon: 'book-open', title: 'catalog.title', href: '/catalog' },
] as const;

export default function CreationsScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<CreationStatus | 'all'>('all');
  const creations = useLoad(
    useCallback(
      () => services.creations.list({ search, status: status === 'all' ? undefined : status }),
      [services, search, status],
    ),
  );
  return (
    <ListScreen
      title={t('creations.title')}
      columns={2}
      state={creations}
      search={{ value: search, onChange: setSearch, placeholder: t('creations.search') }}
      filtered={status !== 'all'}
      add={{ label: t('creations.add'), href: '/creations/edit' }}
      empty={{ icon: 'shirt', title: t('creations.emptyTitle'), text: t('creations.emptyText') }}
      renderItem={(creation) => (
        <CreationCard
          creation={creation}
          onPress={() => router.push(`/creations/${creation.id}`)}
        />
      )}
      top={
        <>
          {links.map(({ icon, title, href }) => (
            <Row key={href} icon={icon} title={t(title)} onPress={() => router.push(href)} />
          ))}
          <Chips
            label={t('creations.status')}
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: t('common.all') },
              ...creationStatuses.map((value) => ({ value, label: t(`status.${value}`) })),
            ]}
          />
        </>
      }
    />
  );
}
