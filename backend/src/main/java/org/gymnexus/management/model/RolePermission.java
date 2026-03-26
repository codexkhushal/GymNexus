package org.gymnexus.management.model;

import jakarta.persistence.*;

@Entity
@Table(name = "role_permissions")
public class RolePermission {

    @Id
    private String roleName; // e.g., "MANAGER", "TRAINER"

    @Column(columnDefinition = "TEXT") // TEXT works perfectly with PostgreSQL!
    private String permissionsJson; // e.g., '["View Revenue", "Add Members"]'

    public RolePermission() {}

    public String getRoleName() { return roleName; }
    public void setRoleName(String roleName) { this.roleName = roleName; }

    public String getPermissionsJson() { return permissionsJson; }
    public void setPermissionsJson(String permissionsJson) { this.permissionsJson = permissionsJson; }
}