package com.genapp.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.Supplier;
import org.springframework.stereotype.Service;

/** Request counters per legacy request id and outcome (LGASTAT1 / LGWEBST5). */
@Service
public class StatisticsService {
    private final Map<String, AtomicLong[]> counters = new ConcurrentSkipListMap<>();

    public <T> T count(String requestId, Supplier<T> work) {
        AtomicLong[] pair = counters.computeIfAbsent(requestId,
                k -> new AtomicLong[] {new AtomicLong(), new AtomicLong()});
        try {
            T result = work.get();
            pair[0].incrementAndGet();
            return result;
        } catch (RuntimeException e) {
            pair[1].incrementAndGet();
            throw e;
        }
    }

    public List<Map<String, Object>> snapshot() {
        List<Map<String, Object>> rows = new ArrayList<>();
        counters.forEach((id, pair) -> rows.add(Map.of(
                "requestId", id, "succeeded", pair[0].get(), "failed", pair[1].get())));
        return rows;
    }

    public void reset() {
        counters.clear();
    }
}
