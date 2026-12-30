namespace Deskline;

public record LoginRequest(string? Email, string? Password);
public record RegisterRequest(string? Name, string? Email, string? Password);
public record NewTicket(string? Title, string? Description, string? Category, string? Priority);
public record UpdateTicket(string? Status, string? Priority, Guid? AssigneeId);
public record NewComment(string? Body);
public record RoleUpdate(string? Role);
public record UserDto(Guid Id, string Name, string Email, string Role)
{
    public static UserDto From(DeskUser user) => new(user.Id,user.Name,user.Email,user.Role);
}
public record TicketDto(int Id, string Title, string Description, string Category, string Priority, string Status,
    Guid RequesterId, string Requester, Guid? AssigneeId, string? Assignee, DateTime CreatedAt, DateTime UpdatedAt, DateTime? ResolvedAt)
{
    public static TicketDto From(Ticket t) => new(t.Id, t.Title,t.Description,t.Category,t.Priority,t.Status,t.RequesterId,t.Requester.Name,t.AssigneeId,t.Assignee?.Name,t.CreatedAt,t.UpdatedAt,t.ResolvedAt);
}
public record CommentDto(int Id, string Author, string Body, bool System, DateTime CreatedAt);
