using RestAPI.DTO;
using RestAPI.Models;

namespace RestAPI.Services
{
    public interface IWinnerRecordService
    {
        WinnerRecord CreateRecord(CreateWinnerRecordDto request);
        WinnerRecord DeleteRecordByID(int id);
        WinnerRecord GetRecordByID(int id);
        /// <summary>Schnellste Rekorde zuerst. Mit <paramref name="difficulty"/> nur eine Kategorie.</summary>
        List<WinnerRecord> GetTopRecords(int? limit, DateTime? startDate = null, DateTime? endDate = null, Difficulty? difficulty = null);
    }
}
