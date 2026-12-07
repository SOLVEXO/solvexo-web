import {
  Award, BadgeCheck, Brush, Briefcase, CalendarCheck, Camera, Car, Clock, Code, Droplets, Dumbbell, Globe, GraduationCap, Hammer, Heart, House,
  Laptop, Leaf, Lightbulb, Megaphone, Palette, Phone, Pill, Rocket, Scissors, ShieldCheck, Smile, Sparkles, SprayCan, Star, Stethoscope, Target, Users, Wrench,
  type LucideIcon,
} from 'lucide-react';

const text = (v: unknown) => (typeof v === 'string' ? v : '');

/** The icons a service business needs. The stored value is the key; an unknown key falls back to the check badge. */
export const SERVICE_ICONS: Record<string, { Icon: LucideIcon; label: string }> = {
  sparkles: { Icon: Sparkles, label: 'Cleaning / sparkle' }, spray: { Icon: SprayCan, label: 'Spray / hygiene' }, droplets: { Icon: Droplets, label: 'Water / wash' },
  home: { Icon: House, label: 'Home' }, wrench: { Icon: Wrench, label: 'Repair' }, hammer: { Icon: Hammer, label: 'Build / fix' }, brush: { Icon: Brush, label: 'Paint / brush' },
  scissors: { Icon: Scissors, label: 'Salon / hair' }, stethoscope: { Icon: Stethoscope, label: 'Health / doctor' }, pill: { Icon: Pill, label: 'Medicine' },
  dumbbell: { Icon: Dumbbell, label: 'Fitness' }, heart: { Icon: Heart, label: 'Care / wellness' }, smile: { Icon: Smile, label: 'Dental / smile' }, leaf: { Icon: Leaf, label: 'Natural / eco' },
  graduation: { Icon: GraduationCap, label: 'Learning' }, briefcase: { Icon: Briefcase, label: 'Business' }, laptop: { Icon: Laptop, label: 'Laptop / IT' }, code: { Icon: Code, label: 'Development' },
  palette: { Icon: Palette, label: 'Design' }, camera: { Icon: Camera, label: 'Photo / video' }, megaphone: { Icon: Megaphone, label: 'Marketing' }, globe: { Icon: Globe, label: 'Web / global' },
  rocket: { Icon: Rocket, label: 'Launch / growth' }, target: { Icon: Target, label: 'Goals / strategy' }, lightbulb: { Icon: Lightbulb, label: 'Ideas / consulting' }, users: { Icon: Users, label: 'Team / coaching' },
  car: { Icon: Car, label: 'Car / transport' }, calendar: { Icon: CalendarCheck, label: 'Booking' }, phone: { Icon: Phone, label: 'Phone / support' }, clock: { Icon: Clock, label: 'Fast / time' },
  shield: { Icon: ShieldCheck, label: 'Guarantee' }, award: { Icon: Award, label: 'Quality award' }, star: { Icon: Star, label: 'Star' }, check: { Icon: BadgeCheck, label: 'Check badge' },
};
export const SERVICE_ICON_OPTIONS = Object.entries(SERVICE_ICONS).map(([value, { label }]) => ({ value, label }));
export const iconOf = (name: unknown): LucideIcon => SERVICE_ICONS[text(name)]?.Icon ?? BadgeCheck;

