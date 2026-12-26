import type { FeatureMaker } from './host';
import { garden } from './garden';
import { peace } from './peace';
import { rituals } from './rituals';

/** Every feature of the spiritual home, in the order their buttons appear. */
export const FEATURES: FeatureMaker[] = [
  peace,
  rituals,
  garden,
];
