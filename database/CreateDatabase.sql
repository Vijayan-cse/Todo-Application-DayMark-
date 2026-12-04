IF DB_ID('SimpleTodoDb') IS NULL
    CREATE DATABASE SimpleTodoDb;
GO

USE SimpleTodoDb;
GO

-- The API creates the Tasks table and safely adds feature columns on startup.
-- New task fields: ReminderAt, Priority, IsInMyDay, MyDayDate. llll
