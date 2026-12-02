import { Redirect } from 'expo-router';
import { useApp } from '@/data/store';

export default function Index() {
  const onboarded = useApp((s) => s.settings.onboarded);
  return <Redirect href={onboarded ? '/(tabs)' : '/onboarding'} />;
}
