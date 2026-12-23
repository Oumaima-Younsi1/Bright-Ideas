package com.brightideas.bright_ideas.config;

import com.brightideas.bright_ideas.service.AdminAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/** Protège toutes les routes /api/admin/** : un token admin valide est obligatoire. */
@Component
public class AdminAuthInterceptor implements HandlerInterceptor {

    public static final String HEADER = "X-Admin-Token";

    private final AdminAuthService adminAuth;

    public AdminAuthInterceptor(AdminAuthService adminAuth) {
        this.adminAuth = adminAuth;
    }

    @Override
    public boolean preHandle(HttpServletRequest request,
                             HttpServletResponse response,
                             Object handler) throws Exception {

        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        if (adminAuth.isValid(request.getHeader(HEADER))) {
            return true;
        }

        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("text/plain;charset=UTF-8");
        response.getWriter().write("Accès réservé à l'administrateur.");
        return false;
    }
}
