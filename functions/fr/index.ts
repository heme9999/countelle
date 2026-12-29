import { handleHomeRequest } from '../_shared/homeFeatured';
import type { PagesHandler } from '../_shared/types';

/** Re-resolves the "Next up" holiday at request time so the server HTML never names a past holiday between rebuilds. */
export const onRequestGet: PagesHandler = (ctx) => handleHomeRequest(ctx, 'fr');
