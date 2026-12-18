// ArtworkTable.tsx
import { useState, useEffect, useMemo } from 'react';
import { DataTable} from 'primereact/datatable';
import { Column } from 'primereact/column'; 
import type { Artwork } from '../types/TableData';
import { usePersistentSelection } from '../hooks/usePersistentSelection'; 

const ROWS_PER_PAGE = 12;

export default function ArtworkTable() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(0); // 0-based
  const [loading, setLoading] = useState(true);


  const { getSelectedIdsForPage, setAllRowsOnPage } = usePersistentSelection();

  const [sample, setSample] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    let active = true;
    const offset = currentPage * ROWS_PER_PAGE;
    async function load() {
      setLoading(true);
      try {
        if (!sample) {
          const res = await fetch(
            `https://api.artic.edu/api/v1/artworks?page=${currentPage + 1}&limit=${ROWS_PER_PAGE}&fields=id,title,place_of_origin,artist_display,inscriptions,date_start,date_end`,
            { signal: controller.signal }
          );
          if (!res.ok) throw new Error('Museum unavailable');
          const result = await res.json();
          if (!Array.isArray(result.data) || !result.data.length || !Number.isInteger(result.pagination?.total) || result.pagination.total <= offset)
            throw new Error('No artwork returned');
          if (active) {
            setArtworks(result.data);
            setTotal(result.pagination.total);
          }
          return;
        }
        setArtworks(samples.slice(offset, offset + ROWS_PER_PAGE));
      } catch {
        if (active) {
          setSample(true);
          setCurrentPage(0);
          setTotal(samples.length);
          setArtworks(samples.slice(0, ROWS_PER_PAGE));
        }
      } finally {
        clearTimeout(timer);
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [currentPage, sample]);

  const selectedRows = useMemo(() => {
    const oneBasedPage = currentPage + 1;
    const selectedIds = getSelectedIdsForPage(oneBasedPage);
    return artworks.filter(item => selectedIds.has(item.id));
  }, [artworks, currentPage, getSelectedIdsForPage]);

  const onPageChange = (e: any) => {
    const newPage = e.page; // 0-based
    setCurrentPage(newPage);

  };

  const onSelectionChange = (e: any) => {
    const selectedItems = e.value || [];
    const ids = selectedItems.map((item: Artwork) => item.id);
    const oneBasedPage = currentPage + 1;
 
    setAllRowsOnPage(oneBasedPage, ids, true);
  };

  const selectedCount = selectedRows.length;

  return (
    <div className="p-4">
      <h4 className="mb-3">
        Selected: <span className="text-blue-500">{selectedCount}</span> rows
      </h4>

      {sample && <p role="status">Museum offline · Showing sample artworks</p>}
      <DataTable
        value={artworks}
        dataKey="id"
        paginator={total > 0}
        rows={ROWS_PER_PAGE}
        totalRecords={total}
        lazy
        first={currentPage * ROWS_PER_PAGE}
        onPage={onPageChange}
        selectionMode="multiple"
        selection={selectedRows}
        onSelectionChange={onSelectionChange}
        loading={loading}
        responsiveLayout="scroll"
        paginatorTemplate="CurrentPageReport FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink"
        currentPageReportTemplate="Showing {first} to {last} of {totalRecords} entries"
      >
        <Column selectionMode="multiple" style={{ width: '3rem' }} />
        <Column field="title" header="Title" />
        <Column field="place_of_origin" header="Origin" />
        <Column field="artist_display" header="Artist" style={{ minWidth: '200px' }} />
        <Column field="inscriptions" header="Inscriptions" />
        <Column field="date_start" header="Start Date" />
        <Column field="date_end" header="End Date" />
      </DataTable>
    </div>
  );
}

const samples: Artwork[] = Array.from({ length: 24 }, (_, i) => ({
  id: -(i + 1),
  title: ['Coast', 'Garden', 'Orchard', 'Skyline'][i % 4] + ' study ' + (i + 1),
  place_of_origin: ['France', 'Italy', 'India'][i % 3],
  artist_display: 'Sample artist ' + (i % 6 + 1),
  inscriptions: 'Study ' + (i + 1),
  date_start: 1900 + i,
  date_end: 1900 + i,
}));

