import React from "react";

interface CovenantTableProps {
  data?: any[];
}

const CovenantTable: React.FC<CovenantTableProps> = ({ data = [] }) => {
  return (
    <div className="w-full overflow-auto">
      <table className="w-full border-collapse">
        <thead className="bg-white/5">
          <tr>
            <th className="px-4 py-3 text-left text-sm font-bold text-white/80">
              條款
            </th>
            <th className="px-4 py-3 text-left text-sm font-bold text-white/80">
              內容
            </th>
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={2} className="px-4 py-6 text-center text-white/50">
                暫無條款資料
              </td>
            </tr>
          ) : (
            data.map((item, idx) => (
              <tr
                key={idx}
                className="border-b border-white/5 hover:bg-white/5"
              >
                <td className="px-4 py-3 text-sm text-white">{item.title}</td>
                <td className="px-4 py-3 text-sm text-white/70">
                  {item.content}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default CovenantTable;
