import type { Metadata } from 'next';
import Link from 'next/link';
import ImageManager from '@/components/admin/image-manager';
import { listSiteImages } from '@/lib/images';

export const metadata: Metadata = {
  title: 'Admin - Images',
  robots: { index: false, follow: false },
};

/** Public bucket manager (step 4): upload, replace, delete, banners. */
export default async function AdminImagesPage() {
  const images = await listSiteImages();

  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Images</h1>
        </div>
      </div>

      <div className="container">
        <ImageManager images={images} />

        <p style={{ paddingBottom: 40 }}>
          <Link href="/admin" className="btn-plus">
            &#9666; Candidatures
          </Link>{' '}
          <Link href="/admin/offres" className="btn-plus">
            Gérer les offres &#9656;
          </Link>
        </p>
      </div>
    </main>
  );
}
