import "server-only";

import { del } from "@vercel/blob";

export function validateListingImageUrl(
  imageUrl: string,
  userId: string,
): void {
  const blobHostname = process.env.BLOB_HOSTNAME;

  if (!blobHostname) {
    throw new Error("BLOB_HOSTNAME is not configured.");
  }

  if (!imageUrl || !userId) {
    throw new Error("Image URL and user ID are required.");
  }

  let image: URL;

  try {
    image = new URL(imageUrl);
  } catch {
    throw new Error("Invalid listing image URL.");
  }

  const expectedHostname = blobHostname.trim().toLowerCase();

  if (
    image.protocol !== "https:" ||
    image.hostname !== expectedHostname ||
    image.port ||
    image.username ||
    image.password ||
    image.search ||
    image.hash
  ) {
    throw new Error("Invalid listing image URL.");
  }

  const expectedPrefix = `/items/${userId}/`;

  if (
    !image.pathname.startsWith(expectedPrefix) ||
    image.pathname.length <= expectedPrefix.length ||
    /%(2f|5c)/i.test(image.pathname)
  ) {
    throw new Error("You do not have permission to use this image.");
  }
}

export async function deleteListingImage(
  imageUrl: string | null,
  userId: string,
): Promise<void> {
  if (!imageUrl) {
    return;
  }

  validateListingImageUrl(imageUrl, userId);

  await del(imageUrl);
}
