import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { BackHandler, Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';

import { isPaymentReturn, setPendingCheckout } from '@/features/payments/pending-checkout';
import { colors, fontSize, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type CheckoutScreenProps = {
  rentalId: string;
  url: string;
  reference: string;
  method?: string;
};

/**
 * Jeko's « × Fermer » is made for a popup or an iframe: it closes the window or writes to the
 * parent page, which a webview ignores, so the payer was stuck on the page (Shallmar, 2/12).
 * Both are passed to the app, which then leaves as with its own close button.
 */
export const CLOSE_BRIDGE = `(function () {
  var send = function () { window.ReactNativeWebView.postMessage('close'); };
  window.close = send;
  try { window.history.back = send; } catch (e) {}
  window.addEventListener('message', function (event) {
    var data = typeof event.data === 'string' ? event.data : JSON.stringify(event.data || '');
    if (/close|cancel/i.test(data)) send();
  });
  // Jeko's « × Fermer » does nothing in a webview: its touch is enough to leave.
  document.addEventListener('click', function (event) {
    var target = event.target && event.target.closest ? event.target.closest('button,a') : null;
    if (target && /^\\W*(fermer|annuler)\\s*$/i.test(target.textContent || '')) {
      setTimeout(send, 300);
    }
  }, true);
})();
true;`;

function isWebPage(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://') || url === 'about:blank';
}

/**
 * Jeko's hosted page in a webview (Q5). Leaving it (return, close button, Android back) never
 * cancels the payment: it goes to the result screen, which asks the API.
 */
export function CheckoutScreen({ rentalId, url, reference, method }: CheckoutScreenProps) {
  const left = useRef(false);

  useEffect(() => {
    setPendingCheckout({ rentalId, reference, method });
    return () => setPendingCheckout(null);
  }, [rentalId, reference, method]);

  // closed: the payer closed the page (Jeko's « Fermer », the ✕, back) rather than coming
  // back from Jeko: the result screen then says they did not pay, while still asking the API.
  const leave = useCallback(
    (closed = false) => {
      if (left.current) return;
      left.current = true;
      setPendingCheckout(null);
      router.replace({
        pathname: '/rentals/[id]/paid',
        params: {
          id: rentalId,
          reference,
          ...(method ? { method } : {}),
          ...(closed ? { closed: '1' } : {}),
        },
      });
    },
    [rentalId, reference, method],
  );

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        leave(true);
        return true;
      });
      return () => subscription.remove();
    }, [leave]),
  );

  // Jeko sends the payer to API_URL/payments/return, which redirects to goo-rentals://: the
  // first of the two seen ends the page (the redirect alone was missed on iOS, 5/12).
  function onRequest(request: WebViewNavigation): boolean {
    if (isPaymentReturn(request.url)) {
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
          onPress={() => leave(true)}
          style={styles.close}
        >
          <Text style={styles.closeIcon}>✕</Text>
        </Pressable>
      </View>
      <WebView
        source={{ uri: url }}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={onRequest}
        setSupportMultipleWindows={false}
        onOpenWindow={(event) => {
          // A link Jeko opens in a new window: the return ends the page, the rest stays here.
          const target = event.nativeEvent.targetUrl;
          if (isPaymentReturn(target)) leave();
          else if (!isWebPage(target)) void Linking.openURL(target).catch(() => undefined);
        }}
        injectedJavaScriptBeforeContentLoaded={CLOSE_BRIDGE}
        onMessage={(event) => {
          if (event.nativeEvent.data === 'close') leave(true);
        }}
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
