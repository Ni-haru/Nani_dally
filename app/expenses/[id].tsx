import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { AmountText } from '@/components/Amount';
import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DataScreen } from '@/components/DataScreen';
import { PhotoGallery } from '@/components/PhotoGallery';
import { RecordActions } from '@/components/RecordActions';
import { Fact } from '@/components/Section';
import { useFormat } from '@/hooks/useFormat';

export default function ExpenseScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => services.expenses.get(id), [services, id]);
  return (
    <DataScreen title={t('expenses.one')} load={load}>
      {(expense) => (
        <>
          <Card>
            <AppText variant="heading">{expense.description}</AppText>
            <AmountText amount={expense.amountMinor} />
          </Card>
          <Card>
            <Fact label={t('expenses.type')} value={t(`expenses.${expense.type}`)} />
            <Fact
              label={t('expenses.category')}
              value={format.category(expense.categoryKey, expense.categoryName)}
            />
            <Fact label={t('common.date')} value={format.fullDate(expense.spentOn)} />
            <Fact label={t('common.time')} value={expense.spentTime} />
            {expense.notes ? <AppText>{expense.notes}</AppText> : null}
          </Card>
          <PhotoGallery photos={[expense.receiptPath]} />
          {expense.materialId ? (
            <>
              <AppText>{t('rules.purchaseExpense')}</AppText>
              <Button
                icon="package"
                label={t('expenses.openMaterial')}
                onPress={() => router.push(`/materials/${expense.materialId}`)}
              />
            </>
          ) : (
            <RecordActions
              editLabel={t('expenses.edit')}
              editHref={`/expenses/edit?id=${id}`}
              deleteLabel={t('expenses.delete')}
              deleteText={t('expenses.deleteText')}
              onDelete={() => services.expenses.remove(id)}
            />
          )}
        </>
      )}
    </DataScreen>
  );
}
