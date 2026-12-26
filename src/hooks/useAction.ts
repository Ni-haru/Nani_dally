import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/Toast';
import { RuleError } from '@/utils/ruleError';

/**
 * Runs something that changes data, and always says how it went.
 * Returns whether it worked. A second tap while it runs is ignored.
 */
export function useAction() {
  const { t } = useTranslation();
  const showToast = useToast();
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  const run = useCallback(
    async (action: () => Promise<unknown>, successMessage?: string): Promise<boolean> => {
      if (running.current) return false;
      running.current = true;
      setBusy(true);
      try {
        await action();
        if (successMessage) showToast(successMessage);
        return true;
      } catch (error) {
        if (error instanceof RuleError) {
          showToast(t(`rules.${error.rule}`), 'error');
        } else {
          console.error('Action failed', error);
          showToast(t('errors.actionFailed'), 'error');
        }
        return false;
      } finally {
        running.current = false;
        setBusy(false);
      }
    },
    [showToast, t],
  );

  return { run, busy };
}
