import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerOptions,
} from 'expo-image-picker';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { useToast } from '@/components/Toast';

import { useAction } from './useAction';

const options: ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };

/** Takes or chooses photos and copies them into the app. */
export function usePhotoPicker(onPicked: (names: string[]) => void) {
  const { t } = useTranslation();
  const { services } = useApp();
  const showToast = useToast();
  const { run, busy } = useAction();

  const pick = (source: 'camera' | 'library', multiple = false) =>
    run(async () => {
      if (source === 'camera' && !(await requestCameraPermissionsAsync()).granted) {
        showToast(t('photos.cameraRefused'), 'error');
        return;
      }
      const result =
        source === 'camera'
          ? await launchCameraAsync(options)
          : await launchImageLibraryAsync({ ...options, allowsMultipleSelection: multiple });
      if (result.canceled) return;
      const names: string[] = [];
      for (const { uri } of result.assets) names.push(await services.photos.save(uri));
      onPicked(names);
    });

  return { pick, busy };
}
