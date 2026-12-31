import { permanentRedirect } from 'next/navigation';
import { parseServiceId, serviceSlugs } from '@/lib/services';

type Props = {
  searchParams: Promise<{ id?: string | string[] }>;
};

/**
 * Legacy entry point from the original site (/gard?id=1|2|3).
 *
 * The topics now live at one canonical URL each (/gard/gardiennage …),
 * so this route permanently redirects old query-string links. An unknown
 * id keeps the original behaviour and falls back to the first service.
 */
export default async function GardIndexPage({ searchParams }: Props) {
  const { id } = await searchParams;
  const key = parseServiceId(id) ?? '1';
  permanentRedirect(`/gard/${serviceSlugs[key]}`);
}
