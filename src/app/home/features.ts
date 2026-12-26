import type { FeatureMaker } from './host';
import { family } from './family';
import { lamps } from './lamps';
import { peace } from './peace';
import { rituals } from './rituals';

/** Every feature of the spiritual home, in the order their buttons appear. */
export const FEATURES: FeatureMaker[] = [
  peace,
  rituals,
  lamps,
  family,
];
