import { useState } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

type Item = { id: string; name: string; is_published: boolean };
type Props = {
  items: Item[];
  selectedId: string;
  busy: boolean;
  onSelect: (id: string) => void;
  onReorder: (ids: string[]) => Promise<void>;
};

export default function SortableCatalogList({ items, onReorder, ...props }: Props) {
  const [pending, setPending] = useState<Item[] | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function drop({ active, over }: DragEndEvent) {
    if (props.busy || !over || active.id === over.id) return;
    const from = items.findIndex((row) => row.id === active.id);
    const to = items.findIndex((row) => row.id === over.id);
    if (from < 0 || to < 0) return;
    const next = arrayMove(items, from, to);
    setPending(next);
    try {
      await onReorder(next.map((row) => row.id));
    } finally {
      setPending(null);
    }
  }

  const rows = pending ?? items;
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
      <SortableContext items={rows} strategy={verticalListSortingStrategy}>
        {rows.map((row) => (
          <SortableRow key={row.id} row={row} sortable={rows.length > 1} {...props} />
        ))}
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({
  row,
  sortable,
  selectedId,
  busy,
  onSelect,
}: Omit<Props, 'items' | 'onReorder'> & {
  row: Item;
  sortable: boolean;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: row.id, disabled: busy || !sortable });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative flex items-center rounded-lg ${isDragging ? 'z-10 shadow-card' : ''} ${
        selectedId === row.id ? 'bg-green-50 text-green' : 'bg-white hover:bg-cream'
      }`}
    >
      {sortable && (
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${row.name}`}
          disabled={busy}
          className="grid h-11 w-10 shrink-0 touch-none cursor-grab place-items-center rounded-lg text-ink/50 hover:text-green active:cursor-grabbing"
        >
          <GripVertical size={18} />
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => onSelect(row.id)}
        aria-pressed={row.id === selectedId}
        className="min-w-0 flex-1 break-words px-2 py-3 text-left"
      >
        {row.name}
        {!row.is_published && ' (hidden)'}
      </button>
    </div>
  );
}
