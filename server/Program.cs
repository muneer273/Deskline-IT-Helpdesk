using Microsoft.AspNetCore.RateLimiting;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Deskline;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
var pg = builder.Configuration.GetConnectionString("Postgres");
builder.Services.AddDbContext<DeskDb>(o =>
{
    if (string.IsNullOrWhiteSpace(pg)) o.UseSqlite(builder.Configuration.GetConnectionString("Sqlite") ?? "Data Source=deskline.db");
    else o.UseNpgsql(pg);
});
var secret = builder.Configuration["Jwt:Secret"];
if (string.IsNullOrWhiteSpace(secret))
{
    if (!builder.Environment.IsDevelopment()) throw new InvalidOperationException("Set Jwt__Secret (at least 32 bytes).");
    secret = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
}
if (Encoding.UTF8.GetByteCount(secret) < 32) throw new InvalidOperationException("JWT secret is too short.");
var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = "Deskline",
        ValidateAudience = true, ValidAudience = "Deskline.Client",
        ValidateLifetime = true, ValidateIssuerSigningKey = true, IssuerSigningKey = signingKey,
        ClockSkew = TimeSpan.FromSeconds(30)
    };
    // Revokes stale permissions when an administrator changes a role.
    o.Events = new JwtBearerEvents { OnTokenValidated = async context =>
    {
        var id = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(id,out var uid)) { context.Fail("Invalid user."); return; }
        var db=context.HttpContext.RequestServices.GetRequiredService<DeskDb>();
        var user=await db.Users.AsNoTracking().SingleOrDefaultAsync(u=>u.Id==uid);
        if(user is null || user.Role!=context.Principal?.FindFirstValue(ClaimTypes.Role)) context.Fail("Account or role changed. Sign in again.");
    }};
});
builder.Services.AddAuthorization();
builder.Services.AddOpenApi();
builder.Services.AddRateLimiter(o => {
    o.RejectionStatusCode=429;
    o.AddPolicy("auth",context=>System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _=>new System.Threading.RateLimiting.FixedWindowRateLimiterOptions{PermitLimit=20,Window=TimeSpan.FromMinutes(1)}));
});
var app=builder.Build();
app.UseExceptionHandler(error=>error.Run(async ctx=>{ctx.Response.StatusCode=500;await ctx.Response.WriteAsJsonAsync(new{error="An unexpected server error occurred."});}));
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
if(app.Environment.IsDevelopment()) app.MapOpenApi();
using(var scope=app.Services.CreateScope())
{
    var db=scope.ServiceProvider.GetRequiredService<DeskDb>();
    await db.Database.EnsureCreatedAsync();
    if(builder.Configuration.GetValue<bool>("Demo:Seed"))
    {
        if(!app.Environment.IsDevelopment()) throw new InvalidOperationException("Demo seeding is development-only.");
        await Seed.DemoAsync(db);
    }
}
var api=app.MapGroup("/api");
api.MapGet("/health",()=>Results.Ok(new{status="ok"})).AllowAnonymous();
api.MapGet("/auth/demo",()=>Results.Ok(new{enabled=app.Environment.IsDevelopment()&&builder.Configuration.GetValue<bool>("Demo:Seed")})).AllowAnonymous();
api.MapPost("/auth/login",async (LoginRequest input,DeskDb db)=>
{
    var email=input.Email?.Trim().ToLowerInvariant();
    if(string.IsNullOrEmpty(email)||string.IsNullOrEmpty(input.Password)||input.Password.Length>128) return Results.BadRequest(new{error="Enter email and password."});
    var user=await db.Users.SingleOrDefaultAsync(u=>u.Email==email);
    if(user is null || new PasswordHasher<DeskUser>().VerifyHashedPassword(user,user.PasswordHash,input.Password)==PasswordVerificationResult.Failed)
        return Results.Json(new{error="Email or password is incorrect."},statusCode:401);
    return Results.Ok(Session(user));
}).AllowAnonymous().RequireRateLimiting("auth");
api.MapPost("/auth/register",async (RegisterRequest input,DeskDb db)=>
{
    var name=input.Name?.Trim();var email=input.Email?.Trim().ToLowerInvariant();
    if(string.IsNullOrWhiteSpace(name)||name.Length>80||string.IsNullOrEmpty(email)||email.Length>254||!System.Net.Mail.MailAddress.TryCreate(email,out var address)||address.Address!=email)
        return Results.BadRequest(new{error="Enter a valid name and email."});
    if(input.Password is null||input.Password.Length is <12 or >128) return Results.BadRequest(new{error="Password must contain 12–128 characters."});
    if(await db.Users.AnyAsync(u=>u.Email==email)) return Results.Conflict(new{error="Email already registered."});
    var user=new DeskUser{Name=name,Email=email};user.PasswordHash=new PasswordHasher<DeskUser>().HashPassword(user,input.Password);
    db.Users.Add(user);
    try{await db.SaveChangesAsync();}catch(DbUpdateException){return Results.Conflict(new{error="Unable to create account. The email may already be registered."});}
    return Results.Ok(Session(user));
}).AllowAnonymous().RequireRateLimiting("auth");
api.MapGet("/me",async (ClaimsPrincipal user,DeskDb db)=>{var uid=Id(user);return Results.Ok(UserDto.From(await db.Users.SingleAsync(x=>x.Id==uid)));}).RequireAuthorization();
var tickets=api.MapGroup("/tickets").RequireAuthorization();
tickets.MapGet("/",async (ClaimsPrincipal user,DeskDb db,string? search,string? status,string? priority,bool? mine)=>
{
    var q=Accessible(db,user);
    if(mine==true){var uid=Id(user);q=q.Where(t=>t.RequesterId==uid||t.AssigneeId==uid);}
    if(!string.IsNullOrWhiteSpace(status))q=q.Where(t=>t.Status==status);
    if(!string.IsNullOrWhiteSpace(priority))q=q.Where(t=>t.Priority==priority);
    if(!string.IsNullOrWhiteSpace(search)){var needle=search.Trim().ToLowerInvariant();q=q.Where(t=>t.Title.ToLower().Contains(needle)||t.Description.ToLower().Contains(needle));}
    return Results.Ok((await q.OrderByDescending(t=>t.CreatedAt).Take(500).ToListAsync()).Select(TicketDto.From));
});
tickets.MapGet("/{id:int}",async (int id,ClaimsPrincipal user,DeskDb db)=>
{
    var t=await Accessible(db,user).SingleOrDefaultAsync(t=>t.Id==id);
    if(t is null)return Results.NotFound(new{error="Ticket not found."});
    var comments=await db.Comments.Where(c=>c.TicketId==id).OrderBy(c=>c.CreatedAt).Select(c=>new CommentDto(c.Id,c.Author.Name,c.Body,c.System,c.CreatedAt)).ToListAsync();
    return Results.Ok(new{ticket=TicketDto.From(t),comments});
});
tickets.MapPost("/",async (NewTicket input,ClaimsPrincipal user,DeskDb db)=>
{
    var error=TicketRules.Validate(input.Title,input.Description,input.Category,input.Priority);
    if(error is not null)return Results.BadRequest(new{error});
    var t=new Ticket{Title=input.Title!.Trim(),Description=input.Description!.Trim(),Category=input.Category!,Priority=input.Priority!,RequesterId=Id(user)};
    db.Tickets.Add(t);await db.SaveChangesAsync();await db.Entry(t).Reference(x=>x.Requester).LoadAsync();
    return Results.Created($"/api/tickets/{t.Id}",TicketDto.From(t));
});
tickets.MapPatch("/{id:int}",async (int id,UpdateTicket input,ClaimsPrincipal user,DeskDb db)=>
{
    var t=await Accessible(db,user).SingleOrDefaultAsync(t=>t.Id==id);
    if(t is null)return Results.NotFound(new{error="Ticket not found."});
    if(!TicketRules.Statuses.Contains(input.Status)||!TicketRules.Priorities.Contains(input.Priority))
        return Results.BadRequest(new{error="Invalid status or priority."});
    DeskUser? assignee=null;
    if(input.AssigneeId.HasValue)
    {
        assignee=await db.Users.SingleOrDefaultAsync(u=>u.Id==input.AssigneeId&&(u.Role==Roles.Agent||u.Role==Roles.Admin));
        if(assignee is null)return Results.BadRequest(new{error="Assignee must be a support agent."});
    }
    var changes=new List<string>();
    if(t.Status!=input.Status) changes.Add($"Status: {t.Status} → {input.Status}");
    if(t.Priority!=input.Priority) changes.Add($"Priority: {t.Priority} → {input.Priority}");
    if(t.AssigneeId!=input.AssigneeId) changes.Add($"Assignee: {t.Assignee?.Name??"Unassigned"} → {assignee?.Name??"Unassigned"}");
    var now=DateTime.UtcNow;TicketRules.SetStatus(t,input.Status!,now);t.Priority=input.Priority!;t.Assignee=assignee;t.AssigneeId=input.AssigneeId;
    if(changes.Count>0){t.UpdatedAt=now;db.Comments.Add(new TicketComment{TicketId=id,AuthorId=Id(user),Body=string.Join("; ",changes),System=true});}
    await db.SaveChangesAsync();return Results.Ok(TicketDto.From(t));
}).RequireAuthorization(p=>p.RequireRole(Roles.Admin,Roles.Agent));
tickets.MapPost("/{id:int}/comments",async (int id,NewComment input,ClaimsPrincipal user,DeskDb db)=>
{
    var t=await Accessible(db,user).SingleOrDefaultAsync(t=>t.Id==id);
    if(t is null)return Results.NotFound(new{error="Ticket not found."});
    if(string.IsNullOrWhiteSpace(input.Body)||input.Body.Trim().Length>2000)return Results.BadRequest(new{error="Message must contain 1–2000 characters."});
    var c=new TicketComment{TicketId=id,AuthorId=Id(user),Body=input.Body.Trim()};
    db.Comments.Add(c);t.UpdatedAt=DateTime.UtcNow;await db.SaveChangesAsync();await db.Entry(c).Reference(x=>x.Author).LoadAsync();
    return Results.Ok(new CommentDto(c.Id,c.Author.Name,c.Body,c.System,c.CreatedAt));
});
api.MapGet("/agents",async (DeskDb db)=>
    Results.Ok(await db.Users.Where(x=>x.Role==Roles.Admin||x.Role==Roles.Agent).OrderBy(x=>x.Name).Select(x=>new{x.Id,x.Name,x.Role}).ToListAsync()))
    .RequireAuthorization(p=>p.RequireRole(Roles.Admin,Roles.Agent));
api.MapGet("/users",async (DeskDb db)=>Results.Ok((await db.Users.OrderBy(x=>x.Name).ToListAsync()).Select(UserDto.From))).RequireAuthorization(p=>p.RequireRole(Roles.Admin));
api.MapPatch("/users/{id:guid}/role",async (Guid id,RoleUpdate input,ClaimsPrincipal actor,DeskDb db)=>
{
    if(!Roles.All.Contains(input.Role))return Results.BadRequest(new{error="Invalid role."});
    if(id==Id(actor))return Results.BadRequest(new{error="You cannot change your own role."});
    var target=await db.Users.FindAsync(id);
    if(target is null)return Results.NotFound(new{error="User not found."});
    if(input.Role==Roles.Requester && await db.Tickets.AnyAsync(t=>t.AssigneeId==id))return Results.BadRequest(new{error="Reassign this agent's tickets before changing the role to Requester."});
    target.Role=input.Role!;await db.SaveChangesAsync();return Results.Ok(UserDto.From(target));
}).RequireAuthorization(p=>p.RequireRole(Roles.Admin));
app.MapFallbackToFile("index.html");
app.Run();

object Session(DeskUser u)
{
    var jwt=new JwtSecurityToken("Deskline","Deskline.Client",
        [new Claim(ClaimTypes.NameIdentifier,u.Id.ToString()),new Claim(ClaimTypes.Name,u.Name),new Claim(ClaimTypes.Role,u.Role)],
        expires:DateTime.UtcNow.AddHours(4),signingCredentials:new SigningCredentials(signingKey,SecurityAlgorithms.HmacSha256));
    return new{token=new JwtSecurityTokenHandler().WriteToken(jwt),user=UserDto.From(u)};
}
static Guid Id(ClaimsPrincipal u)=>Guid.Parse(u.FindFirstValue(ClaimTypes.NameIdentifier)!);
static IQueryable<Ticket> Accessible(DeskDb db,ClaimsPrincipal user)
{
    var q=db.Tickets.Include(t=>t.Requester).Include(t=>t.Assignee).AsQueryable();
    if(!user.IsInRole(Roles.Admin)&&!user.IsInRole(Roles.Agent)){var uid=Id(user);q=q.Where(t=>t.RequesterId==uid);}
    return q;
}
public partial class Program {}
