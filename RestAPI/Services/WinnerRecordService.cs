using RestAPI.Database;
using RestAPI.DTO;
using RestAPI.Models;

namespace RestAPI.Services
{
    public class WinnerRecordService : IWinnerRecordService
    {
        private readonly AppDbContext _Context;
        public WinnerRecordService(AppDbContext context) =>
            _Context = context;
        public WinnerRecord CreateRecord(CreateWinnerRecordDto request) =>
            _Context.WinnerRecords.Add(
                new WinnerRecord(request.Name, request.Time, request.AchievedAt, request.Difficulty)
            ).Entity is WinnerRecord record
                ? (_Context.SaveChanges(), record).record
                : throw new InvalidOperationException("Failed to create record.");
        public WinnerRecord DeleteRecordByID(int id) =>
            _Context.WinnerRecords.FirstOrDefault(s => s.ID == id) is WinnerRecord record
                ? (_Context.WinnerRecords.Remove(record), _Context.SaveChanges(), record).record
                : throw new KeyNotFoundException("Record not found.");
        public int DeleteRecordsByName(string name)
        {
            var key = (name ?? "").Trim().ToLowerInvariant();
            if (key.Length == 0) throw new ArgumentException("Name must not be empty.", nameof(name));
            // Im Speicher vergleichen: SQLite kennt ToLowerInvariant für Umlaute nicht zuverlässig
            var matches = _Context.WinnerRecords.ToList().Where(r => r.Name.Trim().ToLowerInvariant() == key).ToList();
            _Context.WinnerRecords.RemoveRange(matches);
            _Context.SaveChanges();
            return matches.Count;
        }
        public WinnerRecord GetRecordByID(int id) =>
            _Context.WinnerRecords.FirstOrDefault(s => s.ID == id)
                ?? throw new KeyNotFoundException("Record not found.");
        public List<WinnerRecord> GetTopRecords(
                int? limit,
                DateTime? startDate = null,
                DateTime? endDate = null,
                Difficulty? difficulty = null
            )
        {
            var query = _Context.WinnerRecords.AsQueryable();

            if (startDate.HasValue)
                query = query.Where(r => r.AchievedAt >= startDate.Value);
            if (endDate.HasValue)
                query = query.Where(r => r.AchievedAt <= endDate.Value);
            // "SuperHard" gibt es im Spiel nicht mehr: alte SuperHard-Zeiten zählen als Hard
            if (difficulty == Difficulty.Hard)
                query = query.Where(r => r.Difficulty == Difficulty.Hard || r.Difficulty == Difficulty.SuperHard);
            else if (difficulty.HasValue)
                query = query.Where(r => r.Difficulty == difficulty.Value);
            // Sortieren erst im Speicher: SQLite kann TimeSpan (als TEXT gespeichert) nicht sortieren.
            // Gleicher Name (Groß/klein und Leerzeichen egal): nur die schnellste Zeit zählt.
            var orderedRecords = query.ToList()
                .OrderBy(r => r.Time)
                .ThenBy(r => r.AchievedAt)
                .DistinctBy(r => r.Name.Trim().ToLowerInvariant());
            if (limit.HasValue)
                return orderedRecords.Take(limit.Value).ToList();
            else
                return orderedRecords.ToList();
        }
    }
}