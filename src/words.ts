import { HEROES } from './heroes';
import { LEVELS } from './level';
/** The title screen counts for itself, so it is never out of date. */
export const titleLine = (): string => `${LEVELS.length} levels, ${new Set(LEVELS.map((l) => l.boss)).size} bosses, ${HEROES.length} heroes\nand a Star Shop to spend stars in`;
