import { createI18nMiddleware } from 'fumadocs-core/i18n/middleware';
import { i18n } from '@/lib/i18n';

export default createI18nMiddleware(i18n);

export const config = {
  // Matcher for i18n routes only (excludes homepage and static assets)
  // Homepage `/` should not be redirected by i18n middleware
  matcher: ['/(zh|en)/:path*'],
};