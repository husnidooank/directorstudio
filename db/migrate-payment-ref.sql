-- Jalankan SEKALI di database yang sudah berisi schema lama (kolom xendit_invoice_id; berlaku untuk gateway apa pun).
-- Database baru dari schema.sql tidak perlu ini.
alter table orders rename column xendit_invoice_id to payment_ref;
