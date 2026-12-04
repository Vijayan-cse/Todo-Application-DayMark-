namespace TodoApi.Models;

public class TodoTask
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime? DueDate { get; set; }
    public bool IsCompleted { get; set; }
    public bool IsStarred { get; set; }
    public DateTime? StarredAt { get; set; }
    public DateTime? ReminderAt { get; set; }
    public string Priority { get; set; } = "medium";
    public string RepeatRule { get; set; } = "none";
    public bool IsInMyDay { get; set; }
    public DateTime? MyDayDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}