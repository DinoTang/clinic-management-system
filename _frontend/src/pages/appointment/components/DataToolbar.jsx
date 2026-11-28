import { useState, useEffect } from "react";
import { Search, Filter } from "@boxicons/react";
import { APPOINTMENT_STATUS } from "../../../enums/index.js";

function DataToolbar({ status, setStatus, search, setSearch }) {
  const [query, setQuery] = useState(search);
  const [isLoading, setIsLoading] = useState(false);
  
  return (
    <div className="flex flex-wrap items-center gap-[0.75rem]">
      {/* Ô tìm kiếm */}
      <label className="flex min-w-[14rem] flex-1 items-center gap-[0.625rem] rounded-[0.5rem] border border-[#e4e7ec] bg-white !px-[0.875rem] !py-[0.625rem] text-[#8490a0] transition-colors focus-within:border-[#2878d0]">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm theo tên, mã hoặc thông tin..."
          className="min-w-0 flex-1 bg-transparent text-[0.8125rem] text-[#344054] outline-none placeholder:text-[#98a2b3]"
        />
        <button onClick={() => setSearch(query)}>
          <Search className="h-[1.125rem] w-[1.125rem] shrink-0 cursor-pointer" />
        </button>
      </label>

      {/* Lọc trạng thái */}
      <label className="flex items-center gap-[0.5rem] rounded-[0.5rem] border border-[#e4e7ec] bg-white !px-[0.75rem] !py-[0.625rem] text-[#8490a0] focus-within:border-[#2878d0]">
        <Filter className="h-[1.0625rem] w-[1.0625rem] shrink-0" />
        <select
          aria-label="Lọc trạng thái"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="min-w-0 cursor-pointer bg-transparent text-[0.8125rem] text-[#475467] outline-none"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="BOOKED">{APPOINTMENT_STATUS.BOOKED}</option>
          <option value="ARRIVED">{APPOINTMENT_STATUS.ARRIVED}</option>
          <option value="EXAMINED">{APPOINTMENT_STATUS.EXAMINED}</option>
          <option value="COMPLETED">{APPOINTMENT_STATUS.COMPLETED}</option>
          <option value="CANCELLED">{APPOINTMENT_STATUS.CANCELLED}</option>
          <option value="NO_SHOW">{APPOINTMENT_STATUS.NO_SHOW}</option>
        </select>
      </label>
    </div>
  );
}

export default DataToolbar;
