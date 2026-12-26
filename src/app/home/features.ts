import type { FeatureMaker } from './host';
import { guestmaster } from './guestmaster';
import { garden } from './garden';
import { peace } from './peace';
import { photo } from './photo';
import { rituals } from './rituals';

/** Every feature of the spiritual home, in the order their buttons appear. */
export const FEATURES: FeatureMaker[] = [
  peace,
  rituals,
  guestmaster,
  photo,
  garden,
];
