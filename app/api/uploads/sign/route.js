import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { createClient } from '../../../../lib/supabase/server';
import { consumeRateLimit } from '../../../../lib/rate-limit';
import { uploadSchema } from '../../../../lib/validation';
import { captureServerError } from '../../../../lib/observability';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const limit = await consumeRateLimit(`upload:${user.id}`, 10, 60);
    if (!limit.allowed) {
      return NextResponse.json({ error: 'Upload limit reached' }, { status: 429 });
    }

    const parsed = uploadSchema.parse(await request.json());
    const safeName = parsed.fileName
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '-')
      .replace(/-{2,}/g, '-');
    const objectPath = `${user.id}/${Date.now()}-${safeName}`;

    const { data: upload, error: uploadError } = await supabase.storage
      .from(parsed.bucket)
      .createSignedUploadUrl(objectPath);
    if (uploadError) throw uploadError;

    const { data: asset, error: assetError } = await supabase
      .from('media_assets')
      .insert({
        owner_id: user.id,
        storage_bucket: parsed.bucket,
        object_path: objectPath,
        mime_type: parsed.contentType,
        size_bytes: parsed.size,
        status: 'uploading',
      })
      .select('id')
      .single();
    if (assetError) throw assetError;

    return NextResponse.json({
      signedUrl: upload.signedUrl,
      token: upload.token,
      path: upload.path,
      mediaAssetId: asset.id,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: 'Images must be JPG, PNG, WebP or GIF and no larger than 10 MB.' },
        { status: 400 }
      );
    }
    captureServerError(error, { route: 'uploads/sign' });
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}
