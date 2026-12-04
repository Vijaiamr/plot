import type { StaticImageData } from 'next/image';
import plotGatedCoimbatore from '@/src/assets/images/plot_gated_coimbatore_1795968336131.jpg';
import plotResidentialChennai from '@/src/assets/images/plot_residential_chennai_1795968336172.jpg';
import plotVillaBengaluru from '@/src/assets/images/plot_villa_bengaluru_1795968336168.jpg';
import plotCommercialHyderabad from '@/src/assets/images/plot_commercial_hyderabad_1795968335476.jpg';
import plotHillsPune from '@/src/assets/images/plot_hills_pune_1795968335692.jpg';

export const PLOT_IMAGE_MAP: Record<string, StaticImageData> = {
  'gated-coimbatore': plotGatedCoimbatore,
  'residential-chennai': plotResidentialChennai,
  'villa-bengaluru': plotVillaBengaluru,
  'commercial-hyderabad': plotCommercialHyderabad,
  'hills-pune': plotHillsPune,
};

export const PLOT_IMAGE_OPTIONS = [
  { key: 'gated-coimbatore', label: 'Gated Avenue Layout (Aerial)' },
  { key: 'residential-chennai', label: 'Residential Coastal Grid (Aerial)' },
  { key: 'villa-bengaluru', label: 'Tree-Lined Villa Enclave (Aerial)' },
  { key: 'commercial-hyderabad', label: 'Commercial Arterial Corner (Aerial)' },
  { key: 'hills-pune', label: 'Hillside Terraced Plots (Aerial)' },
] as const;

export function resolvePlotImage(imageKey?: string): StaticImageData {
  if (imageKey && PLOT_IMAGE_MAP[imageKey]) {
    return PLOT_IMAGE_MAP[imageKey];
  }
  return plotGatedCoimbatore;
}
