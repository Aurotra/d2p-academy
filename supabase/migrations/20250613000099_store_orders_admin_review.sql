-- Allow store PayTR amount mismatches to land in admin_review without granting entitlement.

alter table public.store_orders
  drop constraint if exists store_orders_status_check;

alter table public.store_orders
  add constraint store_orders_status_check
  check (
    status in (
      'pending_payment',
      'paid',
      'processing',
      'shipped',
      'completed',
      'failed',
      'cancelled',
      'refunded',
      'admin_review'
    )
  );

comment on column public.store_orders.status is
  'Fulfillment/payment status. admin_review = PayTR amount mismatch awaiting manual check.';
