import { useState, type ReactNode } from 'react';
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

type Item = { id: string; name: string };
type Props<T extends Item> = {
  items: T[];
  selectedId?: string;
  busy: boolean;
  onReorder: (ids: string[]) => Promise<void>;
  children: (row: T) => ReactNode;
};

export default function SortableCatalogList<T extends Item>({
  items,
  onReorder,
  children,
  ...props
}: Props<T>) {
  const [pending, setPending] = useState<T[] | null>(null);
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
          <SortableRow key={row.id} row={row} sortable={rows.length > 1} {...props}>
            {children(row)}
          </SortableRow>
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
  children,
}: Pick<Props<Item>, 'selectedId' | 'busy'> & {
  row: Item;
  sortable: boolean;
  children: ReactNode;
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
      {children}
    </div>
  );
}
