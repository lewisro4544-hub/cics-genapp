package com.genapp;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
class GenAppApiTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder req,
                               Map<String, Object> body) throws Exception {
        return mvc.perform(req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)));
    }

    private Map<String, Object> parse(ResultActions r) throws Exception {
        return json.readValue(r.andReturn().getResponse().getContentAsString(), Map.class);
    }

    private long newCustomer() throws Exception {
        return ((Number) parse(send(post("/api/customers"), Map.of("firstName", "Test", "lastName", "Person",
                "dateOfBirth", "1990-01-01", "postcode", "ab12cd")).andExpect(status().isCreated()))
                .get("customerNumber")).longValue();
    }

    private Map<String, Object> motor() {
        Map<String, Object> m = new HashMap<>(Map.of("issueDate", "2026-01-01", "expiryDate", "2027-01-01",
                "make", "TESLA", "model", "3", "value", 30000, "regNumber", "EV1", "colour", "WHITE"));
        m.putAll(Map.of("cc", 0, "manufactured", "2024-03-01", "premium", 600, "accidents", 0));
        return m;
    }

    @Test
    void healthIsUp() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void seedCustomerIsReturnedTrimmed() throws Exception {
        mvc.perform(get("/api/customers/1")).andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Andrew"))
                .andExpect(jsonPath("$.dateOfBirth").value("1950-07-11"))
                .andExpect(jsonPath("$.houseName").value(""))
                .andExpect(jsonPath("$.postcode").value("PI101OO"));
    }

    @Test
    void unknownCustomerIsReturnCode01() throws Exception {
        mvc.perform(get("/api/customers/999999")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.returnCode").value("01"))
                .andExpect(jsonPath("$.message").value("No data was returned."));
    }

    @Test
    void addCustomerGeneratesNumberAndUpperCasesPostcode() throws Exception {
        long number = newCustomer();
        mvc.perform(get("/api/customers/" + number)).andExpect(status().isOk())
                .andExpect(jsonPath("$.customerNumber", greaterThanOrEqualTo(1000001)))
                .andExpect(jsonPath("$.postcode").value("AB12CD"));
    }

    @Test
    void tooLongFirstNameIsReturnCode98() throws Exception {
        send(post("/api/customers"), Map.of("firstName", "Christopher")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.returnCode").value("98")).andExpect(jsonPath("$.details", hasSize(1)));
    }

    @Test
    void updateCustomerAndUnknownCustomer() throws Exception {
        long number = newCustomer();
        send(put("/api/customers/" + number), Map.of("firstName", "New", "houseName", "Rose Cottage"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.houseName").value("Rose Cottage"));
        send(put("/api/customers/999999"), Map.of("firstName", "X")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.returnCode").value("01"));
    }

    @Test
    void seedPoliciesOfEachType() throws Exception {
        mvc.perform(get("/api/customers/2/policies/motor/1")).andExpect(status().isOk())
                .andExpect(jsonPath("$.make").value("FORD")).andExpect(jsonPath("$.manufactured").value("1999-07-19"))
                .andExpect(jsonPath("$.lastChanged").value("2011-05-11 17:12:17.000000"));
        mvc.perform(get("/api/customers/8/policies/endowment/4")).andExpect(status().isOk())
                .andExpect(jsonPath("$.fundName").value("LIONTMR")).andExpect(jsonPath("$.sumAssured").value(12500));
        mvc.perform(get("/api/customers/4/policies/house/6")).andExpect(status().isOk())
                .andExpect(jsonPath("$.value").value(1500000));
        mvc.perform(get("/api/customers/5/policies/commercial/9")).andExpect(status().isOk())
                .andExpect(jsonPath("$.customer").value("Burnley Football Club"))
                .andExpect(jsonPath("$.firePremium").value(44000));
    }

    @Test
    void policyNeedsOwningCustomerAndMatchingType() throws Exception {
        mvc.perform(get("/api/customers/3/policies/motor/1")).andExpect(status().isNotFound());
        mvc.perform(get("/api/customers/2/policies/house/1")).andExpect(status().isNotFound());
        mvc.perform(get("/api/customers/6/policies/house/7")).andExpect(status().isOk());
        mvc.perform(get("/api/customers/6/policies/commercial/7")).andExpect(status().isNotFound());
        mvc.perform(get("/api/customers/2/policies/boat/1")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.returnCode").value("99"));
    }

    @Test
    void addPolicyForUnknownCustomerIsReturnCode70() throws Exception {
        send(post("/api/customers/999999/policies/motor"), motor()).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.returnCode").value("70"))
                .andExpect(jsonPath("$.message").value("Customer does not exist"));
    }

    @Test
    void motorLifecycleWithTimestampCheck() throws Exception {
        long customer = newCustomer();
        Map<String, Object> created = parse(send(post("/api/customers/" + customer + "/policies/motor"), motor())
                .andExpect(status().isCreated()).andExpect(jsonPath("$.policyNumber", greaterThanOrEqualTo(1000001))));
        String url = "/api/customers/" + customer + "/policies/motor/" + created.get("policyNumber");

        Map<String, Object> change = motor();
        change.put("colour", "BLACK");
        send(put(url), change).andExpect(status().isBadRequest()).andExpect(jsonPath("$.returnCode").value("98"));
        change.put("lastChanged", "2000-01-01 00:00:00.000000");
        send(put(url), change).andExpect(status().isConflict()).andExpect(jsonPath("$.returnCode").value("02"));
        change.put("lastChanged", created.get("lastChanged"));
        Thread.sleep(2);
        send(put(url), change).andExpect(status().isOk()).andExpect(jsonPath("$.colour").value("BLACK"))
                .andExpect(jsonPath("$.lastChanged", not(created.get("lastChanged"))));

        mvc.perform(delete(url)).andExpect(status().isNoContent());
        mvc.perform(delete(url)).andExpect(status().isNoContent());
        mvc.perform(get(url)).andExpect(status().isNotFound());
        send(put(url), change).andExpect(status().isNotFound()).andExpect(jsonPath("$.returnCode").value("01"));
    }

    @Test
    void invalidPolicyValuesAreReturnCode98() throws Exception {
        Map<String, Object> bad = motor();
        bad.put("issueDate", "2026-02-30");
        bad.put("cc", 10000);
        bad.put("value", -1);
        send(post("/api/customers/1/policies/motor"), bad).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.returnCode").value("98")).andExpect(jsonPath("$.details", hasSize(3)));
        send(post("/api/customers/1/policies/endowment"),
                Map.of("issueDate", "2026-01-01", "expiryDate", "2027-01-01", "withProfits", "X"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/customers/abc")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.returnCode").value("98"));
    }

    @Test
    void commercialSearchAddDeleteAndNoUpdate() throws Exception {
        mvc.perform(get("/api/policies/commercial").param("postcode", "so212jn")).andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].policyNumber").value(10));
        mvc.perform(get("/api/policies/commercial").param("customerNumber", "5")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].address").value("TURF MOOR"));
        mvc.perform(get("/api/policies/commercial").param("policyNumber", "10")).andExpect(status().isOk());
        mvc.perform(get("/api/policies/commercial").param("policyNumber", "1")).andExpect(status().isNotFound());
        mvc.perform(get("/api/policies/commercial")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.returnCode").value("98"));

        long customer = newCustomer();
        Map<String, Object> created = parse(send(post("/api/customers/" + customer + "/policies/commercial"),
                Map.of("issueDate", "2026-01-01", "expiryDate", "2027-01-01", "address", "1 HIGH ST",
                        "postcode", "ZZ11ZZ", "firePeril", 1, "firePremium", 100, "status", 1))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.issueDate").value("2026-01-01")));
        String url = "/api/customers/" + customer + "/policies/commercial/" + created.get("policyNumber");
        send(put(url), created).andExpect(status().isBadRequest()).andExpect(jsonPath("$.returnCode").value("99"));
        mvc.perform(delete(url)).andExpect(status().isNoContent());
        mvc.perform(get(url)).andExpect(status().isNotFound());
    }

    @Test
    void setupSummaryAndStatistics() throws Exception {
        mvc.perform(post("/api/setup")).andExpect(status().isOk()).andExpect(jsonPath("$.lowCustomer").value(1))
                .andExpect(jsonPath("$.customers", greaterThanOrEqualTo(10)));
        mvc.perform(get("/api/customers/1"));
        mvc.perform(get("/api/customers/999999"));
        mvc.perform(get("/api/statistics")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.requestId=='01ICUS')].succeeded").value(1))
                .andExpect(jsonPath("$[?(@.requestId=='01ICUS')].failed").value(1));
        mvc.perform(get("/api/nothing")).andExpect(status().isNotFound());
    }
}
