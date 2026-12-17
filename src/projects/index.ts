import type { Project } from '../engine/types.ts';
import { kidsCloset } from './kidsCloset.ts';
import { printerCloset } from './printerCloset.ts';

/** Every build in the app. Add a file beside printerCloset.ts and list it here. */
export const PROJECTS: Project[] = [printerCloset, kidsCloset];
