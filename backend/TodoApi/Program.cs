using Microsoft.EntityFrameworkCore;
using TodoApi.Data;
using TodoApi.Middleware;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

builder.Services.AddDbContext<TodoDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var app = builder.Build();

app.UseExceptionHandler();

// Create the database tables if they do not exist.
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<TodoDbContext>();
    db.Database.EnsureCreated();

    // EnsureCreated does not alter existing tables, so add new feature columns safely.
    db.Database.ExecuteSqlRaw("""
        IF OBJECT_ID('dbo.Tasks', 'U') IS NULL
        BEGIN
            CREATE TABLE dbo.Tasks (
                Id int IDENTITY(1,1) NOT NULL CONSTRAINT PK_Tasks PRIMARY KEY,
                Title nvarchar(100) NOT NULL,
                Description nvarchar(500) NULL,
                IsCompleted bit NOT NULL CONSTRAINT DF_Tasks_IsCompleted DEFAULT (0),
                DueDate datetime2 NULL,
                IsStarred bit NOT NULL CONSTRAINT DF_Tasks_IsStarred DEFAULT (0),
                StarredAt datetime2 NULL,
                ReminderAt datetime2 NULL,
                Priority nvarchar(10) NOT NULL CONSTRAINT DF_Tasks_Priority DEFAULT ('medium'),
                RepeatRule nvarchar(20) NOT NULL CONSTRAINT DF_Tasks_RepeatRule DEFAULT ('none'),
                IsInMyDay bit NOT NULL CONSTRAINT DF_Tasks_IsInMyDay DEFAULT (0),
                MyDayDate date NULL,
                CreatedAt datetime2 NOT NULL CONSTRAINT DF_Tasks_CreatedAt DEFAULT (SYSUTCDATETIME())
            );
        END
        ELSE
        BEGIN
            IF COL_LENGTH('dbo.Tasks', 'IsStarred') IS NULL
                ALTER TABLE dbo.Tasks ADD IsStarred bit NOT NULL CONSTRAINT DF_Tasks_IsStarred DEFAULT (0);

            IF COL_LENGTH('dbo.Tasks', 'StarredAt') IS NULL
                ALTER TABLE dbo.Tasks ADD StarredAt datetime2 NULL;

            IF COL_LENGTH('dbo.Tasks', 'ReminderAt') IS NULL
                ALTER TABLE dbo.Tasks ADD ReminderAt datetime2 NULL;

            IF COL_LENGTH('dbo.Tasks', 'Priority') IS NULL
                ALTER TABLE dbo.Tasks ADD Priority nvarchar(10) NOT NULL CONSTRAINT DF_Tasks_Priority DEFAULT ('medium');

            IF COL_LENGTH('dbo.Tasks', 'RepeatRule') IS NULL
                ALTER TABLE dbo.Tasks ADD RepeatRule nvarchar(20) NOT NULL CONSTRAINT DF_Tasks_RepeatRule DEFAULT ('none');

            IF COL_LENGTH('dbo.Tasks', 'IsInMyDay') IS NULL
                ALTER TABLE dbo.Tasks ADD IsInMyDay bit NOT NULL CONSTRAINT DF_Tasks_IsInMyDay DEFAULT (0);

            IF COL_LENGTH('dbo.Tasks', 'MyDayDate') IS NULL
                ALTER TABLE dbo.Tasks ADD MyDayDate date NULL;

            IF COL_LENGTH('dbo.Tasks', 'CreatedAt') IS NULL
                ALTER TABLE dbo.Tasks ADD CreatedAt datetime2 NOT NULL CONSTRAINT DF_Tasks_CreatedAt DEFAULT (SYSUTCDATETIME());
        END
        """);
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("Frontend");
app.UseAuthorization();
app.MapControllers();

app.MapGet("/", () => Results.Ok(new { message = "Simple Todo API is running." }));

app.Run();