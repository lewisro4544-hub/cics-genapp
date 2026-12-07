package com.genapp.service;

import static com.genapp.service.Field.date;
import static com.genapp.service.Field.flag;
import static com.genapp.service.Field.number;
import static com.genapp.service.Field.text;

import java.util.List;

/** The four policy types with their legacy request suffix, type table and type-specific fields. */
public enum PolicyType {
    MOTOR("M", "MOT", "motor", "Motor", true, List.of(
            text("make", "make", 15), text("model", "model", 15), number("value", "value", 999999),
            text("regNumber", "regNumber", 7), text("colour", "colour", 8), number("cc", "cc", 9999),
            date("manufactured", "yearOfManufacture", false), number("premium", "premium", 999999),
            number("accidents", "accidents", 999999))),
    ENDOWMENT("E", "END", "endowment", "Life", true, List.of(
            flag("withProfits", "withProfits"), flag("equities", "equities"), flag("managedFund", "managedFund"),
            text("fundName", "fundName", 10), number("term", "term", 99), number("sumAssured", "sumAssured", 999999),
            text("lifeAssured", "lifeAssured", 31))),
    HOUSE("H", "HOU", "house", "House", true, List.of(
            text("propertyType", "propertyType", 15), number("bedrooms", "bedrooms", 999),
            number("value", "value", 99999999), text("houseName", "houseName", 20),
            text("houseNumber", "houseNumber", 4), text("postcode", "postcode", 8))),
    COMMERCIAL("C", "COM", "commercial", "Commercial", false, List.of(
            text("address", "address", 255), text("postcode", "zipcode", 8), text("latitude", "latitudeN", 11),
            text("longitude", "longitudeW", 11), text("customer", "customer", 255),
            text("propertyType", "propertyType", 255),
            number("firePeril", "firePeril", 9999), number("firePremium", "firePremium", 99999999),
            number("crimePeril", "crimePeril", 9999), number("crimePremium", "crimePremium", 99999999),
            number("floodPeril", "floodPeril", 9999), number("floodPremium", "floodPremium", 99999999),
            number("weatherPeril", "weatherPeril", 9999), number("weatherPremium", "weatherPremium", 99999999),
            number("status", "status", 9999), text("rejectionReason", "rejectionReason", 255)));

    public final String code;
    public final String requestSuffix;
    public final String table;
    public final String label;
    public final boolean updatable;
    public final List<Field> fields;

    PolicyType(String code, String requestSuffix, String table, String label, boolean updatable,
               List<Field> fields) {
        this.code = code;
        this.requestSuffix = requestSuffix;
        this.table = table;
        this.label = label;
        this.updatable = updatable;
        this.fields = fields;
    }

    public static PolicyType fromPath(String name) {
        for (PolicyType t : values()) {
            if (t.table.equalsIgnoreCase(name)) {
                return t;
            }
        }
        throw GenAppException.unknownRequest("Unknown policy type: " + name);
    }
}
