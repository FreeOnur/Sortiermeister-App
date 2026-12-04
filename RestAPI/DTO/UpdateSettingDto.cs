namespace RestAPI.DTO
{
    /// <summary>PUT /api/Setting/{key} mit { "value": "bubble,quick" }</summary>
    public class UpdateSettingDto
    {
        public string Value { get; private set; }

        public UpdateSettingDto(string value)
        {
            Value = value;
        }
    }
}
