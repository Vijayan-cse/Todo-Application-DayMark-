using System.ComponentModel.DataAnnotations;

namespace TodoApi.DTOs;

public class TaskRequest
{
    [Required]
    [StringLength(100, MinimumLength = 1)]
    public string Title { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Description { get; set; }

    public DateTime? DueDate { get; set; }
    public DateTime? ReminderAt { get; set; }

    [RegularExpression("^(low|medium|high)$", ErrorMessage = "Priority must be low, medium, or high.")]
    public string Priority { get; set; } = "medium";

    [RegularExpression("^(none|daily|weekdays|weekly)$", ErrorMessage = "RepeatRule must be none, daily, weekdays, or weekly.")]
    public string RepeatRule { get; set; } = "none";

    public bool IsInMyDay { get; set; }
}