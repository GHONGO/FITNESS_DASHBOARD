import 'server-only';

const PAGE = 100;
const MAX_PAGES = 20;
const WEEK = 7 * 24 * 60 * 60 * 1000;

const REFERENCES = [
  ['forum_posts', 'media_asset_id'],
  ['blog_posts', 'cover_media_id'],
  ['recipes', 'cover_media_id'],
];

async function isAvatarInUse(supabase, asset) {
  const { count, error } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .like('avatar_url', `%${asset.object_path}`);
  if (error) throw error;
  return count > 0;
}

// Returns the files on one page that nothing points to.
async function findUnused(supabase, assets) {
  const ids = assets.map((asset) => asset.id);
  const used = new Set();
  for (const [table, column] of REFERENCES) {
    const { data, error } = await supabase.from(table).select(column).in(column, ids);
    // Any failed check stops the cleanup, so nothing in use is deleted.
    if (error) throw error;
    data.forEach((row) => used.add(row[column]));
  }

  const unused = [];
  for (const asset of assets) {
    if (used.has(asset.id)) continue;
    if (asset.storage_bucket === 'avatars' && (await isAvatarInUse(supabase, asset))) continue;
    unused.push(asset);
  }
  return unused;
}

// Deletes uploads older than a week that were never used, or have been replaced.
export async function removeUnusedUploads(supabase) {
  const cutoff = new Date(Date.now() - WEEK).toISOString();
  const unused = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { data, error } = await supabase
      .from('media_assets')
      .select('id, storage_bucket, object_path')
      .lt('created_at', cutoff)
      .order('created_at')
      .order('id')
      .range(page * PAGE, page * PAGE + PAGE - 1);
    if (error) throw error;

    unused.push(...(await findUnused(supabase, data)));
    if (data.length < PAGE) break;
  }

  let removed = 0;
  for (const asset of unused) {
    // The record goes first: the database refuses if something started using it.
    const { error } = await supabase.from('media_assets').delete().eq('id', asset.id);
    if (error) continue;
    const { error: fileError } = await supabase.storage.from(asset.storage_bucket).remove([asset.object_path]);
    if (fileError) console.error(`Could not delete ${asset.object_path}: ${fileError.message}`);
    else removed += 1;
  }
  return removed;
}
