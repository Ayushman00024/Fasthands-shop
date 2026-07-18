import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://fasthands.shop',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://fasthands.shop/browse',
      lastModified: new Date(),
    },
    {
      url: 'https://fasthands.shop/sell',
      lastModified: new Date(),
    },
  ];
}