package com.example.bug_helper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.Map;
import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class BugExplainerController {

    @Value("${gemini.api.key}")
    private String apiKey;

    private final RestClient restClient = RestClient.create();

    // Test whether the backend is working
    @GetMapping("/test")
    public String test() {
        return "StackTrace Helper Backend is Working!";
    }

    // Explain Java errors using Gemini AI
    @PostMapping("/explain")
    public Object explain(@RequestBody Map<String, String> request) {

        String stackTrace = request.get("stackTrace");

        if (stackTrace == null || stackTrace.trim().isEmpty()) {
            return Map.of("error", "Please provide a Java stack trace.");
        }

        String prompt = "Explain this Java error in simple language. "
                + "Give the root cause and step-by-step solution:\n"
                + stackTrace;

        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(
                                Map.of("text", prompt)
                        ))
                )
        );

        return restClient.post()
                .uri("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=" + apiKey)
                .body(body)
                .retrieve()
                .body(Map.class);
    
}
}