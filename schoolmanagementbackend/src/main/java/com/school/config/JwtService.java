package com.school.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class JwtService {

    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
    private static final Pattern STRING_CLAIM_PATTERN = Pattern.compile("\"([^\"]+)\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
    private static final Pattern NUMBER_CLAIM_PATTERN = Pattern.compile("\"([^\"]+)\"\\s*:\\s*(\\d+)");

    private final byte[] secretBytes;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:86400000}") long expirationMs) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationMs = expirationMs;
    }

    public String generateToken(String username, String role) {
        long now = System.currentTimeMillis();
        long exp = now + expirationMs;

        String payloadJson = String.format(
                "{\"sub\":\"%s\",\"role\":\"%s\",\"iat\":%d,\"exp\":%d}",
                escapeJson(username),
                escapeJson(role),
                now,
                exp
        );

        String encodedHeader = base64UrlEncode(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
        String encodedPayload = base64UrlEncode(payloadJson.getBytes(StandardCharsets.UTF_8));
        String signingInput = encodedHeader + "." + encodedPayload;
        String signature = sign(signingInput);

        return signingInput + "." + signature;
    }

    public boolean isTokenValid(String token) {
        try {
            String[] parts = splitAndVerify(token);
            if (parts == null) {
                return false;
            }
            String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            Long exp = extractLongClaim(payloadJson, "exp");
            String sub = extractStringClaim(payloadJson, "sub");
            String role = extractStringClaim(payloadJson, "role");
            return sub != null && !sub.isBlank()
                    && role != null && !role.isBlank()
                    && exp != null && exp > System.currentTimeMillis();
        } catch (Exception e) {
            return false;
        }
    }

    public String extractUsername(String token) {
        String payloadJson = decodePayload(token);
        return payloadJson != null ? extractStringClaim(payloadJson, "sub") : null;
    }

    public String extractRole(String token) {
        String payloadJson = decodePayload(token);
        return payloadJson != null ? extractStringClaim(payloadJson, "role") : null;
    }

    private String decodePayload(String token) {
        try {
            String[] parts = splitAndVerify(token);
            if (parts == null) {
                return null;
            }
            return new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }

    private String[] splitAndVerify(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return null;
        }
        String signingInput = parts[0] + "." + parts[1];
        String expectedSignature = sign(signingInput);
        byte[] actualBytes = parts[2].getBytes(StandardCharsets.UTF_8);
        byte[] expectedBytes = expectedSignature.getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(actualBytes, expectedBytes)) {
            return null;
        }
        return parts;
    }

    private String sign(String signingInput) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            byte[] rawHmac = mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
            return base64UrlEncode(rawHmac);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to sign JWT", e);
        }
    }

    private static String base64UrlEncode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String escapeJson(String value) {
        if (value == null) {
            return "";
        }
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    private static String unescapeJson(String value) {
        return value
                .replace("\\\"", "\"")
                .replace("\\\\", "\\")
                .replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t");
    }

    private static String extractStringClaim(String json, String key) {
        Matcher matcher = STRING_CLAIM_PATTERN.matcher(json);
        while (matcher.find()) {
            if (key.equals(matcher.group(1))) {
                return unescapeJson(matcher.group(2));
            }
        }
        return null;
    }

    private static Long extractLongClaim(String json, String key) {
        Matcher matcher = NUMBER_CLAIM_PATTERN.matcher(json);
        while (matcher.find()) {
            if (key.equals(matcher.group(1))) {
                return Long.parseLong(matcher.group(2));
            }
        }
        return null;
    }
}
