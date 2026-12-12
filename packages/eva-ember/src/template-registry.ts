// Lets apps that are not in strict mode pick up Glint types by importing this file.
import type rangeFill from './modifiers/range-fill.ts';

export default interface Registry {
  'range-fill': typeof rangeFill;
}
