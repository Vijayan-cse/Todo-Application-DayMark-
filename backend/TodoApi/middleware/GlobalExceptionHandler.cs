using System.Net;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace TodoApi.Middleware;

public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        logger.LogError(
            exception,
            "Unhandled exception on {Method} {Path}",
            httpContext.Request.Method,
            httpContext.Request.Path);

        var (statusCode, title, detail) = exception switch
        {
            KeyNotFoundException => (
                HttpStatusCode.NotFound,
                "Resource not found",
                exception.Message),
            ArgumentException or FormatException => (
                HttpStatusCode.BadRequest,
                "Invalid request",
                exception.Message),
            DbUpdateException => (
                HttpStatusCode.Conflict,
                "Database error",
                "Could not save changes to the database."),
            _ => (
                HttpStatusCode.InternalServerError,
                "Server error",
                "An unexpected error occurred while processing your request.")
        };

        var problem = new ProblemDetails
        {
            Status = (int)statusCode,
            Title = title,
            Detail = detail,
            Instance = httpContext.Request.Path
        };

        httpContext.Response.StatusCode = (int)statusCode;
        await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);

        return true;
    }
}