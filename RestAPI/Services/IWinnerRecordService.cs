using RestAPI.DTO;
using RestAPI.Models;

namespace RestAPI.Services
{
    public interface IWinnerRecordService
    {
        WinnerRecord CreateRecord(CreateWinnerRecordDto request);
        WinnerRecord DeleteRecordByID(int id);
        /// <summary>Alle Rekorde dieses Namens löschen (Groß/klein und Leerzeichen egal). Gibt die Anzahl zurück.</summary>
        int DeleteRecordsByName(string name);
        WinnerRecord GetRecordByID(int id);
        /// <summary>Schnellste Rekorde zuerst. Mit <paramref name="difficulty"/> nur eine Kategorie.</summary>
        List<WinnerRecord> GetTopRecords(int? limit, DateTime? startDate = null, DateTime? endDate = null, Difficulty? difficulty = null);
    }
}
