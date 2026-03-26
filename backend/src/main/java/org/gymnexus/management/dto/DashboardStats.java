package org.gymnexus.management.dto;

public class DashboardStats {
    private long totalMembers;
    private long activeMembers;
    private double totalRevenue;

    public DashboardStats(long totalMembers, long activeMembers, double totalRevenue) {
        this.totalMembers = totalMembers;
        this.activeMembers = activeMembers;
        this.totalRevenue = totalRevenue;
    }

    // Getters
    public long getTotalMembers() { return totalMembers; }
    public long getActiveMembers() { return activeMembers; }
    public double getTotalRevenue() { return totalRevenue; }
}