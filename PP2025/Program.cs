using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PP2025;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

var builder = WebApplication.CreateBuilder();

var connection = builder.Configuration.GetConnectionString("DefaultConnection");

builder.Services.AddDbContext<ApplicationContext>(options => options.UseSqlServer(connection));

builder.Services.AddAuthorization();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = AuthOptions.ISSUER,
            ValidateAudience = true,
            ValidAudience = AuthOptions.AUDIENCE,
            ValidateLifetime = true,
            IssuerSigningKey = AuthOptions.GetSymmetricSecurityKey(),
            ValidateIssuerSigningKey = true,
        };
    });

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapPost("/api/login", async (User loginData, ApplicationContext db) =>
{
    User? user = await db.Users.FirstOrDefaultAsync(p => p.Login == loginData.Login && p.Password == loginData.Password);
    if (user is null) return Results.Unauthorized();

    var claims = new List<Claim> { new Claim(ClaimTypes.Name, user.Name) };
    var jwt = new JwtSecurityToken(
        issuer: AuthOptions.ISSUER,
        audience: AuthOptions.AUDIENCE,
        claims: claims,
        expires: DateTime.UtcNow.Add(TimeSpan.FromMinutes(2)),
        signingCredentials: new SigningCredentials(AuthOptions.GetSymmetricSecurityKey(), SecurityAlgorithms.HmacSha256));
    var encodedJwt = new JwtSecurityTokenHandler().WriteToken(jwt);

    var response = new
    {
        access_token = encodedJwt,
        username = user.Name
    };

    return Results.Json(response);
});

app.MapPost("/api/register", async (User userData, ApplicationContext db) =>
{
    var existingUser = await db.Users.FirstOrDefaultAsync(u => u.Login == userData.Login);
    if (existingUser != null) return Results.BadRequest("Логин уже занят");

    await db.Users.AddAsync(userData);
    await db.SaveChangesAsync();

    return Results.Ok();
});

app.MapGet("/api/departments", async (ApplicationContext db) =>
{
    return await db.Departments.ToListAsync();
});

app.MapGet("/api/departments/{id}", async (int id, ApplicationContext db) =>
{
    Department? department = await db.Departments.FirstOrDefaultAsync(u => u.Id == id);
    if (department == null) return Results.NotFound(new { message = "Отдел не найден" });

    return Results.Json(department);
});

app.MapDelete("/api/departments/{id}", async (int id, ApplicationContext db) =>
{
    Department? department = await db.Departments.FirstOrDefaultAsync(u => u.Id == id);
    if (department == null) return Results.NotFound(new { message = "Отдел не найден" });

    db.Departments.Remove(department);
    await db.SaveChangesAsync();
    return Results.Json(department);
});

app.MapPost("/api/departments", async (Department department, ApplicationContext db) =>
{
    await db.Departments.AddAsync(department);
    await db.SaveChangesAsync();
    return department;
});

app.MapPut("/api/departments/{id}", async (int id, Department departmentData, ApplicationContext db) =>
{
    var department = await db.Departments.FirstOrDefaultAsync(u => u.Id == id);
    if (department == null) return Results.NotFound(new { message = "Отдел не найден" });

    department.DepartmentName = departmentData.DepartmentName;
    await db.SaveChangesAsync();
    return Results.Json(department);
});

app.MapGet("/api/requests", async (ApplicationContext db) =>
{
    var result = await db.Requests.Select(r => new
    {
        r.Id,
        r.Description,
        Department = db.Departments.Where(d => d.Id == r.IdDepartment).Select(d => d.DepartmentName).FirstOrDefault()
    }).ToListAsync();

    return result;
});

app.MapGet("/api/requests/{id}", async (int id, ApplicationContext db) =>
{
    Request? request = await db.Requests.FirstOrDefaultAsync(u => u.Id == id);
    if (request == null) return Results.NotFound(new { message = "Запрос не найден" });

    return Results.Json(request);
});

app.MapDelete("/api/requests/{id}", async (int id, ApplicationContext db) =>
{
    Request? request = await db.Requests.FirstOrDefaultAsync(u => u.Id == id);
    if (request == null) return Results.NotFound(new { message = "Запрос не найден" });

    db.Requests.Remove(request);
    await db.SaveChangesAsync();
    return Results.Json(request);
});

app.MapPost("/api/requests", async (Request request, ApplicationContext db) =>
{
    await db.Requests.AddAsync(request);
    await db.SaveChangesAsync();
    return request;
});

app.MapPut("/api/requests/{id}", async (int id, Request requestData, ApplicationContext db) =>
{
    var request = await db.Requests.FirstOrDefaultAsync(u => u.Id == id);
    if (request == null) return Results.NotFound(new { message = "Запрос не найден" });

    request.Description = requestData.Description;
    request.IdDepartment = requestData.IdDepartment;
    await db.SaveChangesAsync();
    return Results.Json(request);
});

app.Run();

public class AuthOptions
{
    public const string ISSUER = "MyAuthServer";
    public const string AUDIENCE = "MyAuthClient";
    const string KEY = "mysupersecret_secretsecretsecretkey!123";
    public static SymmetricSecurityKey GetSymmetricSecurityKey() =>
        new SymmetricSecurityKey(Encoding.UTF8.GetBytes(KEY));
}