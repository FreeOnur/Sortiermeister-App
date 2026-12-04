namespace RestAPI.DTO
{
    /// <summary>
    /// Das schickt die Website vor dem Spielstart (POST /api/PhotoConsent).
    /// Beispiel: { "name": "Onur", "given": true, "textVersion": "2026-12-04" }
    /// </summary>
    public class CreatePhotoConsentDto
    {
        public string Name { get; private set; }
        public bool Given { get; private set; }
        public string TextVersion { get; private set; }

        public CreatePhotoConsentDto(string name, bool given, string textVersion)
        {
            Name = name;
            Given = given;
            TextVersion = textVersion;
        }
    }
}
