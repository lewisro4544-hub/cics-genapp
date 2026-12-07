package com.genapp.service;

import static com.genapp.service.Field.date;
import static com.genapp.service.Field.text;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Customer inquiry, add and update (LGICUS01/LGICDB01, LGACUS01/LGACDB01/LGACDB02, LGUCUS01/LGUCDB01). */
@Service
public class CustomerService {
    static final String DEFAULT_PASSWORD_HASH = "5732fec825535eeafb8fac50fee3a8aa";

    static final List<Field> FIELDS = List.of(
            text("firstName", "firstName", 10), text("lastName", "lastName", 20),
            date("dateOfBirth", "dateOfBirth", false), text("houseName", "houseName", 20),
            text("houseNumber", "houseNumber", 4), text("postcode", "postcode", 8),
            text("phoneHome", "phoneHome", 20), text("phoneMobile", "phoneMobile", 20),
            text("emailAddress", "emailAddress", 100));

    private final JdbcTemplate jdbc;
    private final StatisticsService stats;

    public CustomerService(JdbcTemplate jdbc, StatisticsService stats) {
        this.jdbc = jdbc;
        this.stats = stats;
    }

    public Map<String, Object> inquire(long customerNumber) {
        return stats.count("01ICUS", () -> {
            List<Map<String, Object>> rows =
                    jdbc.queryForList("SELECT * FROM customer WHERE customerNumber = ?", customerNumber);
            if (rows.isEmpty()) {
                throw GenAppException.notFound();
            }
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("customerNumber", customerNumber);
            Field.write(rows.get(0), FIELDS, out);
            return out;
        });
    }

    @Transactional
    public Map<String, Object> add(Map<String, Object> body) {
        long number = stats.count("01ACUS", () -> {
            Map<String, Object> values = validated(body);
            String sql = "INSERT INTO customer (" + String.join(", ", values.keySet()) + ") VALUES ("
                    + values.keySet().stream().map(c -> "?").collect(Collectors.joining(", ")) + ")";
            GeneratedKeyHolder key = new GeneratedKeyHolder();
            jdbc.update(con -> {
                PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
                int i = 1;
                for (Object v : values.values()) {
                    ps.setObject(i++, v);
                }
                return ps;
            }, key);
            long generated = key.getKey().longValue();
            jdbc.update("INSERT INTO customer_secure (customerNumber, customerPass, state_indicator, pass_changes)"
                    + " VALUES (?, ?, 'N', 0)", generated, DEFAULT_PASSWORD_HASH);
            return generated;
        });
        return read(number);
    }

    @Transactional
    public Map<String, Object> update(long customerNumber, Map<String, Object> body) {
        stats.count("01UCUS", () -> {
            Map<String, Object> values = validated(body);
            String sql = "UPDATE customer SET "
                    + values.keySet().stream().map(c -> c + " = ?").collect(Collectors.joining(", "))
                    + " WHERE customerNumber = ?";
            List<Object> args = new ArrayList<>(values.values());
            args.add(customerNumber);
            if (jdbc.update(sql, args.toArray()) == 0) {
                throw GenAppException.notFound();
            }
            return customerNumber;
        });
        return read(customerNumber);
    }

    private Map<String, Object> read(long customerNumber) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("customerNumber", customerNumber);
        Field.write(jdbc.queryForMap("SELECT * FROM customer WHERE customerNumber = ?", customerNumber),
                FIELDS, out);
        return out;
    }

    private Map<String, Object> validated(Map<String, Object> body) {
        List<String> errors = new ArrayList<>();
        Map<String, Object> values = Field.read(body, FIELDS, errors);
        if (!errors.isEmpty()) {
            throw GenAppException.invalid(errors);
        }
        // LGTESTC1 upper-cases the postcode before the add/update request
        values.put("postcode", values.get("postcode").toString().toUpperCase());
        return values;
    }
}
