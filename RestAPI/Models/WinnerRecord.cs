namespace RestAPI.Models
{
    /// <summary>Ein gewonnenes Spiel: wer, wie schnell, wann und auf welcher Stufe.</summary>
    public class WinnerRecord
    {
        public int ID { get; set; }
        public string Name { get; private set; }
        public TimeSpan Time { get; private set; }
        public DateTime AchievedAt { get; private set; }

        /// <summary>
        /// Kategorie des Rekords. Null bei alten Einträgen, die vor Einführung
        /// der Kategorien gespeichert wurden (die Stufe ist dort unbekannt).
        /// </summary>
        public Difficulty? Difficulty { get; private set; }

        public WinnerRecord(string name, TimeSpan time, DateTime achievedAt, Difficulty? difficulty = null)
        {
            Name = name;
            Time = time;
            AchievedAt = achievedAt;
            Difficulty = difficulty;
        }

        /// <param name="time">Zeit in Millisekunden (so schickt sie das Frontend).</param>
        public WinnerRecord(string name, long time, DateTime achievedAt, Difficulty? difficulty = null)
            : this(name, TimeSpan.FromMilliseconds(time), achievedAt, difficulty)
        {
        }
    }
}
