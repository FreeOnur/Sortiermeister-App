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
        /// <summary>Nicht mehr im Spiel (ist jetzt Hard). Bleibt für alte Einträge; zählt in der Bestenliste als Hard.</summary>
        SuperHard
    }
}
