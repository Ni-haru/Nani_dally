import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { Row } from '@/components/Row';
import { ListScreen } from '@/components/Screen';
import { useLoad } from '@/hooks/useLoad';

export default function ClientsScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const clients = useLoad(useCallback(() => services.clients.list(search), [services, search]));
  return (
    <ListScreen
      title={t('clients.title')}
      state={clients}
      search={{ value: search, onChange: setSearch, placeholder: t('clients.search') }}
      add={{ label: t('clients.add'), href: '/clients/edit' }}
      empty={{ icon: 'users', title: t('clients.emptyTitle'), text: t('clients.emptyText') }}
      renderItem={(client) => (
        <Row
          icon="user"
          photo={client.photoPath}
          title={client.fullName}
          detail={client.phone}
          onPress={() => router.push(`/clients/${client.id}`)}
        />
      )}
    />
  );
}
