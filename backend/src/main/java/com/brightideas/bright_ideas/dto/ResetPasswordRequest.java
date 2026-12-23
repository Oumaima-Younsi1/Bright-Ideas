package com.brightideas.bright_ideas.dto;

public record ResetPasswordRequest(String email, String code, String newPassword) {
}
