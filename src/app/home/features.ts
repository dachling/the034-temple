import type { FeatureMaker } from './host';
import { camera } from './camera';
import { companion } from './companion';
import { devices } from './devices';
import { family } from './family';
import { garden } from './garden';
import { guestmaster } from './guestmaster';
import { journey } from './journey';
import { lamps } from './lamps';
import { letters } from './letters';
import { peace } from './peace';
import { phone } from './phone';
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
  lamps,
  family,
  journey,
  letters,
  pilgrim,
  guestmaster,
  photo,
  rituals,
  devices,
  phone,
  camera,
];
