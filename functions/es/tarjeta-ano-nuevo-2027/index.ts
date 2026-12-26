import { handleCardPageRequest } from '../../_shared/cardPageMeta';
import type { PagesHandler } from '../../_shared/types';

/** Clean URLs pass through untouched; `?card=` share links become noindex with the canonical on the clean page. */
export const onRequestGet: PagesHandler = (ctx) => handleCardPageRequest(ctx);
