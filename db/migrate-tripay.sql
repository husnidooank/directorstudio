-- Jalankan SEKALI di database yang sudah berisi schema lama (Xendit).
-- Database baru dari schema.sql tidak perlu ini.
alter table orders rename column xendit_invoice_id to payment_ref;
