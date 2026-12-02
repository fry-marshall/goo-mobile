import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { BackHandler, Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';

import { colors, fontSize, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type CheckoutScreenProps = {
  rentalId: string;
  url: string;
  reference: string;
  method?: string;
};

// Jeko returns to API_URL/payments/return, which redirects to this deep link (contract,
// Architecture tab): its scheme is the API's, not the app variant's.
const RETURN_PATH = '://payment-return';

function isWebPage(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://') || url === 'about:blank';
}

/**
 * Jeko's hosted page in a webview (Q5). Leaving it (return, close button, Android back) never
 * cancels the payment: it goes to the result screen, which asks the API.
 */
export function CheckoutScreen({ rentalId, url, reference, method }: CheckoutScreenProps) {
  const left = useRef(false);

  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    router.replace({
      pathname: '/rentals/[id]/paid',
      params: method ? { id: rentalId, reference, method } : { id: rentalId, reference },
    });
  }, [rentalId, reference, method]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        leave();
        return true;
      });
      return () => subscription.remove();
    }, [leave]),
  );

  function onRequest(request: WebViewNavigation): boolean {
    if (request.url.includes(RETURN_PATH)) {
      leave();
      return false;
    }
    if (!isWebPage(request.url)) {
      // A mobile money app (Wave, Orange Money…) opened by Jeko's page.
      void Linking.openURL(request.url).catch(() => undefined);
      return false;
    }
    return true;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer"
          hitSlop={spacing.sm}
          onPress={leave}
          style={styles.close}
        >
          <Text style={styles.closeIcon}>✕</Text>
        </Pressable>
      </View>
      <WebView
        source={{ uri: url }}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={onRequest}
        startInLoadingState
        style={styles.page}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'flex-end', padding: spacing.sm },
  close: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: { fontSize: fontSize.title, color: colors.text },
  page: { flex: 1 },
});
