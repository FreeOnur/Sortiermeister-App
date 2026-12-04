using Microsoft.AspNetCore.Mvc;

namespace RestAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BaseController : ControllerBase
    {
        protected IActionResult? ValidateModelState()
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            return null;
        }
        // Details nur ins Log, nie an den Aufrufer (verrät sonst Interna wie Pfade oder SQL)
        protected IActionResult HandleInternalError(Exception ex)
        {
            HttpContext?.RequestServices?.GetService<ILogger<BaseController>>()?.LogError(ex, "Unhandled error");
            return StatusCode(500, "Internal server error");
        }
    }
}