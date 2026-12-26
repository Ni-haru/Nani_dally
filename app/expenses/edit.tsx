import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { DataScreen } from '@/components/DataScreen';
import {
  FormChips,
  FormDate,
  FormMoney,
  FormPhoto,
  FormSelect,
  FormText,
  FormTime,
  SaveButton,
} from '@/components/form';
import { expenseSchema } from '@/features/expenses/schema';
import type { Expense, ExpenseType } from '@/features/expenses/types';
import { useAction } from '@/hooks/useAction';
import { useFormat } from '@/hooks/useFormat';
import { useLoad } from '@/hooks/useLoad';
import { useSaveForm } from '@/hooks/useSaveForm';
import { toDayKey, toTimeKey } from '@/utils/date';

export default function EditExpenseScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const { id, type } = useLocalSearchParams<{ id?: string; type?: string }>();
  const load = useCallback(
    async () => (id ? services.expenses.get(id) : undefined),
    [services, id],
  );
  return (
    <DataScreen title={id ? t('expenses.edit') : t('expenses.add')} load={load}>
      {(expense) => (
        <ExpenseForm
          expense={expense}
          // Everyday spending unless she says otherwise.
          startingType={type === 'business' ? 'business' : 'personal'}
        />
      )}
    </DataScreen>
  );
}

interface ExpenseFormProps {
  expense?: Expense;
  startingType: ExpenseType;
}

function ExpenseForm({ expense, startingType }: ExpenseFormProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const { run } = useAction();
  const { control, setValue, ...form } = useSaveForm(
    expenseSchema,
    {
      description: expense?.description ?? '',
      amountMinor: expense?.amountMinor ?? null,
      spentOn: expense?.spentOn ?? toDayKey(new Date()),
      spentTime: expense?.spentTime ?? toTimeKey(new Date()),
      type: expense?.type ?? startingType,
      categoryId: expense?.categoryId ?? null,
      receiptPath: expense?.receiptPath ?? null,
      notes: expense?.notes ?? '',
    },
    (values) =>
      expense ? services.expenses.update(expense.id, values) : services.expenses.create(values),
  );
  const type = useWatch({ control, name: 'type' });
  const categories = useLoad(useCallback(() => services.categories.list(type), [services, type]));

  return (
    <>
      <FormChips
        control={control}
        name="type"
        label={t('expenses.type')}
        options={format.areas}
        onChanged={() => setValue('categoryId', null)}
      />
      <FormMoney control={control} name="amountMinor" label={t('expenses.amount')} />
      <FormText control={control} name="description" label={t('expenses.description')} />
      <FormSelect
        control={control}
        name="categoryId"
        label={t('expenses.category')}
        placeholder={t('common.choose')}
        options={format.categoryOptions(categories.status === 'ready' ? categories.data : [])}
        createLabel={t('expenses.newCategory')}
        onCreate={async (name) => {
          let created: string | null = null;
          await run(async () => {
            created = await services.categories.create(type, name);
          });
          if (categories.status === 'ready') categories.reload();
          return created;
        }}
      />
      <FormDate control={control} name="spentOn" label={t('common.date')} />
      <FormTime control={control} name="spentTime" label={t('common.time')} />
      <FormPhoto control={control} name="receiptPath" label={t('expenses.receipt')} />
      <FormText control={control} name="notes" label={t('common.notes')} multiline />
      <SaveButton {...form} />
    </>
  );
}
