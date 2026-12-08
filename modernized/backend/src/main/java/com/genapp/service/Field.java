package com.genapp.service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * One request/response field: its JSON name, database column and the limit taken from
 * the COBOL picture in lgcmarea.cpy.
 */
public record Field(String json, String column, Kind kind, long max, boolean required) {

    public enum Kind { TEXT, NUMBER, DATE, FLAG }

    private static final DateTimeFormatter ISO =
            DateTimeFormatter.ofPattern("uuuu-MM-dd").withResolverStyle(ResolverStyle.STRICT);

    public static Field text(String json, String column, int maxLength) {
        return new Field(json, column, Kind.TEXT, maxLength, false);
    }

    public static Field number(String json, String column, long maxValue) {
        return new Field(json, column, Kind.NUMBER, maxValue, false);
    }

    public static Field date(String json, String column, boolean required) {
        return new Field(json, column, Kind.DATE, 10, required);
    }

    public static Field flag(String json, String column) {
        return new Field(json, column, Kind.FLAG, 1, false);
    }

    /** Validates the body against the fields; returns column name to value, collecting errors. */
    public static Map<String, Object> read(Map<String, Object> body, List<Field> fields, List<String> errors) {
        Map<String, Object> values = new LinkedHashMap<>();
        for (Field f : fields) {
            Object raw = body == null ? null : body.get(f.json);
            String text = raw == null ? "" : raw.toString().trim();
            if (raw != null && !(raw instanceof String) && !(raw instanceof Number)) {
                errors.add(f.json + " must be a simple value");
                continue;
            }
            switch (f.kind) {
                case TEXT -> {
                    if (text.length() > f.max) {
                        errors.add(f.json + " must be at most " + f.max + " characters");
                    }
                    values.put(f.column, text);
                }
                case NUMBER -> {
                    if (text.isEmpty()) {
                        values.put(f.column, 0L);
                    } else if (!text.matches("\\d{1,18}") || Long.parseLong(text) > f.max) {
                        errors.add(f.json + " must be a whole number from 0 to " + f.max);
                    } else {
                        values.put(f.column, Long.parseLong(text));
                    }
                }
                case DATE -> {
                    if (text.isEmpty()) {
                        if (f.required) {
                            errors.add(f.json + " is required (yyyy-mm-dd)");
                        }
                        values.put(f.column, null);
                    } else {
                        try {
                            values.put(f.column, java.sql.Date.valueOf(LocalDate.parse(text, ISO)));
                        } catch (DateTimeParseException e) {
                            errors.add(f.json + " must be a valid date in yyyy-mm-dd form");
                        }
                    }
                }
                case FLAG -> {
                    String flag = text.toUpperCase();
                    if (!flag.isEmpty() && !flag.equals("Y") && !flag.equals("N")) {
                        errors.add(f.json + " must be Y or N");
                    }
                    values.put(f.column, flag.isEmpty() ? "N" : flag);
                }
            }
        }
        return values;
    }

    /** Copies the fields of a database row into a response map under their JSON names. */
    public static void write(Map<String, Object> row, List<Field> fields, Map<String, Object> out) {
        for (Field f : fields) {
            Object value = row.get(f.column.toUpperCase());
            if (f.kind == Kind.NUMBER) {
                out.put(f.json, value == null ? 0 : value);
            } else {
                out.put(f.json, value == null ? "" : value.toString().trim());
            }
        }
    }
}
