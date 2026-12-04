using Microsoft.AspNetCore.Mvc;
using RestAPI.Database;
using RestAPI.DTO;
using RestAPI.Models;
using RestAPI.Utilities;

namespace RestAPI.Controllers
{
    /// <summary>
    /// Foto-Zustimmungen. Von außen (über die Website) ist nur POST erreichbar.
    /// GET ist für die Lehrkraft gedacht und nur im Docker-Netz aufrufbar, siehe README.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class PhotoConsentController : BaseController
    {
        private readonly AppDbContext _Context;
        public PhotoConsentController(AppDbContext context) => _Context = context;

        [HttpPost]
        public IActionResult Create([FromBody] CreatePhotoConsentDto request)
        {
            try
            {
                Validator.ValidatePhotoConsent(request);
                var consent = new PhotoConsent(request.Name.Trim(), request.Given, DateTime.UtcNow, request.TextVersion);
                _Context.PhotoConsents.Add(consent);
                _Context.SaveChanges();
                return StatusCode(201, consent);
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

        /// <summary>Alle Entscheidungen, neueste zuerst. Pro Name zählt die neueste.</summary>
        [HttpGet]
        public IActionResult GetAll()
        {
            try
            {
                return Ok(_Context.PhotoConsents.OrderByDescending(c => c.DecidedAt).ToList());
            }
            catch (Exception ex)
            {
                return HandleInternalError(ex);
            }
        }
    }
}
