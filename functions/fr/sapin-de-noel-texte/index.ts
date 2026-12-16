import { handleTreePageRequest } from '../../_shared/treePageMeta';
import type { PagesHandler } from '../../_shared/types';

/** Clean URLs pass through untouched; `?tree=` share links become noindex with a personalized social card. */
export const onRequestGet: PagesHandler = (ctx) => handleTreePageRequest(ctx);
