"use client";

import { ReactNode } from "react";
import { Search, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export interface Column<T> {
  key: string;
  header: string;
  className?: string;
  render: (item: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[] | undefined;
  isLoading: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  onNewClick?: () => void;
  newLabel?: string;
  onRowClick?: (item: T) => void;
  keyExtractor: (item: T) => string | number;
  emptyMessage?: string;
  expandedRow?: (item: T) => ReactNode | null;
}

export function DataTable<T>({
  columns,
  data,
  isLoading,
  searchPlaceholder = "Buscar...",
  searchValue,
  onSearchChange,
  onNewClick,
  newLabel = "Novo",
  onRowClick,
  keyExtractor,
  emptyMessage = "Nenhum registro encontrado",
  expandedRow,
}: DataTableProps<T>) {
  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            className="pl-8 h-9 bg-muted/50"
            value={searchValue ?? ""}
            onChange={onSearchChange ? (e) => onSearchChange(e.target.value) : undefined}
            readOnly={!onSearchChange}
          />
        </div>
        {onNewClick && (
          <Button onClick={onNewClick} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            {newLabel}
          </Button>
        )}
      </div>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                {columns.map((col) => (
                  <TableHead key={col.key} className={col.className}>
                    {col.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {columns.map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !data?.length ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item) => {
                  const key = keyExtractor(item);
                  const expanded = expandedRow?.(item);
                  return (
                    <>
                      <TableRow
                        key={key}
                        className={onRowClick ? "cursor-pointer" : undefined}
                        onClick={() => onRowClick?.(item)}
                      >
                        {columns.map((col) => (
                          <TableCell key={col.key}>{col.render(item)}</TableCell>
                        ))}
                      </TableRow>
                      {expanded && (
                        <TableRow key={`${key}-expanded`}>
                          <TableCell colSpan={columns.length} className="p-0 bg-muted/10">
                            {expanded}
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
