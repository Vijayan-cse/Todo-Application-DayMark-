# Simple Todo App

A beginner-friendly full-stack Todo application built with:

- **Frontend:** React (JSX) + Vite
- **Backend:** ASP.NET Core Web API (.NET 9)
- **Database:** SQL Server (manage it with SSMS)
- **Data access:** Entity Framework Core

## Features

- Add, edit and delete tasks
- Mark tasks as completed / pending
- Set an optional due date and time
- Search tasks and filter by All / Pending / Completed / Starred
- Star and unstar important tasks (saved in SQL Server)
- Sort tasks by My order, Date (newest first), Due date, Starred recently, or Title (A–Z)
- Dashboard cards for total, pending, completed and overdue tasks
- Due-soon and overdue reminders inside the app
- Optional browser notifications while the app is open
- Responsive layout

## Requirements

Install these before running:

1. .NET 9 SDK
2. Node.js LTS (includes npm)
3. SQL Server (Express is fine) and SQL Server Management Studio (SSMS)
4. VS Code (recommended extensions: C# Dev Kit, ES7+ React snippets)

## 1. Create the database

Open SSMS and connect to your SQL Server instance.

Run the script in `database/CreateDatabase.sql`.

It creates the database `SimpleTodoDb`. The API creates the `Tasks` table automatically on startup using EF Core. On startup, it also safely adds the `IsStarred` and `StarredAt` columns if you already have an older version of the table.

## 2. Configure the backend connection

Open:

`backend/TodoApi/appsettings.json`

Update the `DefaultConnection` connection string to match your SQL Server instance and SQL Server login.

Example for SQL Server Authentication:

```json
"DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=SimpleTodoDb;User Id=YOUR_SQL_LOGIN;Password=YOUR_PASSWORD;TrustServerCertificate=True;MultipleActiveResultSets=true"
```

If your SQL Server uses Windows Authentication instead, use:

```json
"DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=SimpleTodoDb;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=true"
```

Do not commit real database passwords to Git.

## 3. Run the backend

Open a terminal in VS Code:

```powershell
cd backend/TodoApi
dotnet restore
dotnet run
```

The API runs at `http://localhost:5000` and `https://localhost:5001` (the exact URLs are printed in the terminal). Swagger is enabled in Development.

If the HTTPS development certificate causes trouble, use the HTTP URL for the frontend API base URL.

## 4. Run the frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`.

## 5. Reminder behavior

- Tasks due within the next 24 hours appear in the **Due soon** reminder area.
- Overdue pending tasks appear in the **Overdue** reminder area.
- Click **Enable browser alerts** and allow notifications in your browser to receive browser notifications while the Todo page is open.
- This is a simple client-side reminder. The browser must remain open; it does not send notifications when the app is closed.

## Starred tasks and sorting

- Click the star icon on a task to mark it important. Click it again to remove the star.
- Starred status and the timestamp of the latest starring action are stored in SQL Server.
- **My order** is the default: pending tasks first, tasks with due dates before tasks without due dates, earliest due date first, then newest-created first.
- **Date** sorts by creation date, newest first.
- **Due date** sorts earliest first; tasks without a due date appear last.
- **Starred recently** puts starred tasks first, most recently starred first. Unstarred tasks follow.
- **Title** sorts alphabetically from A to Z.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/tasks?sortBy=my-order` | Get tasks using the selected sort order (`my-order`, `date`, `dueDate`, `starredRecently`, `title`) |
| GET | `/api/tasks/{id}` | Get one task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/{id}` | Update a task |
| PATCH | `/api/tasks/{id}/complete` | Toggle completion |
| PATCH | `/api/tasks/{id}/star` | Star or unstar a task |
| DELETE | `/api/tasks/{id}` | Delete a task |

## Project structure

```text
SimpleTodoApp/
├── backend/
│   └── TodoApi/
│       ├── Controllers/TasksController.cs
│       ├── Data/TodoDbContext.cs
│       ├── DTOs/TaskRequest.cs
│       ├── Models/TodoTask.cs
│       ├── Program.cs
│       └── appsettings.json
├── database/
│   └── CreateDatabase.sql
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   ├── api.js
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    └── package.json
```


## Latest Daymark UI and task features

This version includes:
- Global task search in the top header.
- Sidebar navigation for My Day, All tasks, Pending, Completed and Starred. The duplicate filter strip in the task list has been removed.
- Optional reminder date and time per task. The time picker supports 30-minute increments.
- Browser notifications use the task's selected `ReminderAt` time; there is no automatic one-hour-before reminder.
- Priority levels: Low, Medium and High.
- Add/remove a task from My Day.
- Task rows show priority, reminder and My Day labels.
- Existing task data is preserved. On backend startup, missing SQL Server columns are added safely.

Reminder behavior: notifications are browser notifications and are checked while the Daymark page is open. The user must grant browser notification permission. This is not a server push notification and will not run when the browser/application is fully closed.

New SQL Server columns are added automatically by `Program.cs`: `ReminderAt`, `Priority`, `IsInMyDay`, and `MyDayDate`.
