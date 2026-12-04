using Microsoft.AspNetCore.Mvc;
using RestAPI.Database;
using RestAPI.DTO;
using RestAPI.Models;
using RestAPI.Utilities;

namespace RestAPI.Controllers
{
    /// <summary>
    /// Einstellungen aus dem Admin-Panel. Lesen darf die Website immer,
    /// ändern nur über ihre Admin-Route (prüft das Passwort). Von außen ist die API nicht erreichbar.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class SettingController : BaseController
    {
        private readonly AppDbContext _Context;
        public SettingController(AppDbContext context) => _Context = context;

        [HttpGet("{key}")]
        public IActionResult Get(string key)
        {
            try
            {
                Validator.ValidateSettingKey(key);
                var setting = _Context.Settings.Find(key);
                return setting == null ? NotFound("Setting not found.") : Ok(setting);
            }
            catch (ArgumentException aEx)
            {
                return BadRequest(aEx.Message);
            }
            catch (Exception ex)
            {
                return HandleInternalError(ex);
            }
        }

        [HttpPut("{key}")]
        public IActionResult Put(string key, [FromBody] UpdateSettingDto request)
        {
            try
            {
                Validator.ValidateSetting(key, request);
                var setting = _Context.Settings.Find(key);
                if (setting == null)
                {
                    setting = new Setting(key, request.Value);
                    _Context.Settings.Add(setting);
                }
                else
                {
                    setting.Value = request.Value;
                }
                _Context.SaveChanges();
                return Ok(setting);
            }
            catch (ArgumentException aEx)
            {
                return BadRequest(aEx.Message);
            }
            catch (Exception ex)
            {
                return HandleInternalError(ex);
            }
        }
    }
}
