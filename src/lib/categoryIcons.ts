import {
  BookOpen, CalendarDays, Compass, Feather, Flower2, Gem, Globe2, HandHeart,
  Heart, Leaf, Moon, Mountain, Music, Sparkles, Star, Sun, Users, Video,
} from 'lucide-react';
import type { Category } from '@/lib/catalog';

export const categoryIcons = {
  Sparkles, Compass, Calendar: CalendarDays, Flower: Flower2, Sun, Moon,
  Star, Heart, Care: HandHeart, Leaf, Feather, Gem, Mountain, Globe: Globe2,
  Music, Book: BookOpen, People: Users, Video,
};

const defaults = { service: Sparkles, retreat: Compass, event: CalendarDays };

export function categoryIcon({ icon, category_type }: Category) {
  return icon && Object.prototype.hasOwnProperty.call(categoryIcons, icon)
    ? categoryIcons[icon as keyof typeof categoryIcons]
    : defaults[category_type];
}
