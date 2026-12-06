import "server-only";
import { sql } from "./db";
import type { UserNotification } from "./types";
import { cache } from "react";

/** The user's newest notifications, with the details needed to describe them. */
export async function getNotifications(
  userId: string,
): Promise<UserNotification[]> {
  const rows = await sql`
    SELECT
      n.id,
      n.type,
      n.read_at IS NOT NULL               AS "isRead",
      n.created_at                        AS "createdAt",
      i.title                             AS "itemTitle",
      b.name                              AS "borrowerName",
      o.name                              AS "ownerName",
      to_char(r.start_date, 'YYYY-MM-DD') AS "startDate",
      to_char(r.due_date, 'YYYY-MM-DD')   AS "dueDate"
    FROM notifications n
    JOIN borrow_requests r ON r.id = n.request_id
    JOIN items i           ON i.id = r.item_id
    JOIN users b           ON b.id = r.borrower_id
    JOIN users o           ON o.id = i.owner_id
    WHERE n.user_id = ${userId}
    ORDER BY n.created_at DESC
    LIMIT 50
  `;
  return rows as UserNotification[];
}

/**
 * How many of the user's notifications are unread (for the header link and
 * the dashboard).
 *
 * Wrapped in React's cache(): the header and the dashboard both call this
 * while rendering the same request, but the query runs only once and both get
 * the same number. The cache lasts for one request only, so the count is
 * fresh on every page load.
 */
export const getUnreadCount = cache(async (userId: string): Promise<number> => {
  const [row] = await sql`
    SELECT count(*)::int AS count
    FROM notifications
    WHERE user_id = ${userId} AND read_at IS NULL
  `;
  return row.count as number;
});

/** Marks every unread notification for this user as read. */
export async function markAllNotificationsRead(userId: string): Promise<void> {
  await sql`
    UPDATE notifications
    SET read_at = now()
    WHERE user_id = ${userId} AND read_at IS NULL
  `;
}

/**
 * Adds due-date reminders for the user's current loans: "due soon" (1–2 days
 * before), "due today", and "overdue". Safe to repeat: UNIQUE (request_id,
 * type) means each loan gets at most one of each.
 *
 * Wrapped in React's cache(): the header and the notifications page both call
 * this while rendering the same request, but the query runs only once and both
 * wait for that one result, so the count and the list stay in sync.
 */
export const addDueReminders = cache(async (userId: string): Promise<void> => {
  await sql`
      INSERT INTO notifications (user_id, request_id, type)
      SELECT
        r.borrower_id,
        r.id,
        CASE
          WHEN r.due_date < current_date THEN 'overdue'
          WHEN r.due_date = current_date THEN 'due_today'
          ELSE 'due_soon'
        END
      FROM borrow_requests r
      WHERE r.borrower_id = ${userId}
        AND r.status = 'approved'
        AND r.due_date <= current_date + 2
      ON CONFLICT (request_id, type) DO NOTHING
    `;
});
