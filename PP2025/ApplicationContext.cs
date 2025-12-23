using Microsoft.EntityFrameworkCore;

namespace PP2025
{
    public class ApplicationContext : DbContext
    {
        public DbSet<Request> Requests { get; set; } = null!;
        public DbSet<User> Users { get; set; } = null!;
        public DbSet<Department> Departments { get; set; } = null!;
        public ApplicationContext(DbContextOptions<ApplicationContext> options) : base(options)
        {
            Database.EnsureCreated();
        }
    }
}
