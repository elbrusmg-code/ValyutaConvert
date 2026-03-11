using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ValyutaConvertProject.Controllers
{
    public class HomeController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }
        public IActionResult Rates()
        {
            return View();
        }
        public IActionResult About()
        {
           return View();
        }



    }
}
