import { source } from '@/lib/source';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const pageTreeKeys = Object.keys(source.pageTree || {});
    const pages = source.getPages();
    const params = source.generateParams();

    // Try to get a specific page
    const testPage = source.getPage(undefined, 'zh');
    const testPage2 = source.getPage([], 'zh');

    return Response.json({
      pageTreeKeys,
      pagesCount: pages.length,
      paramsCount: params.length,
      firstPages: pages.slice(0, 5).map(p => ({ url: p.url, locale: p.locale, slugs: p.slugs })),
      firstParams: params.slice(0, 5),
      testPageUndefined: testPage ? 'found' : 'not found',
      testPageEmpty: testPage2 ? 'found' : 'not found',
    });
  } catch (error) {
    return Response.json({ error: String(error), stack: error instanceof Error ? error.stack : undefined }, { status: 500 });
  }
}
