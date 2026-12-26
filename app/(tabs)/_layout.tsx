import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { useLanguage } from '@/hooks/useLanguage';
import { colors, textStyle } from '@/theme';

const tabs = [
  { name: 'index', key: 'home', icon: 'house' },
  { name: 'expenses', key: 'expenses', icon: 'wallet' },
  { name: 'clients', key: 'clients', icon: 'users' },
  { name: 'creations', key: 'creations', icon: 'shirt' },
  { name: 'reports', key: 'reports', icon: 'chart-pie' },
] as const satisfies readonly { name: string; key: string; icon: IconName }[];

export default function TabsLayout() {
  const { t } = useTranslation();
  const { isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  const isNarrow = useWindowDimensions().width < 360;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.burgundy,
        tabBarInactiveTintColor: colors.brown,
        tabBarAllowFontScaling: false,
        tabBarStyle: {
          height: 72 + insets.bottom,
          paddingTop: 8,
          backgroundColor: colors.white,
          borderTopColor: colors.beige,
        },
        tabBarLabelStyle: {
          fontFamily: textStyle('label', isRTL).fontFamily,
          fontSize: isNarrow ? 11 : 13,
          lineHeight: 20,
          marginHorizontal: 0,
        },
        tabBarItemStyle: { paddingHorizontal: 0 },
      }}
    >
      {tabs.map(({ name, key, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: t(`tabs.${key}`),
            tabBarIcon: ({ focused }) => (
              <Icon name={icon} color={focused ? 'burgundy' : 'textSecondary'} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
