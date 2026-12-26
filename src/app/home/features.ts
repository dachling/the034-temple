import type { FeatureMaker } from './host';
import { companion } from './companion';
import { garden } from './garden';
import { guestmaster } from './guestmaster';
import { journey } from './journey';
import { letters } from './letters';
import { peace } from './peace';
import { photo } from './photo';
import { pilgrim } from './pilgrim';
import { rituals } from './rituals';
import { wisdom } from './wisdom';

/** Every feature of the spiritual home, in the order their buttons appear. */
export const FEATURES: FeatureMaker[] = [
  peace,
  wisdom,
  garden,
  companion,
  journey,
  letters,
  pilgrim,
  guestmaster,
  photo,
  rituals,
];
