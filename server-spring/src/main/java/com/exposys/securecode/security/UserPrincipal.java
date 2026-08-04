package com.exposys.securecode.security;

import java.security.Principal;

public class UserPrincipal implements Principal {
    private final String id;
    private final String email;
    private final String role;
    private final String tenantId;

    public UserPrincipal(String id, String email, String role, String tenantId) {
        this.id = id;
        this.email = email;
        this.role = role;
        this.tenantId = tenantId;
    }

    public String getId() { return id; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public String getTenantId() { return tenantId; }

    @Override
    public String getName() {
        return email != null ? email : id;
    }
}
