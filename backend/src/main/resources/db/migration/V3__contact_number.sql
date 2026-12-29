-- The number farmers may call. Empty until the consultant chooses one, so nobody sees a login number by accident.
alter table users add column contact_mobile varchar(10);
