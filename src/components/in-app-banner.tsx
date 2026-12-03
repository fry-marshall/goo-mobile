import { StyleSheet, View } from 'react-native';

import { Nudge } from '@/components/nudge';

export type InAppNotification = { title: string; body: string; href: string | null };

export type InAppBannerProps = {
  notification: InAppNotification | null;
  onPress: (href: string) => void;
  onDismiss: () => void;
};

/** A payment to make gets the card, anything else the bell. */
function iconOf({ title, href }: InAppNotification): 'bell' | 'card' {
  return href?.includes('/pay') || /a dit oui|payer|payez/i.test(title) ? 'card' : 'bell';
}

/**
 * A notification received while the app is open, shown like the reminder: the card that rises
 * from the bottom with « Plus tard » (Shallmar, 3/12: « au bas de la page, c'était très bien »).
 */
export function InAppBanner({ notification, onPress, onDismiss }: InAppBannerProps) {
  if (!notification) return null;
  const { title, body, href } = notification;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Nudge
        icon={iconOf(notification)}
        count={1}
        title={title}
        text={body}
        actionLabel={href ? 'Voir' : "D'accord"}
        onAction={() => {
          onDismiss();
          if (href) onPress(href);
        }}
        onLater={onDismiss}
      />
    </View>
  );
}
