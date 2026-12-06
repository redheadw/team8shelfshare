import "server-only";
import { sql } from "./db";
import type {
  BorrowRequest,
  BorrowRequestWithItem,
  ItemOption,
  NewBorrowRequest,
} from "./types";

// Columns every request query returns, renamed from snake_case to camelCase.
const REQUEST_COLUMNS = sql.unsafe(`
  r.id,
  r.item_id                         AS "itemId",
  r.borrower_id                     AS "borrowerId",
  to_char(r.start_date, 'YYYY-MM-DD') AS "startDate",
  to_char(r.due_date, 'YYYY-MM-DD')   AS "dueDate",
  r.message,
  r.status,
  r.created_at                      AS "createdAt"
`);

// The reasons a request can be refused even when the form is filled in correctly.
export class BorrowRequestError extends Error {
  constructor(
    message: string,
    public readonly status: 404 | 409 | 422,
  ) {
    super(message);
    this.name = "BorrowRequestError";
  }
}

/** Items the user could ask to borrow: available, not deleted, not their own. */
export async function getBorrowableItems(
  userId: string,
): Promise<ItemOption[]> {
  const rows = await sql`
    SELECT i.id, i.title, u.name AS "ownerName"
    FROM items i
    JOIN users u ON u.id = i.owner_id
    WHERE i.is_available
      AND i.deleted_at IS NULL
      AND i.owner_id <> ${userId}
    ORDER BY i.title
  `;
  return rows as ItemOption[];
}

/** Requests the user has sent, newest first, with item and owner names. */
export async function getRequestsByBorrower(
  borrowerId: string,
): Promise<BorrowRequestWithItem[]> {
  const rows = await sql`
    SELECT ${REQUEST_COLUMNS}, i.title AS "itemTitle", u.name AS "ownerName"
    FROM borrow_requests r
    JOIN items i ON i.id = r.item_id
    JOIN users u ON u.id = i.owner_id
    WHERE r.borrower_id = ${borrowerId}
    ORDER BY r.created_at DESC
  `;
  return rows as BorrowRequestWithItem[];
}

/**
 * Saves a new pending request after checking the item can be borrowed.
 * Throws BorrowRequestError with an HTTP status when it can't.
 */
export async function createBorrowRequest(
  borrowerId: string,
  input: NewBorrowRequest,
): Promise<BorrowRequest> {
  const [item] = await sql`
    SELECT owner_id AS "ownerId", is_available AS "isAvailable"
    FROM items
    WHERE id = ${input.itemId} AND deleted_at IS NULL
  `;

  if (!item) {
    throw new BorrowRequestError("That item no longer exists.", 404);
  }
  if (item.ownerId === borrowerId) {
    throw new BorrowRequestError("You can't borrow your own item.", 422);
  }
  if (!item.isAvailable) {
    throw new BorrowRequestError("That item is currently lent out.", 409);
  }

  const [existing] = await sql`
    SELECT 1 FROM borrow_requests
    WHERE item_id = ${input.itemId}
      AND borrower_id = ${borrowerId}
      AND status = 'pending'
  `;
  if (existing) {
    throw new BorrowRequestError(
      "You already have a pending request for this item.",
      409,
    );
  }

  // Save the request and notify the item's owner in ONE statement, so the
  // two always happen together: never a request without its notification.
  const [created] = await sql`
    WITH r AS (
      INSERT INTO borrow_requests (item_id, borrower_id, start_date, due_date, message)
      VALUES (
        ${input.itemId},
        ${borrowerId},
        ${input.startDate},
        ${input.dueDate},
        ${input.message?.trim() || null}
      )
      RETURNING *
    ),
    notify_owner AS (
      INSERT INTO notifications (user_id, request_id, type)
      SELECT i.owner_id, r.id, 'request_received'
      FROM r
      JOIN items i ON i.id = r.item_id
    )
    SELECT ${REQUEST_COLUMNS} FROM r
  `;
  return created as BorrowRequest;
}

// ---------- Owner side (issue #6): approve, decline, mark returned ----------

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A request for one of the owner's items, with who asked for it.
export interface OwnerRequest extends BorrowRequest {
  itemTitle: string;
  borrowerName: string;
}

export type Decision = "approve" | "decline" | "return";

/** Requests for items the user owns: pending first, then newest first. */
export async function getRequestsForOwner(
  ownerId: string,
): Promise<OwnerRequest[]> {
  const rows = await sql`
    SELECT ${REQUEST_COLUMNS}, i.title AS "itemTitle", b.name AS "borrowerName"
    FROM borrow_requests r
    JOIN items i ON i.id = r.item_id
    JOIN users b ON b.id = r.borrower_id
    WHERE i.owner_id = ${ownerId}
      AND i.deleted_at IS NULL
    ORDER BY (r.status = 'pending') DESC, r.created_at DESC
  `;
  return rows as OwnerRequest[];
}

/**
 * Approves, declines, or marks a request returned for the item's owner.
 * Every UPDATE includes `i.owner_id = ownerId`, so nobody else can change a
 * decision, even with a hand-made request. Each decision is a single SQL
 * statement, so its changes happen together or not at all.
 * Throws BorrowRequestError (404 or 409) when nothing could be changed.
 */
export async function decideBorrowRequest(
  ownerId: string,
  requestId: string,
  decision: Decision,
): Promise<{ autoDeclined: number }> {
  if (!UUID_PATTERN.test(requestId)) {
    throw new BorrowRequestError("That request doesn't exist.", 404);
  }

  let changed = 0;
  let autoDeclined = 0;

  if (decision === "approve") {
    // Approve this request, mark the item lent out, and decline the other
    // pending requests for it (the item can only be with one borrower).
    //
    // `target` locks the item row first (FOR UPDATE OF i). If two approvals
    // for the same item arrive together, the second waits here until the
    // first finishes, then re-checks is_available, finds it false, and
    // changes nothing. Locking the item before any request row also avoids
    // a deadlock between the two. NOT EXISTS keeps a second loan from
    // starting if the owner marks a lent item available again (#15).
    const [result] = await sql`
      WITH target AS (
        SELECT r.id
        FROM borrow_requests r
        JOIN items i ON i.id = r.item_id
        WHERE r.id = ${requestId}
          AND i.owner_id = ${ownerId}
          AND i.deleted_at IS NULL
          AND i.is_available
          AND r.status = 'pending'
          AND NOT EXISTS (
            SELECT 1 FROM borrow_requests loan
            WHERE loan.item_id = i.id AND loan.status = 'approved'
          )
        FOR UPDATE OF i
      ),
      approved AS (
        UPDATE borrow_requests r
        SET status = 'approved', updated_at = now()
        FROM target t
        WHERE r.id = t.id
          AND r.status = 'pending'
        RETURNING r.id, r.item_id, r.borrower_id
      ),
      lent AS (
        UPDATE items i
        SET is_available = false, updated_at = now()
        FROM approved a
        WHERE i.id = a.item_id
        RETURNING i.id
      ),
      others AS (
        UPDATE borrow_requests r
        SET status = 'declined', updated_at = now()
        FROM approved a
        WHERE r.item_id = a.item_id
          AND r.id <> a.id
          AND r.status = 'pending'
        RETURNING r.id, r.borrower_id
      ),
      -- Tell the approved borrower, and everyone whose request was auto-declined.
      notify_approved AS (
        INSERT INTO notifications (user_id, request_id, type)
        SELECT a.borrower_id, a.id, 'request_approved'
        FROM approved a
      ),
      notify_auto_declined AS (
        INSERT INTO notifications (user_id, request_id, type)
        SELECT o.borrower_id, o.id, 'request_declined'
        FROM others o
      )
      SELECT
        (SELECT count(*) FROM approved)::int AS changed,
        (SELECT count(*) FROM lent)::int AS lent,
        (SELECT count(*) FROM others)::int AS "autoDeclined"
    `;
    changed = result.changed;
    autoDeclined = result.autoDeclined;
  } else if (decision === "decline") {
    // Decline the request and tell the borrower, in one statement.
    const rows = await sql`
      WITH declined AS (
        UPDATE borrow_requests r
        SET status = 'declined', updated_at = now()
        FROM items i
        WHERE r.id = ${requestId}
          AND i.id = r.item_id
          AND i.owner_id = ${ownerId}
          AND r.status = 'pending'
        RETURNING r.id, r.borrower_id
      ),
      notify_borrower AS (
        INSERT INTO notifications (user_id, request_id, type)
        SELECT d.borrower_id, d.id, 'request_declined'
        FROM declined d
      )
      SELECT id FROM declined
    `;
    changed = rows.length;
  } else {
    // The item came back: close the request and make the item available again.
    const [result] = await sql`
      WITH returned AS (
        UPDATE borrow_requests r
        SET status = 'returned', updated_at = now()
        FROM items i
        WHERE r.id = ${requestId}
          AND i.id = r.item_id
          AND i.owner_id = ${ownerId}
          AND r.status = 'approved'
        RETURNING r.item_id
      ),
      freed AS (
        UPDATE items i
        SET is_available = true, updated_at = now()
        FROM returned t
        WHERE i.id = t.item_id
        RETURNING i.id
      )
      SELECT
        (SELECT count(*) FROM returned)::int AS changed,
        (SELECT count(*) FROM freed)::int AS freed
    `;
    changed = result.changed;
  }

  if (changed === 0) {
    throw await explainNoChange(ownerId, requestId);
  }
  return { autoDeclined };
}

// Works out why a decision changed nothing, for a helpful error message.
async function explainNoChange(
  ownerId: string,
  requestId: string,
): Promise<BorrowRequestError> {
  const [row] = await sql`
    SELECT
      r.status,
      i.is_available AS "isAvailable",
      i.deleted_at IS NOT NULL AS "isDeleted",
      EXISTS (
        SELECT 1 FROM borrow_requests loan
        WHERE loan.item_id = i.id AND loan.status = 'approved'
      ) AS "onLoan"
    FROM borrow_requests r
    JOIN items i ON i.id = r.item_id
    WHERE r.id = ${requestId} AND i.owner_id = ${ownerId}
  `;

  // Not found and "not your item" get the same answer, so the error doesn't
  // reveal which requests exist on other people's items.
  if (!row) return new BorrowRequestError("That request doesn't exist.", 404);
  if (row.status === "pending") {
    // An item can be unavailable for more than one reason, so say which.
    if (row.isDeleted) {
      return new BorrowRequestError("That item has been removed.", 409);
    }
    if (row.onLoan) {
      return new BorrowRequestError(
        "That item is already lent out. Mark it returned before approving another request.",
        409,
      );
    }
    if (!row.isAvailable) {
      return new BorrowRequestError(
        "That item is marked unavailable right now.",
        409,
      );
    }
  }
  return new BorrowRequestError(
    `This request was already ${row.status}. Refresh to see the latest.`,
    409,
  );
}
