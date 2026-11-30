import { Text } from 'react-native';

export type InAppNotification = { title: string; body: string; href: string | null };

export type InAppBannerProps = {
  notification: InAppNotification | null;
  onPress: (href: string) => void;
  onDismiss: () => void;
};

export function InAppBanner(_props: InAppBannerProps) {
  return <Text>InAppBanner</Text>;
}
