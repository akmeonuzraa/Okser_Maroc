import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // CV/photo uploads (apply form + candidate message form) allow files up to
  // 4 MB; the default Server Action body cap is 1 MB, which would reject a
  // legitimate 2 MB CV before our own validation runs. 4.4 MB keeps the whole
  // multipart request under Vercel's 4.5 MB platform limit.
  experimental: {
    serverActions: {
      bodySizeLimit: '4.4mb',
    },
  },
  // Pin the project root so Turbopack does not walk up to (and pick up
  // lockfiles from) the parent directory outside this repository.
  turbopack: {
    root: fileURLToPath(new URL('.', import.meta.url)),
  },
};

export default nextConfig;
