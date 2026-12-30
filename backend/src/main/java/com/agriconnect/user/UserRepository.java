package com.agriconnect.user;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByMobile(String mobile);

    boolean existsByMobile(String mobile);

    @Query("select u.mobile from AppUser u where u.mobile in :mobiles")
    List<String> registered(Collection<String> mobiles);

    boolean existsByRole(Role role);

    @Query("select u from AppUser u, Farmer f where f.user.id = :farmerUserId and u.id = f.consultantId")
    Optional<AppUser> findConsultantOfFarmer(Long farmerUserId);
}
