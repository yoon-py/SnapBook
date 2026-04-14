export interface AssetUrlOptions {
  publicUrlBase?: string | null;
}

export function isRemoteAssetUrl(value: string) {
  return /^https?:\/\//i.test(value);
}

export function trimSlashes(value: string) {
  return value.replace(/^\/+|\/+$/g, "");
}

function looksLikeStoragePath(value: string) {
  return value.includes("/") || /\.[a-z0-9]{2,8}$/i.test(value);
}

export function resolveAssetUrl(
  assetPath: string | null | undefined,
  options: AssetUrlOptions = {}
) {
  if (!assetPath) {
    return null;
  }

  if (isRemoteAssetUrl(assetPath)) {
    return assetPath;
  }

  const base = options.publicUrlBase?.trim();

  if (!base || !looksLikeStoragePath(assetPath)) {
    return assetPath;
  }

  return `${trimSlashes(base)}/${trimSlashes(assetPath)}`;
}

export function buildStoragePublicUrl(
  supabaseUrl: string,
  bucket: string,
  assetPath: string
) {
  const base = trimSlashes(supabaseUrl);
  const normalizedBucket = trimSlashes(bucket);
  const normalizedPath = trimSlashes(assetPath);

  return `${base}/storage/v1/object/public/${normalizedBucket}/${normalizedPath}`;
}
