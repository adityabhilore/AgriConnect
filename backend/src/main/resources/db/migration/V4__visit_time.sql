-- The time of the next visit is optional: "11:00", or "11:00 to 11:30".
alter table farmers
    add column next_visit_from time,
    add column next_visit_to time,
    add constraint farmers_next_visit_time
        check (next_visit_to is null or (next_visit_from is not null and next_visit_to > next_visit_from));

alter table visits
    add column next_visit_from time,
    add column next_visit_to time,
    add constraint visits_next_visit_time
        check (next_visit_to is null or (next_visit_from is not null and next_visit_to > next_visit_from));
