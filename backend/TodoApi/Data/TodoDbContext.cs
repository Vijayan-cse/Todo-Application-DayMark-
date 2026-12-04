using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using TodoApi.Models;

namespace TodoApi.Data;

public class TodoDbContext(DbContextOptions<TodoDbContext> options) : DbContext(options)
{
    public DbSet<TodoTask> Tasks => Set<TodoTask>(); //represents task table as collection for using LINQ(streams)

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<TodoTask>(entity =>
        {
            entity.ToTable("Tasks"); //explicitly maps 'TodoTask' table to 'Tasks' table
            entity.HasKey(task => task.Id); //Primary key
            entity.Property(task => task.Title).HasMaxLength(100).IsRequired();
            entity.Property(task => task.Description).HasMaxLength(500);
            entity.Property(task => task.IsStarred).HasDefaultValue(false); //default
            entity.Property(task => task.Priority).HasMaxLength(10).HasDefaultValue("medium");
            entity.Property(task => task.IsInMyDay).HasDefaultValue(false); //default

            // SQL Server datetime2 does not retain DateTime.Kind. Restore UTC kind
            // when reading so the API serializes DueDate with a trailing Z.
            entity.Property(task => task.DueDate).HasConversion(
                new ValueConverter<DateTime?, DateTime?>(
                    value => value,
                    value => value.HasValue
                        ? DateTime.SpecifyKind(value.Value, DateTimeKind.Utc)
                        : value));
            entity.Property(task => task.ReminderAt).HasConversion(
                new ValueConverter<DateTime?, DateTime?>(
                    value => value,
                    value => value.HasValue
                        ? DateTime.SpecifyKind(value.Value, DateTimeKind.Utc)
                        : value));
        });
    }
}
