package com.agriconnect.farmer;

import java.time.LocalDate;
import java.time.LocalTime;

import com.agriconnect.common.ApiException;
import com.agriconnect.user.AppUser;
import com.agriconnect.village.Village;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A farmer's profile. Name, mobile and login live on the linked user. */
@Entity
@Table(name = "farmers")
@Getter
@Setter
@NoArgsConstructor
public class Farmer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private AppUser user;

    private Long consultantId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "village_id")
    private Village village;

    private String address;
    private int visitIntervalDays;

    /** Drives the visit schedule. Empty when the next visit is not planned yet. */
    private LocalDate nextVisitDate;
    /** The time is optional, and so is its end. */
    private LocalTime nextVisitFrom;
    private LocalTime nextVisitTo;

    public record Plan(LocalDate date, LocalTime from, LocalTime to) {
    }

    public Plan plan() {
        return new Plan(nextVisitDate, nextVisitFrom, nextVisitTo);
    }

    public void planVisit(LocalDate date, LocalTime from, LocalTime to) {
        requireSensibleTime(from, to);
        nextVisitDate = date;
        nextVisitFrom = date == null ? null : from;
        nextVisitTo = date == null ? null : to;
    }

    public static void requireSensibleTime(LocalTime from, LocalTime to) {
        if (to != null && from == null) {
            throw ApiException.badRequest("Choose the time the visit starts, or leave both times empty");
        }
        if (to != null && !to.isAfter(from)) {
            throw ApiException.badRequest("The visit must end after it starts");
        }
    }
}
