import { useLocalSearchParams } from 'expo-router';

import { ApprovedDialogScreen } from '@/screens/approved-dialog';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ApprovedDialogScreen rentalId={id} />;
}
