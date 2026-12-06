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

// Field-level validation errors, e.g. { dueDate: "Due date must be..." }.
export type FieldErrors = Partial<Record<keyof NewBorrowRequest, string>>;

// What the register form sends to POST /api/register.
export interface NewRegistration {
  name: string;
  email: string;
  password: string;
}

// Field-level registration errors, e.g. { email: "Enter a valid email..." }.
export type RegistrationErrors = Partial<Record<keyof NewRegistration, string>>;

// The kinds of notification. Must match the CHECK list in db/schema.sql.
export type NotificationType =
  | "request_received"
  | "request_approved"
  | "request_declined"
  | "due_soon"
  | "due_today"
  | "overdue";

// A notification plus the request details its message is built from.
// Named UserNotification because browsers already have a global Notification.
export interface UserNotification {
  id: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: Date;
  itemTitle: string;
  borrowerName: string;
  ownerName: string;
  startDate: string; // "YYYY-MM-DD"
  dueDate: string; // "YYYY-MM-DD"
}
