package com.agriconnect.farmer;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

/** Reads the farmer_balances view, the single place where balances are calculated. */
@Component
@RequiredArgsConstructor
public class BalanceReader {

    private final JdbcClient jdbc;
    private final EntityManager entityManager;

    public Balance of(Long farmerId) {
        return of(List.of(farmerId)).get(farmerId);
    }

    public Map<Long, Balance> of(Collection<Long> farmerIds) {
        Map<Long, Balance> balances = new HashMap<>();
        if (farmerIds.isEmpty()) {
            return balances;
        }
        if (entityManager.isJoinedToTransaction()) {
            entityManager.flush(); // so the view sees changes made earlier in this transaction
        }
        jdbc.sql("select * from farmer_balances where farmer_id in (:ids)")
                .param("ids", farmerIds)
                .query((ResultSet rs) -> {
                    balances.put(rs.getLong("farmer_id"), map(rs));
                });
        return balances;
    }

    public static Balance map(ResultSet rs) throws SQLException {
        return new Balance(rs.getBigDecimal("total_fee"), rs.getBigDecimal("paid"),
                rs.getBigDecimal("outstanding"), Balance.Status.valueOf(rs.getString("status")));
    }
}
