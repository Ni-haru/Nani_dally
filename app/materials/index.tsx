import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { Row } from '@/components/Row';
import { ListScreen } from '@/components/Screen';
import { useFormat } from '@/hooks/useFormat';
import { useLoad } from '@/hooks/useLoad';

export default function MaterialsScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const materials = useLoad(useCallback(() => services.materials.list(search), [services, search]));
  return (
    <ListScreen
      title={t('materials.title')}
      showBack
      state={materials}
      search={{ value: search, onChange: setSearch, placeholder: t('materials.search') }}
      add={{ label: t('materials.add'), href: '/materials/edit' }}
      empty={{ icon: 'layers', title: t('materials.emptyTitle'), text: t('materials.emptyText') }}
      renderItem={(material) => (
        <Row
          icon="layers"
          photo={material.photoPath}
          title={material.name}
          detail={format.category(material.categoryKey, material.categoryName)}
          value={String(material.quantity)}
          valueDetail={format.unit(material.unit)}
          onPress={() => router.push(`/materials/${material.id}`)}
        />
      )}
    />
  );
}
