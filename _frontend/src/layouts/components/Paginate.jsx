import { useState, useEffect } from "react";
import {
	ChevronRight,
	ChevronLeft,
	ChevronsLeft,
	ChevronsRight,
} from "@boxicons/react";

function Paginate({ data, page, setPage }) {
	const [inputPage, setInputPage] = useState(page + 1);
	const totalPages = Number(data?.totalPages || 1);

	useEffect(() => {
		setInputPage(page + 1);
	}, [page]);

	function goToPage(targetPage) {
		const clamped = Math.max(0, Math.min(totalPages - 1, targetPage));
		setPage(clamped);
		setInputPage(clamped + 1);
	}

	function moveToPage() {
		const newPage = Number(inputPage);
		if (Number.isInteger(newPage) && newPage >= 1 && newPage <= totalPages) {
			goToPage(newPage - 1);
		}
	}

	return (
		<>
			{data.empty ? (
				<div className="font-bold text-center !p-4">
					Không tìm thấy dữ liệu
				</div>
			) : (
				<div className="flex flex-row gap-2 w-fit !p-4 !mx-auto items-center">
					{((!data.first && data.last) || (!data.first && !data.last)) && (
						<>
							<div
								onClick={() => goToPage(0)}
								title="Trang đầu"
								aria-label="Trang đầu"
								className="!p-2 border cursor-pointer w-fit rounded text-blue-600 hover:bg-blue-500 hover:text-white"
							>
								<ChevronsLeft />
							</div>
							<div
								onClick={() => goToPage(page - 1)}
								title="Trang trước"
								aria-label="Trang trước"
								className="!p-2 border cursor-pointer w-fit rounded text-blue-600 hover:bg-blue-500 hover:text-white"
							>
								<ChevronLeft />
							</div>
						</>
					)}
					<div className="border rounded w-fit flex flex-row gap-4 items-center !px-4">
						<input
							type="text"
							value={inputPage}
							onChange={(e) => setInputPage(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") {
									moveToPage();
								}
							}}
							className="w-[4rem] text-center !py-2"
						/>
						/ {totalPages}
					</div>
					{((data.first && !data.last) || (!data.first && !data.last)) && (
						<>
							<div
								onClick={() => goToPage(page + 1)}
								title="Trang sau"
								aria-label="Trang sau"
								className="!p-2 cursor-pointer border w-fit rounded text-blue-600 hover:bg-blue-500 hover:text-white"
							>
								<ChevronRight />
							</div>
							<div
								onClick={() => goToPage(totalPages - 1)}
								title="Trang cuối"
								aria-label="Trang cuối"
								className="!p-2 cursor-pointer border w-fit rounded text-blue-600 hover:bg-blue-500 hover:text-white"
							>
								<ChevronsRight />
							</div>
						</>
					)}
				</div>
			)}
		</>
	);
}
export default Paginate;