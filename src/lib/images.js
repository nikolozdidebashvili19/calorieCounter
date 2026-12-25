import 'server-only';
import { v2 as cloudinary } from 'cloudinary';
import { FoodEntry, Image } from '@/models';
import { HttpError } from './api';

export const cloudinaryEnabled = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
if (cloudinaryEnabled) cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });

const MAX = 4 * 1024 * 1024;
function sniff(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}
/** Reads and checks an uploaded photo. The type comes from the bytes, not from what the client claims. */
export async function readImage(req) {
  if (Number(req.headers.get('content-length')) > MAX + 100_000) throw new HttpError(413, 'That photo is too large. Use one under 4 MB.');
  const form = await req.formData().catch(() => null);
  const file = form?.get('image');
  if (!file || typeof file === 'string' || !file.size) throw new HttpError(400, 'Choose a photo first.');
  if (file.size > MAX) throw new HttpError(413, 'That photo is too large. Use one under 4 MB.');
  const data = Buffer.from(await file.arrayBuffer());
  const contentType = sniff(data);
  if (!contentType) throw new HttpError(415, 'Use a JPEG, PNG or WebP photo.');
  return { data, contentType, form };
}

export async function storeImage(userId, { data, contentType }) {
  if (!cloudinaryEnabled) return Image.create({ userId, data, contentType });
  const up = await new Promise((resolve, reject) => cloudinary.uploader.upload_stream({ type: 'authenticated', folder: 'img-calorie', resource_type: 'image' }, (e, r) => (e ? reject(e) : resolve(r))).end(data));
  return Image.create({ userId, publicId: up.public_id, contentType });
}
/** Bytes always travel through our own route, so a Cloudinary URL never reaches the browser. */
export async function loadImage(doc) {
  if (!doc.publicId) return doc.data;
  const res = await fetch(cloudinary.url(doc.publicId, { type: 'authenticated', sign_url: true }), { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new HttpError(502, 'The photo could not be loaded.');
  return Buffer.from(await res.arrayBuffer());
}
export async function destroyImages(docs) {
  const ids = docs.map((d) => d.publicId).filter(Boolean);
  for (let i = 0; i < ids.length; i += 10) await Promise.all(ids.slice(i, i + 10).map((id) => cloudinary.uploader.destroy(id, { type: 'authenticated' })));
  await Image.deleteMany({ _id: { $in: docs.map((d) => d._id) } });
}
/** Deletes a photo once no diary entry uses it (duplicated entries share one). */
export async function releaseImage(userId, imageUrl) {
  const id = imageUrl?.split('/').pop();
  if (!id || (await FoodEntry.exists({ userId, imageUrl }))) return;
  const doc = await Image.findOne({ _id: id, userId }).select('-data');
  if (doc) await destroyImages([doc]);
}
