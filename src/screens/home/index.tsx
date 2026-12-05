import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Skeleton } from '@/components/skeleton';
import { displayName } from '@/features/account/display-name';
import { useMe } from '@/features/account/use-me';
import { getErrorMessage } from '@/features/errors/messages';
import { pickHomeBanner } from '@/features/home/home-banner';
import { groupRentals } from '@/features/home/rental-groups';
import { rentalsRoundCount } from '@/features/home/rentals-round-count';
import { useFreeVehiclesCount } from '@/features/home/use-free-vehicles-count';
import { useHomeRentals } from '@/features/home/use-home-rentals';
import { useDeviceLocation } from '@/features/location/use-device-location';
import { useSessionStore } from '@/features/session/session-store';
import { ActionRounds } from '@/screens/home/action-rounds';
import { HomeBanner } from '@/screens/home/home-banner';
import { HomeHeader } from '@/screens/home/home-header';
import { RentalSections } from '@/screens/home/rental-sections';
import { colors, spacing } from '@/theme';

export function HomeScreen() {
  const refreshControl = usePullToRefresh();
  const isSignedIn = useSessionStore((state) => state.status === 'signedIn');
  const { location, permission, request } = useDeviceLocation();
  // The count waits for the permission answer, so it is asked once, around the right point.
  const countReady = permission !== 'unknown';
  const freeCars = useFreeVehiclesCount(location, countReady);
  const rentals = useHomeRentals(isSignedIn);
  const me = useMe(isSignedIn);
  const insets = useSafeAreaInsets();

  // Back on the home screen, the count and the rentals are asked again: a car may have gone
  // online, or a request been answered, while another screen was open.
  const firstFocus = useRef(true);
  const { refetch: refetchFreeCars } = freeCars;
  const { refetch: refetchRentals } = rentals;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      if (countReady) void refetchFreeCars();
      if (isSignedIn) void refetchRentals();
    }, [countReady, isSignedIn, refetchFreeCars, refetchRentals]),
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
          hasLocation={location !== null}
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
        <View>{renderRentals()}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.xl },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end' },
  panel: { marginHorizontal: -spacing.xl, marginTop: -spacing.xl },
});
