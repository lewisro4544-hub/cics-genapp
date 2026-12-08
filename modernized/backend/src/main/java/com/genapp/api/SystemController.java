package com.genapp.api;

import com.genapp.service.StatisticsService;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Health, setup (LGSETUP) and statistics (LGASTAT1 / LGWEBST5). */
@RestController
@RequestMapping("/api")
public class SystemController {
    private final JdbcTemplate jdbc;
    private final StatisticsService stats;

    public SystemController(JdbcTemplate jdbc, StatisticsService stats) {
        this.jdbc = jdbc;
        this.stats = stats;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        jdbc.queryForObject("SELECT 1", Integer.class);
        return Map.of("status", "UP");
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        Map<String, Object> row = jdbc.queryForMap("SELECT MIN(customerNumber) AS low, MAX(customerNumber) AS high,"
                + " COUNT(*) AS customers FROM customer");
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("lowCustomer", row.get("LOW"));
        out.put("highCustomer", row.get("HIGH"));
        out.put("customers", row.get("CUSTOMERS"));
        out.put("policies", jdbc.queryForObject("SELECT COUNT(*) FROM policy", Long.class));
        return out;
    }

    @PostMapping("/setup")
    public Map<String, Object> setup() {
        stats.reset();
        return summary();
    }

    @GetMapping("/statistics")
    public List<Map<String, Object>> statistics() {
        return stats.snapshot();
    }
}
