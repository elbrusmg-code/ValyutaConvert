using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValyutaConvertProject.DataContext;
using ValyutaConvertProject.Models;

namespace ValyutaConvertProject.ViewComponents
{
    public class FooterViewComponent: ViewComponent
    {
        private readonly AppDbContext _context;

        public FooterViewComponent(AppDbContext context)
        {
            _context = context;
        }
        public async Task<IViewComponentResult> InvokeAsync()
        {
            var socials = await _context.SocialLinks
                            .Where(s => s.IsActive)
                            .OrderBy(s => s.Order)
                            .ToListAsync();

            var bio = await _context.Bios.SingleOrDefaultAsync();

            var viewModel = new FooterViewModel
            {
                socialLinks = socials,
                ImagePath = bio?.ImagePath
            };

            return View(viewModel);
        }
    }
}

