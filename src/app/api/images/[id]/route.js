import { found, withUser } from '@/lib/api';
import { loadImage } from '@/lib/images';
import { Image } from '@/models';

export const GET = withUser(async ({ userId, params }) => {
  const doc = found(await Image.findOne({ _id: params.id, userId }));
  return new Response(await loadImage(doc), { headers: { 'Content-Type': doc.contentType, 'Cache-Control': 'private, max-age=86400', 'Content-Security-Policy': "default-src 'none'" } });
});
