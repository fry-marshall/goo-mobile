import { Stack } from 'expo-router';

const SHEET = { presentation: 'formSheet', sheetGrabberVisible: true } as const;
const WINDOW = { presentation: 'transparentModal', animation: 'fade' } as const;

export default function PrivateLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="rentals/[id]/approved" options={WINDOW} />
      <Stack.Screen name="rentals/[id]/pay" options={SHEET} />
      <Stack.Screen name="rentals/[id]/checkout" options={{ presentation: 'modal' }} />
      <Stack.Screen name="rentals/[id]/rate" options={SHEET} />
      <Stack.Screen name="account/payout-accounts/new" options={SHEET} />
      <Stack.Screen name="reminder" options={WINDOW} />
    </Stack>
  );
}
