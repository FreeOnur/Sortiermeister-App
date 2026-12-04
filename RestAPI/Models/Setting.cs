namespace RestAPI.Models
{
    /// <summary>
    /// Eine Einstellung aus dem Admin-Panel, z. B. Key "botAlgorithms", Value "bubble,quick".
    /// Ändern geht nur über die Website mit Admin-Passwort (die API selbst ist von außen nicht erreichbar).
    /// </summary>
    public class Setting
    {
        public string Key { get; set; }
        public string Value { get; set; }

        public Setting(string key, string value)
        {
            Key = key;
            Value = value;
        }
    }
}
