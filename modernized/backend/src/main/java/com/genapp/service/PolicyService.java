package com.genapp.service;

import static com.genapp.service.Field.date;
import static com.genapp.service.Field.number;
import static com.genapp.service.Field.text;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Policy inquiry, add, update and delete (LGIPOL01/LGIPDB01, LGAPOL01/LGAPDB01, LGUPOL01/LGUPDB01, LGDPOL01/LGDPDB01). */
@Service
public class PolicyService {
    static final int SEARCH_LIMIT = 20;
    private static final DateTimeFormatter TIMESTAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss.SSSSSS");

    static final List<Field> COMMON = List.of(
            date("issueDate", "issueDate", true), date("expiryDate", "expiryDate", true),
            number("brokerId", "brokerId", Integer.MAX_VALUE), text("brokersReference", "brokersReference", 10),
            number("payment", "payment", 999999));

    private final JdbcTemplate jdbc;
    private final StatisticsService stats;

    public PolicyService(JdbcTemplate jdbc, StatisticsService stats) {
        this.jdbc = jdbc;
        this.stats = stats;
    }

    public Map<String, Object> inquire(PolicyType type, long customerNumber, long policyNumber) {
        return stats.count("01I" + type.requestSuffix, () -> {
            List<Map<String, Object>> rows = jdbc.queryForList(select(type)
                    + " AND p.customerNumber = ? AND p.policyNumber = ?", customerNumber, policyNumber);
            if (rows.isEmpty()) {
                throw GenAppException.notFound();
            }
            return toPolicy(type, rows.get(0));
        });
    }

    /** Commercial lookups 02ICOM (policy number), 03ICOM (customer number) and 05ICOM (postcode). */
    public List<Map<String, Object>> searchCommercial(Long policyNumber, Long customerNumber, String postcode) {
        String requestId = policyNumber != null ? "02ICOM" : customerNumber != null ? "03ICOM" : "05ICOM";
        return stats.count(requestId, () -> {
            String where;
            Object key;
            if (policyNumber != null) {
                where = " AND p.policyNumber = ?";
                key = policyNumber;
            } else if (customerNumber != null) {
                where = " AND p.customerNumber = ?";
                key = customerNumber;
            } else if (postcode != null && !postcode.isBlank()) {
                where = " AND UPPER(TRIM(t.zipcode)) = ?";
                key = postcode.trim().toUpperCase();
            } else {
                throw GenAppException.invalid(List.of("Enter a customer number, a policy number or a postcode"));
            }
            List<Map<String, Object>> rows = jdbc.queryForList(select(PolicyType.COMMERCIAL) + where
                    + " ORDER BY p.policyNumber FETCH FIRST " + SEARCH_LIMIT + " ROWS ONLY", key);
            if (rows.isEmpty()) {
                throw GenAppException.notFound();
            }
            return rows.stream().map(r -> toPolicy(PolicyType.COMMERCIAL, r)).toList();
        });
    }

    @Transactional
    public Map<String, Object> add(PolicyType type, long customerNumber, Map<String, Object> body) {
        long policyNumber = stats.count("01A" + type.requestSuffix, () -> {
            List<String> errors = new ArrayList<>();
            Map<String, Object> common = Field.read(body, COMMON, errors);
            Map<String, Object> specific = Field.read(body, type.fields, errors);
            if (!errors.isEmpty()) {
                throw GenAppException.invalid(errors);
            }
            // SQLCODE -530 in LGAPDB01: the customer foreign key is not satisfied
            Integer owners = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM customer WHERE customerNumber = ?", Integer.class, customerNumber);
            if (owners == null || owners == 0) {
                throw GenAppException.customerMissing();
            }
            String now = now();
            common.put("customerNumber", customerNumber);
            common.put("policyType", type.code);
            common.put("lastChanged", now);
            common.put("commission", 0);
            long generated = insert("policy", common, true);
            specific.put("policyNumber", generated);
            if (type == PolicyType.COMMERCIAL) {
                specific.put("requestDate", now);
                specific.put("startDate", common.get("issueDate"));
                specific.put("renewalDate", common.get("expiryDate"));
            }
            insert(type.table, specific, false);
            return generated;
        });
        return read(type, customerNumber, policyNumber);
    }

    @Transactional
    public Map<String, Object> update(PolicyType type, long customerNumber, long policyNumber,
                                      Map<String, Object> body) {
        if (!type.updatable) {
            throw GenAppException.unknownRequest("Commercial policies cannot be updated");
        }
        stats.count("01U" + type.requestSuffix, () -> {
            List<String> errors = new ArrayList<>();
            Map<String, Object> common = Field.read(body, COMMON, errors);
            Map<String, Object> specific = Field.read(body, type.fields, errors);
            Object supplied = body == null ? null : body.get("lastChanged");
            if (supplied == null || supplied.toString().isBlank()) {
                errors.add("lastChanged is required");
            }
            if (!errors.isEmpty()) {
                throw GenAppException.invalid(errors);
            }
            List<String> current = jdbc.queryForList(
                    "SELECT lastChanged FROM policy WHERE customerNumber = ? AND policyNumber = ? FOR UPDATE",
                    String.class, customerNumber, policyNumber);
            if (current.isEmpty()) {
                throw GenAppException.notFound();
            }
            if (!current.get(0).trim().equals(supplied.toString().trim())) {
                throw GenAppException.changed();
            }
            List<Object> args = new ArrayList<>(specific.values());
            args.add(policyNumber);
            int changed = jdbc.update("UPDATE " + type.table + " SET "
                    + specific.keySet().stream().map(c -> c + " = ?").collect(Collectors.joining(", "))
                    + " WHERE policyNumber = ?", args.toArray());
            if (changed == 0) {
                throw GenAppException.notFound();
            }
            // LGUPDB01 does not update payment or commission
            // Broker details are not on the policy screens, so they are kept unless the caller sends them.
            jdbc.update("UPDATE policy SET issueDate = ?, expiryDate = ?, lastChanged = ?,"
                            + " brokerId = COALESCE(?, brokerId), brokersReference = COALESCE(?, brokersReference)"
                            + " WHERE policyNumber = ?",
                    common.get("issueDate"), common.get("expiryDate"), now(),
                    body.get("brokerId") == null ? null : common.get("brokerId"),
                    body.get("brokersReference") == null ? null : common.get("brokersReference"), policyNumber);
            return policyNumber;
        });
        return read(type, customerNumber, policyNumber);
    }

    /** Idempotent: a policy that is already gone is a success, as intended by LGDPDB01. */
    @Transactional
    public void delete(PolicyType type, long customerNumber, long policyNumber) {
        stats.count("01D" + type.requestSuffix, () -> jdbc.update(
                "DELETE FROM policy WHERE customerNumber = ? AND policyNumber = ?", customerNumber, policyNumber));
    }

    private Map<String, Object> read(PolicyType type, long customerNumber, long policyNumber) {
        return toPolicy(type, jdbc.queryForMap(select(type) + " AND p.customerNumber = ? AND p.policyNumber = ?",
                customerNumber, policyNumber));
    }

    private static String select(PolicyType type) {
        return "SELECT p.customerNumber AS p_customer, p.policyNumber AS p_policy, p.policyType AS p_type,"
                + " p.issueDate, p.expiryDate, p.lastChanged, p.brokerId, p.brokersReference, p.payment, t.*"
                + " FROM policy p, " + type.table + " t WHERE p.policyNumber = t.policyNumber";
    }

    private static Map<String, Object> toPolicy(PolicyType type, Map<String, Object> row) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("policyNumber", row.get("P_POLICY"));
        out.put("customerNumber", row.get("P_CUSTOMER"));
        out.put("policyType", type.code);
        out.put("lastChanged", row.get("LASTCHANGED"));
        Field.write(row, COMMON, out);
        Field.write(row, type.fields, out);
        return out;
    }

    private long insert(String table, Map<String, Object> values, boolean generated) {
        String sql = "INSERT INTO " + table + " (" + String.join(", ", values.keySet()) + ") VALUES ("
                + values.keySet().stream().map(c -> "?").collect(Collectors.joining(", ")) + ")";
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = generated
                    ? con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS) : con.prepareStatement(sql);
            int i = 1;
            for (Object v : values.values()) {
                ps.setObject(i++, v);
            }
            return ps;
        }, key);
        return generated ? key.getKey().longValue() : 0;
    }

    private static String now() {
        return LocalDateTime.now().format(TIMESTAMP);
    }
}
