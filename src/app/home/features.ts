import type { FeatureMaker } from './host';
import { journey } from './journey';
import { letters } from './letters';
import { peace } from './peace';
import { pilgrim } from './pilgrim';
import { rituals } from './rituals';
import { wisdom } from './wisdom';

/** Every feature of the spiritual home, in the order their buttons appear. */
export const FEATURES: FeatureMaker[] = [
  peace,
  rituals,
  wisdom,
  journey,
  letters,
  pilgrim,
];
