import type { FeatureMaker } from './host';
import { companion } from './companion';
import { peace } from './peace';
import { rituals } from './rituals';

/** Every feature of the spiritual home, in the order their buttons appear. */
export const FEATURES: FeatureMaker[] = [
  peace,
  companion,
  rituals,
];
