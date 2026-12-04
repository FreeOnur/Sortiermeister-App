namespace RestAPI.Models
{
    /// <summary>
    /// Entscheidung eines Spielers, ob Fotos von ihm verwendet werden dürfen.
    /// Wird vor jedem Spielstart einmal gespeichert, damit man später nachweisen kann,
    /// wer wann zugestimmt oder abgelehnt hat. Die neueste Entscheidung pro Name zählt.
    /// </summary>
    public class PhotoConsent
    {
        public int ID { get; set; }
        public string Name { get; private set; }

        /// <summary>true = zugestimmt, false = abgelehnt.</summary>
        public bool Given { get; private set; }

        /// <summary>Zeitpunkt der Entscheidung (UTC, vom Server gesetzt).</summary>
        public DateTime DecidedAt { get; private set; }

        /// <summary>Welche Fassung des Zustimmungstexts angezeigt wurde, z. B. "2026-12-04".</summary>
        public string TextVersion { get; private set; }

        public PhotoConsent(string name, bool given, DateTime decidedAt, string textVersion)
        {
            Name = name;
            Given = given;
            DecidedAt = decidedAt;
            TextVersion = textVersion;
        }
    }
}
