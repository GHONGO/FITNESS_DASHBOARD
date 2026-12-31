// Public URL for a row from media_assets. The storage buckets are public.
export function getMediaUrl(asset) {
  if (!asset?.storage_bucket || !asset?.object_path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${asset.storage_bucket}/${asset.object_path}`;
}
