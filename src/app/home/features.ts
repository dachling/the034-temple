import type { FeatureMaker } from './host';
import { guestmaster } from './guestmaster';
import { garden } from './garden';
import { companion } from './companion';
import { peace } from './peace';
import { photo } from './photo';
import { rituals } from './rituals';

/** Every feature of the spiritual home, in the order their buttons appear. */
export const FEATURES: FeatureMaker[] = [
  peace,
  companion,
  rituals,
  guestmaster,
  photo,
  garden,
];
