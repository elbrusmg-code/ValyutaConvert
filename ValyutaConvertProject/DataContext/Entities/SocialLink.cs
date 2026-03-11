namespace ValyutaConvertProject.DataContext.Entities
{
    public class SocialLink
    {
        public int Id { get; set; }
        public string Name { get; set; } = null!;
        public string Icon { get; set; } = null!;
        public string Url { get; set; } = null!;
        public int Order { get; set; } = 0;
        public bool IsActive { get; set; } = true;
    }
}
