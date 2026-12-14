import { useLocalSearchParams } from 'expo-router';

import { FichaCliente } from '@/components/client-file';

export default function FichaClienteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <FichaCliente id={id} />;
}
