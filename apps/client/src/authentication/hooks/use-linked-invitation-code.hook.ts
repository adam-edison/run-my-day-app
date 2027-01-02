import { useLocalSearchParams } from 'expo-router';

export function useLinkedInvitationCode(): string | undefined {
  const { code } = useLocalSearchParams();
  return typeof code === 'string' ? code : undefined;
}
