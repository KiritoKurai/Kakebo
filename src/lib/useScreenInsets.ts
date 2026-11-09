// Paddings conscients de la barra d'estat i l'àrea de gestos (Android edge-to-edge).
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useScreenInsets() {
  const insets = useSafeAreaInsets();
  return { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 96 }; // marge per la barra flotant
}
