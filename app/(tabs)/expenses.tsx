import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AmountCard } from '@/components/Amount';
import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Chips } from '@/components/Chips';
import { PeriodPicker, usePeriod } from '@/components/PeriodPicker';
import { Row } from '@/components/Row';
import { ListScreen } from '@/components/Screen';
import { SelectField } from '@/components/SelectField';
import type { ExpenseType } from '@/features/expenses/types';
import { useFormat } from '@/hooks/useFormat';
import { useLoad } from '@/hooks/useLoad';
import { spacing } from '@/theme';
import { toDayKey } from '@/utils/date';

export default function ExpensesScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const router = useRouter();
  const [type, setType] = useState<ExpenseType>('personal');
  const [period, setPeriod] = usePeriod();
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const { from, to } = period;

  const expenses = useLoad(
    useCallback(
      () => services.expenses.list({ from, to, type, categoryId, search }),
      [services, from, to, type, categoryId, search],
    ),
  );
  const categories = useLoad(useCallback(() => services.categories.list(type), [services, type]));
  const items = expenses.status === 'ready' ? expenses.data : [];

  return (
    <ListScreen
      title={t('expenses.title')}
      state={expenses}
      search={{ value: search, onChange: setSearch, placeholder: t('expenses.search') }}
      filtered={categoryId !== null}
      add={{ label: t('expenses.add'), href: `/expenses/edit?type=${type}` }}
      empty={{ icon: 'wallet', title: t('expenses.emptyTitle'), text: t('expenses.emptyText') }}
      renderItem={(expense, index) => (
        <View style={styles.item}>
          {items[index - 1]?.spentOn !== expense.spentOn ? (
            <AppText variant="heading" style={styles.day}>
              {expense.spentOn === toDayKey(new Date())
                ? t('common.today')
                : format.date(expense.spentOn)}
            </AppText>
          ) : null}
          <Row
            icon={type === 'personal' ? 'shopping-basket' : 'scissors'}
            photo={expense.receiptPath}
            title={expense.description}
            detail={format.category(expense.categoryKey, expense.categoryName)}
            value={format.money(expense.amountMinor)}
            valueDetail={format.ryal(expense.amountMinor)}
            onPress={() => router.push(`/expenses/${expense.id}`)}
          />
        </View>
      )}
      top={
        <>
          <Chips
            label={t('expenses.type')}
            value={type}
            options={format.areas}
            onChange={(next) => {
              setType(next);
              // Each area has its own categories.
              setCategoryId(null);
            }}
          />
          <PeriodPicker value={period} onChange={setPeriod} />
          <AmountCard
            label={t(`expenses.${type}Total`)}
            amount={items.reduce((sum, { amountMinor }) => sum + amountMinor, 0)}
          />
          <SelectField
            label={t('expenses.category')}
            placeholder={t('expenses.allCategories')}
            emptyOption={t('expenses.allCategories')}
            value={categoryId}
            onChange={setCategoryId}
            options={format.categoryOptions(categories.status === 'ready' ? categories.data : [])}
          />
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  item: { gap: spacing.sm },
  day: { marginTop: spacing.sm },
});
