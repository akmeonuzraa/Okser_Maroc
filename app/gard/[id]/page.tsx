import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ServiceViewer from '@/components/service-viewer';
import {
  LeftSidebar,
  RightSidebar,
} from '@/components/sidebar-cards';
import { bannerBackground } from '@/lib/images';
import { pageSeo } from '@/lib/site';
import {
  banners,
  carouselImages,
  parseServiceId,
  serviceContent,
  serviceSlugs,
  serviceTitles,
  tabsConfig,
} from '@/lib/services';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const key = parseServiceId(id);
  if (!key) return { title: 'Service introuvable' };
  return {
    title: serviceTitles[key],
    description: `${serviceTitles[key]} — OKSER MAROC, Agadir.`,
    ...pageSeo(`/gard/${serviceSlugs[key]}`),
  };
}

export default async function GardPage({ params }: Props) {
  const { id } = await params;
  const key = parseServiceId(id);
  if (!key) notFound();

  const banner = banners[key];
  const bannerUrl = await bannerBackground('gard');

  return (
    <main>
      <div
        className="page-banner banner-gard"
        style={bannerUrl ? { backgroundImage: `url("${bannerUrl}")` } : undefined}
      >
        <div>
          <h1>
            {banner.titleLines.map((line, i) => (
              <span key={line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </h1>
        </div>
      </div>

      <div className="container">
        <div className="layout-3col">
          <LeftSidebar />

          <div className="col-center">
            <ServiceViewer
              images={carouselImages[key]}
              imageLabel={serviceTitles[key]}
              tabs={tabsConfig[key]}
              content={serviceContent[key]}
            />
          </div>

          <RightSidebar showOffres={false} showOkser={false} />
        </div>
      </div>
    </main>
  );
}
