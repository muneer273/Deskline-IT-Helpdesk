using Deskline;
using Xunit;
public class TicketRulesTests
{
    [Fact] public void ValidTicketPasses() => Assert.Null(TicketRules.Validate("Computer issue","My computer cannot connect.","Hardware","High"));
    [Theory][InlineData("Bad","Detailed description","Hardware","High")][InlineData("Good title","Too short","Hardware","High")][InlineData("Good title","Detailed description","Bogus","High")][InlineData("Good title","Detailed description","Hardware","Bogus")]
    public void InvalidInputFails(string title,string desc,string category,string priority)=>Assert.NotNull(TicketRules.Validate(title,desc,category,priority));
    [Fact] public void RequestersCannotReadOtherTickets()=>Assert.False(TicketRules.CanRead(Roles.Requester,Guid.NewGuid(),Guid.NewGuid()));
    [Fact] public void AgentsCanReadTickets()=>Assert.True(TicketRules.CanRead(Roles.Agent,Guid.NewGuid(),Guid.NewGuid()));
    [Fact] public void RequesterCanReadOwnTicket(){var id=Guid.NewGuid();Assert.True(TicketRules.CanRead(Roles.Requester,id,id));}
    [Fact] public void ResolutionSetsTimestampAndReopeningClearsIt()
    {
        var ticket=new Ticket();var now=DateTime.UtcNow;
        TicketRules.SetStatus(ticket,"Resolved",now);Assert.Equal(now,ticket.ResolvedAt);
        TicketRules.SetStatus(ticket,"Open",now.AddMinutes(3));Assert.Null(ticket.ResolvedAt);
    }
}
