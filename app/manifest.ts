import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PlotScope — Real Estate Plot Marketplace',
    short_name: 'PlotScope',
    description:
      'Interactive Indian land plot marketplace with BookMyShow-style live plot locking, launch campaigns, historical satellite imagery, and multi-role Buyer, Developer, and Admin portals.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#065f46',
    orientation: 'portrait-primary',
    categories: ['business', 'lifestyle', 'finance'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
