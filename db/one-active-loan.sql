-- One active loan per item (issue #6).
-- Run once on the shared Neon database by the owner of borrow_requests.
-- Safe to re-run.
--
-- The approval code already checks that an item has no approved request
-- before approving another one. This index makes the database itself refuse
-- a second 'approved' request for the same item, whatever code path tries it.
CREATE UNIQUE INDEX IF NOT EXISTS one_active_loan
  ON borrow_requests (item_id)
  WHERE status = 'approved';
