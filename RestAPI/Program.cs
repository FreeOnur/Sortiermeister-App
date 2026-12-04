using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using RestAPI.Database;
using RestAPI.Services;

var builder = WebApplication.CreateBuilder(args);

// Enums im JSON als Text: "difficulty": "Hard" statt "difficulty": 2
builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("ConnectionSqlite")));

builder.Services.AddScoped<IWinnerRecordService, WinnerRecordService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    dbContext.Database.Migrate();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Kein CORS: Browser sprechen nie direkt mit der API, nur der Website-Server (im Docker-Netz).
app.UseAuthorization();
app.MapControllers();
app.UseStaticFiles();

app.Run();