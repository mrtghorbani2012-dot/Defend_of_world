import React from 'react';
import { FileText } from 'lucide-react';

interface Props {
  title: string;
  body: string;
  onClose: () => void;
}

export const NoteModal: React.FC<Props> = ({ title, body, onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-4" dir="rtl">
      <div className="rpg-panel w-full max-w-md p-5">
        <div className="flex items-center gap-2 border-b border-[#334654] pb-2.5 text-[#f7d881]">
          <FileText className="h-4 w-4" />
          <h3 className="text-base font-bold">{title}</h3>
        </div>
        <p className="mt-4 text-sm leading-7 text-[#e6eef0]">{body}</p>
        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rpg-button border border-[#f2c45a] bg-[#2a3b47] px-5 py-1.5 text-xs font-bold text-[#fff3cf] hover:bg-[#364c5c]"
          >
            متوجه شدم
          </button>
        </div>
      </div>
    </div>
  );
};
