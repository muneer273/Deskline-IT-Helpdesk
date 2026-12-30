using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
namespace Deskline;
public static class Seed
{
    public static async Task DemoAsync(DeskDb db)
    {
        if (await db.Users.AnyAsync()) return;
        var users = new[] {
            new DeskUser{Name="Alex Morgan",Email="admin@deskline.test",Role=Roles.Admin},
            new DeskUser{Name="Jamie Reed",Email="agent@deskline.test",Role=Roles.Agent},
            new DeskUser{Name="Sofia Chen",Email="user@deskline.test",Role=Roles.Requester},
            new DeskUser{Name="Noah Patel",Email="noah@deskline.test",Role=Roles.Requester}
        };
        var hasher = new PasswordHasher<DeskUser>();
        foreach (var u in users) u.PasswordHash = hasher.HashPassword(u,"DesklineDemo123!");
        db.Users.AddRange(users);
        var data = new (string title,string description,string category,string priority,string status,int requester,int? assigned,int hours)[] {
            ("Laptop cannot connect to office Wi-Fi","The laptop shows Connected without internet. Other devices work on the same network.","Network","High","Open",2,null,1),
            ("Access request for shared drive","Please grant read access to the Finance shared drive for the monthly report.","Access","Medium","In progress",3,1,3),
            ("Outlook keeps asking for password","Repeated login prompt appears after the recent update. Restart did not help.","Software","High","In progress",2,1,5),
            ("Second monitor not detected","External display has no signal through the docking station.","Hardware","Medium","Waiting",3,0,12),
            ("VPN connection drops frequently","Remote connection drops after around ten minutes of use.","Network","Urgent","Open",2,null,15),
            ("Install development tools","Request to install an approved IDE and Git on workstation.","Software","Low","Resolved",3,1,24),
            ("Password reset for internal portal","Account locked after several sign-in attempts.","Access","High","Resolved",2,0,29),
            ("Printer on floor 2 is offline","Print jobs remain in queue and printer shows offline.","Hardware","Low","Open",3,null,32),
            ("New starter account setup","Create standard access for a new colleague joining the support team.","Access","Medium","Resolved",2,1,42)
        };
        foreach(var d in data)
        {
            var start=DateTime.UtcNow.AddHours(-d.hours);
            var t=new Ticket{Title=d.title,Description=d.description,Category=d.category,Priority=d.priority,Status=d.status,Requester=users[d.requester],Assignee=d.assigned.HasValue?users[d.assigned.Value]:null,CreatedAt=start,UpdatedAt=start.AddMinutes(10),ResolvedAt=d.status=="Resolved"?start.AddMinutes(30):null};
            db.Tickets.Add(t);
            if(d.assigned.HasValue) t.Comments.Add(new TicketComment{Author=users[d.assigned.Value],Body=d.status=="Resolved"?"Issue resolved and confirmed.":"Thanks for reporting this. I am investigating.",CreatedAt=start.AddMinutes(10)});
        }
        await db.SaveChangesAsync();
    }
}
