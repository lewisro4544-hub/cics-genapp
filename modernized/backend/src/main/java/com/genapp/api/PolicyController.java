package com.genapp.api;

import com.genapp.service.PolicyService;
import com.genapp.service.PolicyType;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class PolicyController {
    private final PolicyService policies;

    public PolicyController(PolicyService policies) {
        this.policies = policies;
    }

    @GetMapping("/customers/{customerNumber}/policies/{type}/{policyNumber}")
    public Map<String, Object> inquire(@PathVariable long customerNumber, @PathVariable String type,
                                       @PathVariable long policyNumber) {
        return policies.inquire(PolicyType.fromPath(type), customerNumber, policyNumber);
    }

    @PostMapping("/customers/{customerNumber}/policies/{type}")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> add(@PathVariable long customerNumber, @PathVariable String type,
                                   @RequestBody Map<String, Object> body) {
        return policies.add(PolicyType.fromPath(type), customerNumber, body);
    }

    @PutMapping("/customers/{customerNumber}/policies/{type}/{policyNumber}")
    public Map<String, Object> update(@PathVariable long customerNumber, @PathVariable String type,
                                      @PathVariable long policyNumber, @RequestBody Map<String, Object> body) {
        return policies.update(PolicyType.fromPath(type), customerNumber, policyNumber, body);
    }

    @DeleteMapping("/customers/{customerNumber}/policies/{type}/{policyNumber}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long customerNumber, @PathVariable String type,
                       @PathVariable long policyNumber) {
        policies.delete(PolicyType.fromPath(type), customerNumber, policyNumber);
    }

    @GetMapping("/policies/commercial")
    public List<Map<String, Object>> searchCommercial(@RequestParam(required = false) Long policyNumber,
                                                      @RequestParam(required = false) Long customerNumber,
                                                      @RequestParam(required = false) String postcode) {
        return policies.searchCommercial(policyNumber, customerNumber, postcode);
    }
}
