using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TodoApi.Data;
using TodoApi.DTOs;
using TodoApi.Models;

namespace TodoApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TasksController(TodoDbContext db) : ControllerBase
{
    private static DateTime GetTodayIstDate() => DateTime.UtcNow.AddHours(5.5).Date;

    private static string NormalizeRepeatRule(string? value)
    {
        var normalized = (value ?? "none").Trim().ToLowerInvariant();
        return normalized is "none" or "daily" or "weekdays" or "weekly" ? normalized : "none";
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TodoTask>>> GetAll([FromQuery] string sortBy = "my-order")
    {
        IQueryable<TodoTask> query = db.Tasks;

        query = sortBy.ToLowerInvariant() switch
        {
            "date" => query.OrderByDescending(task => task.CreatedAt),
            "duedate" => query
                .OrderBy(task => task.DueDate == null)
                .ThenBy(task => task.DueDate)
                .ThenBy(task => task.IsCompleted),
            "starredrecently" => query
                .OrderByDescending(task => task.IsStarred)
                .ThenByDescending(task => task.StarredAt)
                .ThenByDescending(task => task.CreatedAt),
            "title" => query.OrderBy(task => task.Title),
            _ => query
                .OrderBy(task => task.IsCompleted)
                .ThenBy(task => task.DueDate == null)
                .ThenBy(task => task.DueDate)
                .ThenByDescending(task => task.CreatedAt)
        };

        return Ok(await query.ToListAsync());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TodoTask>> GetById(int id)
    {
        var task = await db.Tasks.FindAsync(id);
        return task is null ? NotFound() : Ok(task);
    }

    [HttpPost]
    public async Task<ActionResult<TodoTask>> Create(TaskRequest request)
    {
        var task = new TodoTask
        {
            Title = request.Title.Trim(),
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            DueDate = request.DueDate,
            ReminderAt = request.ReminderAt,
            Priority = string.IsNullOrWhiteSpace(request.Priority) ? "medium" : request.Priority.Trim().ToLowerInvariant(),
            RepeatRule = NormalizeRepeatRule(request.RepeatRule),
            IsInMyDay = request.IsInMyDay,
            MyDayDate = request.IsInMyDay ? GetTodayIstDate() : null,
            CreatedAt = DateTime.UtcNow
        };

        db.Tasks.Add(task);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = task.Id }, task);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, TaskRequest request)
    {
        var task = await db.Tasks.FindAsync(id);
        if (task is null) return NotFound();

        task.Title = request.Title.Trim();
        task.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        task.DueDate = request.DueDate;
        task.ReminderAt = request.ReminderAt;
        task.Priority = string.IsNullOrWhiteSpace(request.Priority) ? "medium" : request.Priority.Trim().ToLowerInvariant();
        task.RepeatRule = NormalizeRepeatRule(request.RepeatRule);
        task.MyDayDate = request.IsInMyDay
            ? (task.MyDayDate ?? GetTodayIstDate())
            : null;
        task.IsInMyDay = request.IsInMyDay;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPatch("{id:int}/complete")]
    public async Task<IActionResult> ToggleComplete(int id)
    {
        var task = await db.Tasks.FindAsync(id);
        if (task is null) return NotFound();

        task.IsCompleted = !task.IsCompleted;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPatch("{id:int}/star")]
    public async Task<IActionResult> ToggleStar(int id)
    {
        var task = await db.Tasks.FindAsync(id);
        if (task is null) return NotFound();

        task.IsStarred = !task.IsStarred;
        task.StarredAt = task.IsStarred ? DateTime.UtcNow : null;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPatch("{id:int}/my-day")]
    public async Task<IActionResult> ToggleMyDay(int id)
    {
        var task = await db.Tasks.FindAsync(id);
        if (task is null) return NotFound();

        task.IsInMyDay = !task.IsInMyDay;
        task.MyDayDate = task.IsInMyDay ? GetTodayIstDate() : null;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var task = await db.Tasks.FindAsync(id);
        if (task is null) return NotFound();

        db.Tasks.Remove(task);
        await db.SaveChangesAsync();
        return NoContent();
    }
}