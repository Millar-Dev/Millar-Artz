-- Reverses 20261213_crm.sql. Deletes every client, commission and activity
-- record — export them first if any have been entered.

begin;

alter table if exists certificates drop column if exists client_id;
drop table if exists client_activities;
drop table if exists commissions;
drop table if exists clients;

commit;
