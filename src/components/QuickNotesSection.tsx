import React, { useState } from "react";
import { UserRole } from "../chlorideConfig";

export interface QuickNoteItem {
  id: string;
  text: string;
  createdAt: string;
}

interface QuickNotesSectionProps {
  role: UserRole;
  notes: QuickNoteItem[];
  onAddNote: (text: string) => void;
}

export const QuickNotesSection: React.FC<QuickNotesSectionProps> = ({
  role,
  notes,
  onAddNote,
}) => {
  const [text, setText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== "supervisor" || !text.trim()) return;
    onAddNote(text.trim());
    setText("");
  };

  return (
    <div dir="rtl" className="chloride-card">
      <h3>الملاحظات السريعة</h3>

      {role === "supervisor" && (
        <form onSubmit={handleSubmit} className="field-block">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="إضافة ملاحظة سريعة للمفتشين..."
            rows={3}
            required
          />
          <button type="submit" className="btn-primary">
            حفظ الملاحظة
          </button>
        </form>
      )}

      <div className="notes-list">
        {notes.map((n) => (
          <div key={n.id} className="note-card">
            <p>{n.text}</p>
            <small>{n.createdAt}</small>
          </div>
        ))}
      </div>
    </div>
  );
};

