import { markMediaReady } from '../app/actions';

// Uploads an image to storage and returns the id of its media record.
export async function uploadImage(file, bucket) {
  const response = await fetch('/api/uploads/sign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bucket, fileName: file.name, contentType: file.type, size: file.size }),
  });
  const signed = await response.json();
  if (!response.ok) throw new Error(signed.error || 'Upload failed. Please try again.');

  const upload = await fetch(signed.signedUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });
  if (!upload.ok) throw new Error('Upload failed. Please try again.');

  const ready = await markMediaReady(signed.mediaAssetId);
  if (ready.error) throw new Error(ready.error);
  return signed.mediaAssetId;
}
