using RestAPI.DTO;

namespace RestAPI.Utilities
{
    public class Validator
    {
        public const int MaxNameLength = 24;
        public const long MaxTimeMs = 60 * 60 * 1000;

        public static void ValidateWinnerRecord(CreateWinnerRecordDto record)
        {
            if (record == null)
                throw new ArgumentNullException(nameof(record), "WinnerRecord cannot be null.");

            if (string.IsNullOrWhiteSpace(record.Name))
                throw new ArgumentException("Name must not be empty.", nameof(record.Name));

            if (record.Name.Length > MaxNameLength || record.Name.Any(char.IsControl))
                throw new ArgumentException($"Name must have at most {MaxNameLength} normal characters.", nameof(record.Name));

            if (record.Time <= 0 || record.Time > MaxTimeMs)
                throw new ArgumentException("Time must be between 1 ms and 1 hour.", nameof(record.Time));

            if (record.AchievedAt == default)
                throw new ArgumentException("AchievedAt must be a valid date.", nameof(record.AchievedAt));

            if (record.Difficulty.HasValue && !Enum.IsDefined(record.Difficulty.Value))
                throw new ArgumentException("Difficulty must be Easy, Medium, Hard or SuperHard.", nameof(record.Difficulty));
        }
    }
}