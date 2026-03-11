using Microsoft.EntityFrameworkCore;
using ValyutaConvertProject.DataContext.Entities;

namespace ValyutaConvertProject.DataContext
{
    public class AppDbContext :DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {

        }

       public DbSet<Bio> Bios { get; set; }
       public DbSet<SocialLink> SocialLinks { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Seed — Logo
            modelBuilder.Entity<Bio>().HasData(new Bio
            {
                Id = 1,
                Name = "NexRate",
                ImagePath = null,
                Tagline = "Dünya pulu, bir kliklə."
            });

            // Seed — Sosial linklər
            modelBuilder.Entity<SocialLink>().HasData(
                new SocialLink { Id = 1, Name = "LinkedIn", Icon = "in", Url = "https://linkedin.com", Order = 1 },
                new SocialLink { Id = 2, Name = "Twitter", Icon = "tw", Url = "https://twitter.com", Order = 2 },
                new SocialLink { Id = 3, Name = "GitHub", Icon = "gh", Url = "https://github.com/elbrusmg-code", Order = 3 }
            );
        }
    }
}

