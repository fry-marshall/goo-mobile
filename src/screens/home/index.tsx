import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Skeleton } from '@/components/skeleton';
import { Text } from '@/components/text';
import { displayName } from '@/features/account/display-name';
import { useMe } from '@/features/account/use-me';
import { getErrorMessage } from '@/features/errors/messages';
import { pickHomeBanner } from '@/features/home/home-banner';
import { groupRentals } from '@/features/home/rental-groups';
import { rentalsRoundCount } from '@/features/home/rentals-round-count';
import { useFreeVehiclesCount } from '@/features/home/use-free-vehicles-count';
import { useHomeRentals } from '@/features/home/use-home-rentals';
import { useLatestVehicles } from '@/features/home/use-latest-vehicles';
import { useDeviceLocation } from '@/features/location/use-device-location';
import { useSessionStore } from '@/features/session/session-store';
import { openGooWhatsApp } from '@/lib/links';
import { ActionRounds } from '@/screens/home/action-rounds';
import { HomeBanner } from '@/screens/home/home-banner';
import { HomeHeader } from '@/screens/home/home-header';
import { LatestCars } from '@/screens/home/latest-cars';
import { RentalSections } from '@/screens/home/rental-sections';
import { colors, fontSize, sizes, spacing } from '@/theme';

export function HomeScreen() {
  const refreshControl = usePullToRefresh();
  const isSignedIn = useSessionStore((state) => state.status === 'signedIn');
  const { location, permission, locating, request } = useDeviceLocation();
  // The count waits for the permission answer and a first position, so it is asked around the
  // right point; the panel itself never waits for the position (Shallmar, 13/12).
  const countReady = permission !== 'unknown' && (!locating || location !== null);
  const freeCars = useFreeVehiclesCount(location, countReady);
  const rentals = useHomeRentals(isSignedIn);
  const me = useMe(isSignedIn);
  const account = useSessionStore((state) =>
    state.status === 'signedIn' ? (state.profile?.phone ?? 'signedIn') : null,
  );
  const latestCars = useLatestVehicles(account);
  const insets = useSafeAreaInsets();

  // Back on the home screen, the count and the rentals are asked again: a car may have gone
  // online, or a request been answered, while another screen was open.
  const firstFocus = useRef(true);
  const { refetch: refetchFreeCars } = freeCars;
  const { refetch: refetchRentals } = rentals;
  const { refetch: refetchLatestCars } = latestCars;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      if (countReady) void refetchFreeCars();
      if (isSignedIn) void refetchRentals();
      void refetchLatestCars();
    }, [countReady, isSignedIn, refetchFreeCars, refetchRentals, refetchLatestCars]),
  );

  const { banner, otherRentalsCount, others } = pickHomeBanner(rentals.data, {
    count: freeCars.data?.total,
    area: freeCars.data?.area ?? null,
  });
  const groups = rentals.data ? groupRentals(rentals.data) : null;
  const hasRentals =
    !!groups && groups.toDo.length + groups.upcoming.length + groups.done.length > 0;
  const rentalsLoading = isSignedIn && rentals.isPending;
  // The top is the white panel of the prototype, edge to edge under the status bar.
  const showPanel = !rentalsLoading && permission !== 'unknown';
  const avatar =
    isSignedIn && me.data ? (
      <Avatar name={displayName(me.data)} onPress={() => router.push('/account')} />
    ) : null;

  function renderTop() {
    if (rentalsLoading || permission === 'unknown') return <Skeleton variant="header" />;
    if (banner.kind !== 'freeCars') {
      return (
        <View style={styles.panel}>
          <HomeBanner
            banner={banner}
            otherRentalsCount={otherRentalsCount}
            others={others}
            avatar={avatar}
            topInset={insets.top}
          />
        </View>
      );
    }
    return (
      <View style={styles.panel}>
        <HomeHeader
          area={banner.area}
          hasLocation={location !== null || locating}
          onAskLocation={() => void request()}
          avatar={avatar}
          topInset={insets.top}
        />
      </View>
    );
  }

  function renderRentals() {
    if (!isSignedIn || rentals.isPending) return null;
    if (rentals.isError) {
      return (
        <ErrorState
          message={getErrorMessage(rentals.error)}
          onRetry={() => void rentals.refetch()}
        />
      );
    }
    if (!groups || !hasRentals) {
      return <EmptyState title="Mes locations" message="Vos locations s'afficheront ici." />;
    }
    return <RentalSections groups={groups} />;
  }

  return (
    <SafeAreaView style={styles.container} edges={showPanel ? [] : ['top']}>
      <ScrollView
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {avatar && !showPanel ? <View style={styles.topBar}>{avatar}</View> : null}
        {renderTop()}
        {rentalsLoading ? null : (
          <ActionRounds
            isSignedIn={isSignedIn}
            rentalsCount={rentalsRoundCount(rentals.data?.summary)}
            showRent={banner.kind !== 'freeCars'}
            hasVehicles={me.data?.has_vehicles ?? false}
          />
        )}
        {/* The latest cars on GoO, under the rounds (Shallmar, 6/12, variante A). Hidden while
            loading, empty or failed: the rest of the home screen does not depend on them. */}
        {rentalsLoading ? null : <LatestCars cars={latestCars.data ?? []} />}
        <View>{renderRentals()}</View>
        {isSignedIn ? null : (
          // No « Aide » round any more: a visitor has no Mon compte, so help stays here.
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Besoin d'aide ? Écrire à GoO"
            onPress={() => void openGooWhatsApp()}
            style={styles.help}
          >
            <Text style={styles.helpText}>
              {"Besoin d'aide ? "}
              <Text style={styles.helpLink}>Écrire à GoO</Text>
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.xl },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end' },
  panel: { marginHorizontal: -spacing.xl, marginTop: -spacing.xl },
  help: { minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center' },
  helpText: { fontSize: fontSize.small, color: colors.textMuted, textAlign: 'center' },
  helpLink: { fontWeight: '700', color: colors.link },
});
