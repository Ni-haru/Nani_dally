import type { ReactElement } from 'react';

import { useLoad } from '@/hooks/useLoad';

import { Loaded } from './Loaded';
import { Screen } from './Screen';

interface DataScreenProps<Data> {
  title: string | ((data: Data) => string);
  /** Wrap it in `useCallback`. `null` means that the record does not exist. */
  load: () => Promise<Data | null>;
  children: (data: Data, reload: () => void) => ReactElement;
}

/** A page about one saved thing, with its loading and error messages. */
export function DataScreen<Data>({ title, load, children }: DataScreenProps<Data>) {
  const state = useLoad(load);
  const data = state.status === 'ready' ? state.data : null;
  const text = typeof title === 'string' ? title : data !== null ? title(data) : '';
  return (
    <Screen title={text} showBack>
      <Loaded state={state}>{children}</Loaded>
    </Screen>
  );
}
