import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import type { LoadState } from '@/hooks/useLoad';

import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { Loading } from './Loading';

/** Shown in place of data that is loading, failed, or was deleted. */
export function Unavailable({ state }: { state: LoadState<unknown> }) {
  const { t } = useTranslation();
  if (state.status === 'loading') return <Loading />;
  if (state.status === 'failed') {
    return (
      <EmptyState icon="circle-alert" title={t('errors.loadFailed')} text={t('errors.tryAgain')}>
        <Button label={t('common.retry')} onPress={state.reload} />
      </EmptyState>
    );
  }
  return <EmptyState icon="circle-alert" title={t('errors.notFound')} text={t('errors.deleted')} />;
}

interface LoadedProps<Data> {
  state: LoadState<Data | null>;
  children: (data: Data, reload: () => void) => ReactElement;
}

export function Loaded<Data>({ state, children }: LoadedProps<Data>) {
  if (state.status === 'ready' && state.data !== null) return children(state.data, state.reload);
  return <Unavailable state={state} />;
}
