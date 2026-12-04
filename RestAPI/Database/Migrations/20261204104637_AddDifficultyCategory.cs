using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RestAPI.Database.Migrations
{
    /// <inheritdoc />
    public partial class AddDifficultyCategory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Difficulty",
                table: "WinnerRecords",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Difficulty",
                table: "WinnerRecords");
        }
    }
}
