using RestAPI.Models;

namespace RestAPI.DTO
{
    /// <summary>
    /// Das schickt das Frontend nach einem Sieg (POST /api/WinnerRecord).
    /// Beispiel: { "name": "Onur", "time": 8421, "achievedAt": "2026-12-04", "difficulty": "Hard" }
    /// </summary>
    public class CreateWinnerRecordDto
    {
        public string Name { get; private set; }

        /// <summary>Zeit in Millisekunden.</summary>
        public long Time { get; private set; }
        public DateTime AchievedAt { get; private set; }
        public Difficulty? Difficulty { get; private set; }

        public CreateWinnerRecordDto(string name, long time, DateTime achievedAt, Difficulty? difficulty = null)
        {
            Name = name;
            Time = time;
            AchievedAt = achievedAt;
            Difficulty = difficulty;
        }
    }
}
