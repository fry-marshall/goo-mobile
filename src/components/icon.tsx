import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

/** The line icons of the prototype, drawn with their own colors (SVG files in assets/icons). */
const ICONS = {
  search: require('@/assets/icons/search.svg'),
  car: require('@/assets/icons/car.svg'),
  list: require('@/assets/icons/list.svg'),
  wallet: require('@/assets/icons/wallet.svg'),
  help: require('@/assets/icons/help.svg'),
  plus: require('@/assets/icons/plus.svg'),
  user: require('@/assets/icons/user.svg'),
  road: require('@/assets/icons/road.svg'),
  back: require('@/assets/icons/back.svg'),
  pin: require('@/assets/icons/pin.svg'),
  'locate-blue': require('@/assets/icons/locate-blue.svg'),
  calendar: require('@/assets/icons/calendar.svg'),
  sliders: require('@/assets/icons/sliders.svg'),
  'sliders-white': require('@/assets/icons/sliders-white.svg'),
  chevron: require('@/assets/icons/chevron.svg'),
  'menu-car': require('@/assets/icons/menu-car.svg'),
  'menu-gains': require('@/assets/icons/menu-gains.svg'),
  'menu-doc': require('@/assets/icons/menu-doc.svg'),
  'menu-card': require('@/assets/icons/menu-card.svg'),
  'menu-chat': require('@/assets/icons/menu-chat.svg'),
  'menu-lock': require('@/assets/icons/menu-lock.svg'),
  'menu-phone': require('@/assets/icons/menu-phone.svg'),
  'menu-id': require('@/assets/icons/menu-id.svg'),
  'menu-shield': require('@/assets/icons/menu-shield.svg'),
  logout: require('@/assets/icons/logout.svg'),
  'menu-tag': require('@/assets/icons/menu-tag.svg'),
  'menu-calendar': require('@/assets/icons/menu-calendar.svg'),
  'menu-camera': require('@/assets/icons/menu-camera.svg'),
  'menu-pin': require('@/assets/icons/menu-pin.svg'),
  clock: require('@/assets/icons/clock.svg'),
  'search-grey': require('@/assets/icons/search-grey.svg'),
  check: require('@/assets/icons/check.svg'),
  camera: require('@/assets/icons/camera.svg'),
  lock: require('@/assets/icons/lock.svg'),
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <Image
      source={ICONS[name]}
      style={[styles.icon, { width: size, height: size }]}
      contentFit="contain"
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({ icon: { flexShrink: 0 } });
