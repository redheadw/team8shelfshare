// Listing CRUD types
export type ItemCondition = "new" | "good" | "fair" | "worn";

export interface Item {
  id: string;
  ownerId: string;
  categoryId: number;
  title: string;
  description: string | null;
  condition: ItemCondition;
  imageUrl: string | null;
  isAvailable: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
}

export interface CreateItemData {
  title: string;
  categoryId: number;
  description: string | null;
  condition: ItemCondition;
  imageUrl: string | null;
  isAvailable: boolean;
}

// Borrow request types
export type RequestStatus =
  | "pending"
  | "approved"
  | "declined"
  | "returned"
  | "cancelled";

export interface BorrowRequest {
  id: string;
  itemId: string;
  borrowerId: string;
  startDate: string;
  dueDate: string;
  message: string | null;
  status: RequestStatus;
  createdAt: string;
}

// A request plus the item and owner details the dashboard displays.
export interface BorrowRequestWithItem extends BorrowRequest {
  itemTitle: string;
  ownerName: string;
}

// The small amount of item data the request form needs.
export interface ItemOption {
  id: string;
  title: string;
  ownerName: string;
}

// What the request form sends to POST /api/requests.
export interface NewBorrowRequest {
  itemId: string;
  startDate: string;
  dueDate: string;
  message?: string;
}

// Field-level validation errors.
export type FieldErrors = Partial<
  Record<keyof NewBorrowRequest, string>
>;




// Shared ShelfShare types.
// Fields use camelCase; the database uses snake_case,
// and SQL queries rename columns with AS "camelCase".
