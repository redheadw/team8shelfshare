"use server";

import { auth } from "@/auth";
import { createItem, updateItem, deleteItem, getItemById, hasActiveLoan, } from "@/lib/items";
import type { CreateItemData, ItemCondition } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validateListingImageUrl } from "@/lib/blob";
import type { ListingFormState } from "@/lib/listing-form-state";

class ListingActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ListingActionError";
  }
}

export async function createListing(formData: FormData) {
  // Verify that the resident is signed in.
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }
  // Read and validate the listing title.
  const titleValue = formData.get("title");

  if (typeof titleValue !== "string") {
    throw new ListingActionError("Invalid listing title.");
  }

  const title = titleValue.trim();

 if (title.length === 0 || title.length > 120) {
  throw new ListingActionError("The title must be between 1 and 120 characters.");
}

  // Read and validate the category.
  const categoryValue = formData.get("categoryId");

  const categoryId = Number(categoryValue);

  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw new ListingActionError("Please select a valid category.");
  }

  // Read and validate the description.
  const descriptionValue = formData.get("description");

  if (descriptionValue !== null && typeof descriptionValue !== "string") {
    throw new ListingActionError("Invalid listing description.");
  }

  const description = descriptionValue?.trim() || null;

  if (description && description.length > 2000) {
    throw new ListingActionError("The description must be 2000 characters or fewer.");
  }

  // Read and validate the item condition.
  const conditionValue = formData.get("condition");

  const validConditions: ItemCondition[] = ["new", "good", "fair", "worn"];

  if (
    typeof conditionValue !== "string" ||
    !validConditions.includes(conditionValue as ItemCondition)
  ) {
    throw new ListingActionError("Please select a valid item condition.");
  }

  const condition = conditionValue as ItemCondition;

  // Read and validate the image URL.
  const imageUrlValue = formData.get("imageUrl");

  if (typeof imageUrlValue !== "string" || imageUrlValue.trim() === "") {
    throw new ListingActionError("Please upload an image for your listing.");
  }

  const imageUrl = imageUrlValue.trim();

  try {
    validateListingImageUrl(imageUrl, session.user.id);
  } catch (error) {
    console.error("Listing image validation failed:", error);

    throw new ListingActionError("Please upload a valid image belonging to your account.");
  }

  // Read the item's availability.
  const isAvailableValue = formData.get("isAvailable");

  if (isAvailableValue !== "true" && isAvailableValue !== "false") {
    throw new ListingActionError("Please select a valid availability option.");
  }

  const isAvailable = isAvailableValue === "true";

  // Prepare the listing data.
  const itemData: CreateItemData = {
    title,
    categoryId,
    description,
    condition,
    imageUrl,
    isAvailable,
  };

  // Save the listing in the database.
  await createItem(session.user.id, itemData);

  // Refresh the listing pages.
  revalidatePath("/dashboard/lending");
  revalidatePath("/items");

  // Redirect to the listings page.
  redirect("/dashboard/lending");
}

export async function updateListing(id: string, formData: FormData) {
  // Verify that the resident is signed in.
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  // Get the current listing and verify ownership.
  const currentItem = await getItemById(id);

  if (!currentItem || currentItem.ownerId !== session.user.id) {
    throw new ListingActionError(
      "Listing not found or you do not have permission to edit it.",
    );
  }

  // Read and validate the listing title.
  const titleValue = formData.get("title");

  if (typeof titleValue !== "string") {
    throw new ListingActionError("Invalid listing title.");
  }

  const title = titleValue.trim();

  if (title.length === 0 || title.length > 120) {
  throw new ListingActionError("The title must be between 1 and 120 characters.");
  }

  // Read and validate the category.
  const categoryValue = formData.get("categoryId");

  const categoryId = Number(categoryValue);

  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw new ListingActionError("Please select a valid category.");
  }

  // Read and validate the description.
  const descriptionValue = formData.get("description");

  if (descriptionValue !== null && typeof descriptionValue !== "string") {
    throw new ListingActionError("Invalid listing description.");
  }

  const description = descriptionValue?.trim() || null;

  if (description && description.length > 2000) {
    throw new ListingActionError("The description must be 2000 characters or fewer.");
  }

  // Read and validate the item condition.
  const conditionValue = formData.get("condition");

  const validConditions: ItemCondition[] = ["new", "good", "fair", "worn"];

  if (
    typeof conditionValue !== "string" ||
    !validConditions.includes(conditionValue as ItemCondition)
  ) {
    throw new ListingActionError("Please select a valid item condition.");
  }

  const condition = conditionValue as ItemCondition;

  // Read and validate the image URL.
  const imageUrlValue = formData.get("imageUrl");

  if (typeof imageUrlValue !== "string") {
    throw new ListingActionError("Invalid image URL.");
  }

  const imageUrl = imageUrlValue.trim();

  if (!imageUrl) {
    throw new ListingActionError("Please upload an image for your listing.");
  }

  try {
    validateListingImageUrl(imageUrl, session.user.id);
  } catch {
    throw new ListingActionError("Please upload a valid image belonging to your account.");
  }

  // Read the item's availability.
  const isAvailableValue = formData.get("isAvailable");

  if (isAvailableValue !== "true" && isAvailableValue !== "false") {
    throw new ListingActionError("Please select a valid availability option.");
  }

  const isAvailable = isAvailableValue === "true";

  // Prepare the updated listing data.
  const itemData: CreateItemData = {
    title,
    categoryId,
    description,
    condition,
    imageUrl,
    isAvailable,
  };

  // Update the listing in the database.
  const updatedItem = await updateItem(id, session.user.id, itemData);


  if (!updatedItem) {
    if (isAvailable && (await hasActiveLoan(id, session.user.id))) {
      throw new ListingActionError(
        "This item cannot be marked available while it is on loan. Mark it returned first.",
      );
    }

    throw new ListingActionError(
      "Listing not found or you do not have permission to edit it.",
    );
  }


  // Refresh the listing pages.
  revalidatePath("/dashboard/lending");
  revalidatePath(`/dashboard/lending/${id}/edit`);
  revalidatePath("/items");
  revalidatePath(`/items/${id}`);

  // Redirect to the listings page.
  redirect("/dashboard/lending");
}

export async function deleteListing(id: string) {
  // Verify that the resident is signed in.
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  // Get the current listing and verify ownership.
  const currentItem = await getItemById(id);

  if (!currentItem || currentItem.ownerId !== session.user.id) {
    throw new ListingActionError(
      "Listing not found or you do not have permission to delete it.",
    );
  }

  // Soft-delete the listing from the database.
  const deleted = await deleteItem(id, session.user.id);

  if (!deleted) {
    if (await hasActiveLoan(id, session.user.id)) {
      throw new ListingActionError(
        "This item cannot be deleted while it is on loan. Mark it returned first.",
      );
    }

    throw new ListingActionError(
      "Listing not found or you do not have permission to delete it.",
    );
  }

  // Refresh the listing pages.
  revalidatePath("/dashboard/lending");
  revalidatePath("/items");

  // Redirect to the listings page.
  redirect("/dashboard/lending");
}


export async function createListingWithState(
  _previousState: ListingFormState,
  formData: FormData,
): Promise<ListingFormState> {
  try {
    await createListing(formData);
  } catch (error) {
    if (error instanceof ListingActionError) {
      return { error: error.message };
    }

    throw error;
  }

  return { error: null };
}

export async function updateListingWithState(
  id: string,
  _previousState: ListingFormState,
  formData: FormData,
): Promise<ListingFormState> {
  try {
    await updateListing(id, formData);
  } catch (error) {
    if (error instanceof ListingActionError) {
      return { error: error.message };
    }

    throw error;
  }

  return { error: null };
}



export async function deleteListingWithState(
  id: string,
): Promise<ListingFormState> {
  try {
    await deleteListing(id);
  } catch (error) {
    if (error instanceof ListingActionError) {
      return { error: error.message };
    }

    throw error;
  }

  return { error: null };
}