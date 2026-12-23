package com.brightideas.bright_ideas.dto;

public class LoginResponse {

        private String id;
        private String name;
        private String email;
        private String message;
        private String role = "USER";
        private String token;

        public LoginResponse(String id, String name,
                             String email, String message) {
            this.id = id;
            this.name = name;
            this.email = email;
            this.message = message;
        }

        // Constructeur utilisé pour l'admin (role = ADMIN + token d'accès)
        public LoginResponse(String id, String name, String email,
                             String message, String role, String token) {
            this(id, name, email, message);
            this.role = role;
            this.token = token;
        }

        public String getRole() {
            return role;
        }

        public String getToken() {
            return token;
        }

        public String getId() {
            return id;
        }

        public String getName() {
            return name;
        }

        public String getEmail() {
            return email;
        }

        public String getMessage() {
            return message;
        }
    }


