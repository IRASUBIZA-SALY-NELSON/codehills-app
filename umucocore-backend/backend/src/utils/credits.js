/** Photo attribution columns shared by destinations, events and stories. */
export const IMAGE_CREDIT_FIELDS = ['imageAuthor', 'imageLicense', 'imageLicenseUrl', 'imageSourceUrl'];

/** API shape: `{ author, license, licenseUrl, sourceUrl }`, or null when there is no credit. */
export function imageCreditOf(row) {
  if (!row?.imageAuthor || !row?.imageLicense) return null;
  return {
    author: row.imageAuthor,
    license: row.imageLicense,
    licenseUrl: row.imageLicenseUrl ?? null,
    sourceUrl: row.imageSourceUrl ?? null,
  };
}

/** Flattens a researched `{ commonsPage, imageUrl, author, license, licenseUrl }` image into columns. */
export function imageColumnsFrom(image) {
  if (!image) return { imageUrl: null, imageAuthor: null, imageLicense: null, imageLicenseUrl: null, imageSourceUrl: null };
  return {
    imageUrl: image.imageUrl,
    imageAuthor: image.author,
    imageLicense: image.license,
    imageLicenseUrl: image.licenseUrl ?? null,
    imageSourceUrl: image.commonsPage ?? image.sourceUrl ?? null,
  };
}
