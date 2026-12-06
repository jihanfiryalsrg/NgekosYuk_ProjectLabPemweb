-- ============================================================
-- Skema database Ngekos Yuk (PostgreSQL)
-- Mengikuti rancangan basis data dari dokumen NGEKOS_YUK.pdf
-- Catatan: listrik dan air dihapus, karena sudah termasuk sewa.
-- Dijalankan otomatis oleh: npm run db:setup (folder backend)
-- ============================================================

drop table if exists complaints, payments, invoices, tenants, bookings, rooms, users cascade;

create table users (
  id_user serial primary key,
  name_user varchar(100) not null,
  email_user varchar(100) not null unique,
  password_user varchar(255) not null,
  phone_user varchar(20),
  role_user varchar(10) not null check (role_user in ('owner', 'tenant')),
  created_at_user timestamp not null default now()
);

create table rooms (
  id_room serial primary key,
  number_room varchar(10) not null unique,
  floor_room smallint not null check (floor_room > 0),
  type_room varchar(10) not null check (type_room in ('Standar', 'Deluxe', 'Premium')),
  price_room numeric(10,2) not null check (price_room > 0),
  facilities_room text,
  status_room varchar(20) not null default 'available'
    check (status_room in ('available', 'occupied', 'maintenance'))
);

create table bookings (
  id_booking serial primary key,
  name_booking varchar(100) not null,
  phone_booking varchar(20) not null,
  email_booking varchar(100) not null,
  id_room int not null references rooms(id_room),
  planned_checkin date not null,
  notes_booking text,
  status_booking varchar(10) not null default 'pending'
    check (status_booking in ('pending', 'accepted', 'rejected')),
  created_at_booking timestamp not null default now()
);

create table tenants (
  id_tenant serial primary key,
  id_user int unique references users(id_user) on delete set null,
  id_room int not null references rooms(id_room),
  id_booking int unique references bookings(id_booking),
  start_date_tenant date not null,
  status_tenant varchar(10) not null default 'active'
    check (status_tenant in ('active', 'inactive'))
);

create table invoices (
  id_invoice serial primary key,
  id_tenant int not null references tenants(id_tenant),
  billing_period_invoice date not null,
  room_fee_invoice numeric(10,2) not null,
  total_amount_invoice numeric(10,2) not null,
  due_date_invoice date not null,
  status_invoice varchar(25) not null default 'unpaid'
    check (status_invoice in ('unpaid', 'waiting_verification', 'paid')),
  created_at_invoice timestamp not null default now(),
  unique (id_tenant, billing_period_invoice)
);

create table payments (
  id_payment serial primary key,
  id_invoice int not null references invoices(id_invoice),
  method_payment varchar(30) not null,
  amount_payment numeric(10,2) not null check (amount_payment > 0),
  proof_payment varchar(255) not null,
  status_payment varchar(10) not null default 'pending'
    check (status_payment in ('pending', 'verified', 'rejected')),
  paid_at_payment timestamp not null default now(),
  verified_at_payment timestamp
);

create table complaints (
  id_complaint serial primary key,
  id_tenant int not null references tenants(id_tenant),
  title_complaint varchar(150) not null,
  description_complaint text not null,
  status_complaint varchar(15) not null default 'pending'
    check (status_complaint in ('pending', 'in_progress', 'done')),
  created_at_complaint timestamp not null default now()
);

create index on bookings (created_at_booking);
create index on invoices (billing_period_invoice);
create index on payments (paid_at_payment);
