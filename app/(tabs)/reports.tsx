import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AmountCard, AmountFact } from '@/components/Amount';
import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { BarList } from '@/components/BarList';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chips } from '@/components/Chips';
import { Loaded } from '@/components/Loaded';
import { PeriodPicker, usePeriod } from '@/components/PeriodPicker';
import { Screen } from '@/components/Screen';
import { Divider, Fact, Section } from '@/components/Section';
import type { ExpenseType } from '@/features/expenses/types';
import { useExport } from '@/features/reports/useExport';
import { useAction } from '@/hooks/useAction';
import { useFormat } from '@/hooks/useFormat';
import { useLoad } from '@/hooks/useLoad';
import type { Report } from '@/services/reportService';
import type { DayRange } from '@/utils/date';

type View = ExpenseType | 'all';

interface PartProps {
  report: Report;
  range: DayRange;
}

export default function ReportsScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const [view, setView] = useState<View>('personal');
  const [period, setPeriod] = usePeriod();
  const { from, to } = period;
  const report = useLoad(
    useCallback(() => services.reports.getReport({ from, to }), [services, from, to]),
  );
  const Part = { personal: PersonalReport, business: BusinessReport, all: Overview }[view];
  return (
    <Screen title={t('reports.title')}>
      <Chips
        label={t('reports.view')}
        value={view}
        onChange={setView}
        options={[...format.areas, { value: 'all', label: t('reports.overview') }]}
      />
      <PeriodPicker value={period} onChange={setPeriod} />
      <Loaded state={report}>{(data) => <Part report={data} range={{ from, to }} />}</Loaded>
    </Screen>
  );
}

function Categories({ report, type }: { report: Report; type: ExpenseType }) {
  const { t } = useTranslation();
  const format = useFormat();
  const rows = report.expensesByCategory.filter((row) => row.type === type);
  return (
    <Section title={t('reports.byCategory')}>
      <Card>
        {rows.length ? (
          <BarList
            items={rows.map((row) => ({
              key: row.categoryId ?? 'none',
              label: format.category(row.categoryKey, row.categoryName),
              amount: row.totalMinor,
            }))}
          />
        ) : (
          <AppText>{t('reports.noExpenses')}</AppText>
        )}
      </Card>
    </Section>
  );
}

function PersonalReport({ report, range }: PartProps) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const { exportExpenses } = useExport();
  return (
    <>
      <AmountCard label={t('expenses.personalTotal')} amount={report.expensesByType.personal} />
      <Categories report={report} type="personal" />
      <Button
        icon="file-spreadsheet"
        variant="secondary"
        busy={busy}
        label={t('reports.exportExpenses')}
        onPress={() => void run(() => exportExpenses('personal', range))}
      />
    </>
  );
}

function BusinessReport({ report, range }: PartProps) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const { exportExpenses, exportOrders } = useExport();
  const loss = report.profitMinor < 0;
  return (
    <>
      <AmountCard label={t('reports.received')} amount={report.receivedMinor} />
      <Section title={t('reports.sales')}>
        <Card>
          <AmountFact label={t('reports.salesTotal')} amount={report.salesMinor} />
          <AmountFact label={t('reports.production')} amount={report.productionMinor} />
          <Divider />
          <AmountFact
            strong
            label={loss ? t('pricing.loss') : t('pricing.profit')}
            amount={Math.abs(report.profitMinor)}
          />
          {report.salesWithoutCost > 0 ? (
            <AppText variant="caption">
              {t('reports.withoutCost', { number: report.salesWithoutCost })}
            </AppText>
          ) : null}
          <AppText variant="caption">{t('reports.profitHint')}</AppText>
        </Card>
      </Section>
      <Section title={t('orders.title')}>
        <Card>
          <Fact label={t('reports.completed')} value={String(report.completedOrders)} />
          <Fact label={t('reports.activeNow')} value={String(report.activeOrders)} />
          <AmountFact label={t('reports.outstandingNow')} amount={report.outstandingMinor} />
        </Card>
      </Section>
      <Section title={t('reports.expenses')}>
        <Card>
          <AmountFact
            strong
            label={t('expenses.businessTotal')}
            amount={report.expensesByType.business}
          />
        </Card>
      </Section>
      <Categories report={report} type="business" />
      <Button
        icon="file-spreadsheet"
        variant="secondary"
        busy={busy}
        label={t('reports.exportExpenses')}
        onPress={() => void run(() => exportExpenses('business', range))}
      />
      <Button
        icon="file-spreadsheet"
        variant="secondary"
        busy={busy}
        label={t('reports.exportOrders')}
        onPress={() => void run(() => exportOrders(range))}
      />
    </>
  );
}

/** Money in and out of both areas. It mixes them only here, where she asked for it. */
function Overview({ report }: PartProps) {
  const { t } = useTranslation();
  const left = report.receivedMinor - report.expensesMinor;
  return (
    <>
      <AmountCard
        label={left < 0 ? t('reports.spentMore') : t('reports.left')}
        amount={Math.abs(left)}
      />
      <Card>
        <AmountFact label={t('reports.received')} amount={report.receivedMinor} />
        <Divider />
        <AmountFact label={t('expenses.personalTotal')} amount={report.expensesByType.personal} />
        <AmountFact label={t('expenses.businessTotal')} amount={report.expensesByType.business} />
        <Divider />
        <AmountFact strong label={t('reports.allExpenses')} amount={report.expensesMinor} />
      </Card>
      <AppText variant="caption">{t('reports.overviewHint')}</AppText>
    </>
  );
}
