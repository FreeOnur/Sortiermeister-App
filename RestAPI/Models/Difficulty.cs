namespace RestAPI.Models
{
    /// <summary>
    /// Schwierigkeitsstufe, auf der ein Spiel gewonnen wurde.
    /// Jede Stufe ist eine eigene Kategorie im Leaderboard, damit
    /// "Easy"-Zeiten nicht gegen "Super Hard"-Zeiten antreten.
    /// In der Datenbank und im JSON steht der Name als Text ("Easy", "SuperHard" ...).
    /// </summary>
    public enum Difficulty
    {
        Easy,
        Medium,
        Hard,
        SuperHard
    }
}
