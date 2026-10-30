'use client';

import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/shared/components/states';
import type { AdminDirectoryPage } from './types';

export type DirectoryColumn<T> = { key: string; label: string; render: (row: T) => ReactNode };

export function DirectoryTable<T extends { id: string }>({
  title,
  result,
  columns,
  onPageChange,
  onPerPageChange,
}: {
  title: string;
  result: AdminDirectoryPage<T>;
  columns: DirectoryColumn<T>[];
  onPageChange: (page: number) => void;
  onPerPageChange: (perPage: number) => void;
}) {
  const { page, perPage, total, totalPages } = result.meta;
  const first = total === 0 ? 0 : (page - 1) * perPage + 1;
  const last = Math.min(page * perPage, total);

  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <header className="border-b px-5 py-4">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{total.toLocaleString('pt-BR')} registros no total</p>
      </header>
      {result.data.length ? (
        <Table>
          <TableHeader><TableRow className="bg-muted/35">{columns.map((column) => <TableHead key={column.key}>{column.label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {result.data.map((row) => <TableRow key={row.id} className="h-14">{columns.map((column) => <TableCell key={column.key}>{column.render(row)}</TableCell>)}</TableRow>)}
          </TableBody>
        </Table>
      ) : (
        <div className="p-6"><EmptyState title="Nenhum registro encontrado" description="Não há dados para esta consulta. Tente outro filtro ou atualize a lista." /></div>
      )}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/15 px-5 py-3 text-sm text-muted-foreground">
        <span>{first}–{last} de {total.toLocaleString('pt-BR')}</span>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs">Por página
            <NativeSelect aria-label="Registros por página" className="h-9 w-24" value={String(perPage)} onChange={(event) => onPerPageChange(Number(event.target.value))}>
              {[10, 20, 50, 100].map((value) => <NativeSelectOption key={value} value={String(value)}>{value}</NativeSelectOption>)}
            </NativeSelect>
          </label>
          <span aria-live="polite">Página {totalPages === 0 ? 0 : page} de {totalPages}</span>
          <Button variant="outline" size="icon" aria-label="Página anterior" disabled={page <= 1 || totalPages === 0} onClick={() => onPageChange(page - 1)}><ChevronLeft /></Button>
          <Button variant="outline" size="icon" aria-label="Próxima página" disabled={page >= totalPages || totalPages === 0} onClick={() => onPageChange(page + 1)}><ChevronRight /></Button>
        </div>
      </footer>
    </section>
  );
}
