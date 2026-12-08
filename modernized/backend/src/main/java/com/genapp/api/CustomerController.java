package com.genapp.api;

import com.genapp.service.CustomerService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {
    private final CustomerService customers;

    public CustomerController(CustomerService customers) {
        this.customers = customers;
    }

    @GetMapping("/{customerNumber}")
    public Map<String, Object> inquire(@PathVariable long customerNumber) {
        return customers.inquire(customerNumber);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> add(@RequestBody Map<String, Object> body) {
        return customers.add(body);
    }

    @PutMapping("/{customerNumber}")
    public Map<String, Object> update(@PathVariable long customerNumber, @RequestBody Map<String, Object> body) {
        return customers.update(customerNumber, body);
    }
}
