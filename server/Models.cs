using Microsoft.EntityFrameworkCore;

namespace Deskline;

public sealed class DeskUser
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = Roles.Requester;
}
public static class Roles
{
    public const string Admin = "Admin", Agent = "Agent", Requester = "Requester";
    public static bool Staff(string role) => role is Admin or Agent;
    public static readonly string[] All = [Admin, Agent, Requester];
}
public sealed class Ticket
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string Category { get; set; } = "Other";
    public string Priority { get; set; } = "Medium";
    public string Status { get; set; } = "Open";
    public Guid RequesterId { get; set; }
    public DeskUser Requester { get; set; } = null!;
    public Guid? AssigneeId { get; set; }
    public DeskUser? Assignee { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ResolvedAt { get; set; }
    public List<TicketComment> Comments { get; set; } = [];
}
public sealed class TicketComment
{
    public int Id { get; set; }
    public int TicketId { get; set; }
    public Ticket Ticket { get; set; } = null!;
    public Guid AuthorId { get; set; }
    public DeskUser Author { get; set; } = null!;
    public string Body { get; set; } = "";
    public bool System { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
public sealed class DeskDb(DbContextOptions<DeskDb> options) : DbContext(options)
{
    public DbSet<DeskUser> Users => Set<DeskUser>();
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<TicketComment> Comments => Set<TicketComment>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<DeskUser>().HasIndex(u => u.Email).IsUnique();
        b.Entity<Ticket>().HasIndex(t => new { t.Status, t.Priority });
        b.Entity<Ticket>().HasIndex(t => t.RequesterId);
        b.Entity<Ticket>().HasOne(t => t.Requester).WithMany().HasForeignKey(t => t.RequesterId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<Ticket>().HasOne(t => t.Assignee).WithMany().HasForeignKey(t => t.AssigneeId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<TicketComment>().HasOne(c => c.Author).WithMany().HasForeignKey(c => c.AuthorId).OnDelete(DeleteBehavior.Restrict);
    }
}
public static class TicketRules
{
    public static readonly string[] Categories = ["Hardware", "Software", "Network", "Access", "Other"];
    public static readonly string[] Priorities = ["Low", "Medium", "High", "Urgent"];
    public static readonly string[] Statuses = ["Open", "In progress", "Waiting", "Resolved"];
    public static string? Validate(string? title, string? description, string? category, string? priority)
    {
        if (string.IsNullOrWhiteSpace(title) || title.Trim().Length is < 5 or > 120) return "Title must contain 5–120 characters.";
        if (string.IsNullOrWhiteSpace(description) || description.Trim().Length is < 10 or > 3000) return "Description must contain 10–3000 characters.";
        if (!Categories.Contains(category)) return "Invalid category.";
        if (!Priorities.Contains(priority)) return "Invalid priority.";
        return null;
    }
    public static bool CanRead(string role, Guid userId, Guid requesterId) => Roles.Staff(role) || userId == requesterId;
    public static void SetStatus(Ticket ticket, string status, DateTime now)
    {
        if (!Statuses.Contains(status)) throw new ArgumentException("Invalid status.");
        if (ticket.Status == status) return;
        ticket.Status = status;
        ticket.UpdatedAt = now;
        ticket.ResolvedAt = status == "Resolved" ? now : null;
    }
}
