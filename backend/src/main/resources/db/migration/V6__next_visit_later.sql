-- The consultant often does not know the next date while still on the farm. It can be planned later, so it may be empty.
alter table farmers alter column next_visit_date drop not null;
alter table visits alter column next_visit_date drop not null;
