import type { Metadata } from 'next';
import ServiceViewer from '@/components/service-viewer';
import {
  LeftSidebar,
  RightSidebar,
} from '@/components/sidebar-cards';
import { bannerBackground } from '@/lib/images';
import {
  banners,
  carouselImages,
  normalizeServiceId,
  serviceContent,
  serviceTitles,
  tabsConfig,
  type ServiceId,
} from '@/lib/services';

type Props = {
  searchParams: Promise<{ id?: string | string[] }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { id } = await searchParams;
  const key = normalizeServiceId(id);
  return {
    title: serviceTitles[key],
    description: `${serviceTitles[key]} — OKSER MAROC, Agadir.`,
  };
}

export default async function GardPage({ searchParams }: Props) {
  const { id } = await searchParams;
  const key: ServiceId = normalizeServiceId(id);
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
