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

        public const int MaxTextVersionLength = 20;

        public static void ValidatePhotoConsent(CreatePhotoConsentDto consent)
        {
            if (consent == null)
                throw new ArgumentNullException(nameof(consent), "PhotoConsent cannot be null.");

            if (string.IsNullOrWhiteSpace(consent.Name))
                throw new ArgumentException("Name must not be empty.", nameof(consent.Name));

            if (consent.Name.Length > MaxNameLength || consent.Name.Any(char.IsControl))
                throw new ArgumentException($"Name must have at most {MaxNameLength} normal characters.", nameof(consent.Name));

            if (string.IsNullOrWhiteSpace(consent.TextVersion) || consent.TextVersion.Length > MaxTextVersionLength
                || consent.TextVersion.Any(char.IsControl))
                throw new ArgumentException("TextVersion is invalid.", nameof(consent.TextVersion));
        }

        public const int MaxSettingValueLength = 500;
        private static readonly System.Text.RegularExpressions.Regex SettingKey = new("^[A-Za-z0-9_-]{1,40}$");

        public static void ValidateSettingKey(string key)
        {
            if (string.IsNullOrEmpty(key) || !SettingKey.IsMatch(key))
                throw new ArgumentException("Key must be 1-40 letters, digits, _ or -.", nameof(key));
        }

        public static void ValidateSetting(string key, UpdateSettingDto setting)
        {
            ValidateSettingKey(key);
            if (setting == null || setting.Value == null)
                throw new ArgumentException("Value must not be null.", nameof(setting));
            if (setting.Value.Length > MaxSettingValueLength || setting.Value.Any(char.IsControl))
                throw new ArgumentException($"Value must have at most {MaxSettingValueLength} normal characters.", nameof(setting));
        }
    }
}
