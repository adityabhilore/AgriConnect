package com.agriconnect.farmer;

import java.sql.ResultSet;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

/** Reads the plot_labels view: "Onion", or "Grapes 1" and "Grapes 2" when there are several. */
@Component
@RequiredArgsConstructor
public class PlotLabels {

    private final JdbcClient jdbc;
    private final EntityManager entityManager;

    public Map<Long, String> of(Collection<Plot> plots) {
        Map<Long, String> labels = new HashMap<>();
        var ids = plots.stream().filter(Objects::nonNull).map(Plot::getId).distinct().toList();
        if (ids.isEmpty()) {
            return labels;
        }
        if (entityManager.isJoinedToTransaction()) {
            entityManager.flush(); // so the view sees changes made earlier in this transaction
        }
        jdbc.sql("select plot_id, label from plot_labels where plot_id in (:ids)")
                .param("ids", ids)
                .query((ResultSet rs) -> {
                    labels.put(rs.getLong("plot_id"), rs.getString("label"));
                });
        return labels;
    }
}
