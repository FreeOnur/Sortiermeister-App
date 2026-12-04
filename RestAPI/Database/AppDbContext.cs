using Microsoft.EntityFrameworkCore;
using RestAPI.Models;

namespace RestAPI.Database
{
    public class AppDbContext : DbContext
    {
        public DbSet<WinnerRecord> WinnerRecords { get; set; }
        public DbSet<PhotoConsent> PhotoConsents { get; set; }
        public DbSet<Setting> Settings { get; set; }
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Schwierigkeit als lesbaren Text speichern ("Hard" statt 2).
            modelBuilder.Entity<WinnerRecord>()
                .Property(r => r.Difficulty)
                .HasConversion<string>();

            modelBuilder.Entity<Setting>().HasKey(s => s.Key);
        }
    }
}
