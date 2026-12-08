import React, { useState } from 'react';
import { X } from 'lucide-react';
import { InventoryPeriodType } from '../types/inventory';
import { PERIOD_TYPES } from '../utils/storageSessions';

interface NewSessionModalProps {
  onClose: () => void;
  onCreate: (params: {
    name: string;
    periodType: InventoryPeriodType;
    year: string;
    startCleanLists: boolean;
  }) => void;
}

export const NewSessionModal: React.FC<NewSessionModalProps> = ({
  onClose,
  onCreate,
}) => {
  const [newSessionName, setNewSessionName] = useState<string>('');
  const [newPeriodType, setNewPeriodType] =
    useState<InventoryPeriodType>('Хагас жилийн тооллого');
  const [newYear, setNewYear] = useState<string>('2026');
  const [startCleanLists, setStartCleanLists] = useState<boolean>(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({
      name: newSessionName,
      periodType: newPeriodType,
      year: newYear,
      startCleanLists,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-w-md w-full p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
            Шинэ тооллогын үе / Бүртгэл үүсгэх
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Тооллогын төрөл
          </label>
          <select
            value={newPeriodType}
            onChange={(e) => setNewPeriodType(e.target.value as InventoryPeriodType)}
            className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
          >
            {PERIOD_TYPES.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Бүртгэлийн нэр
            </label>
            <input
              type="text"
              value={newSessionName}
              onChange={(e) => setNewSessionName(e.target.value)}
              placeholder={`${newYear} оны ${newPeriodType}`}
              className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Он
            </label>
            <input
              type="text"
              value={newYear}
              onChange={(e) => setNewYear(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
            />
          </div>
        </div>

        <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 p-3 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={startCleanLists}
            onChange={(e) => setStartCleanLists(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 dark:border-slate-600"
          />
          <span>
            Шилжүүлэг, актлах болон зөрүүний жагсаалтыг шинээр хоосон эхлүүлэх (Цех, хөрөнгийн ангиллын бүтэц хэвээр хадгалагдана)
          </span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
          >
            Болих
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
          >
            Үүсгэх & Нээх
          </button>
        </div>
      </form>
    </div>
  );
};
